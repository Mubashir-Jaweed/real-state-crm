import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Lead from '@/models/Lead';
import Client from '@/models/Client';
import Project from '@/models/Project';
import Inventory from '@/models/Inventory';
import Booking from '@/models/Booking';
import Payment from '@/models/Payment';
import Task from '@/models/Task';
import { requireAuth } from '@/lib/auth';

export async function GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();

    const [
      totalLeads,
      totalClients,
      activeProjects,
      totalInventory,
      availableUnits,
      bookedUnits,
      approvedBookings,
      confirmedPayments,
      pendingTasks,
      recentLeadsRaw,
      recentBookingsRaw
    ] = await Promise.all([
      Lead.countDocuments(),
      Client.countDocuments(),
      Project.countDocuments({ status: { $in: ['Ongoing', 'Active', 'In Progress'] } }),
      Inventory.countDocuments(),
      Inventory.countDocuments({ status: 'Available' }),
      Inventory.countDocuments({ status: { $in: ['Booked', 'Sold'] } }),
      Booking.find({ status: { $in: ['Approved', 'Confirmed'] } }),
      Payment.find({ status: 'Confirmed' }),
      Task.countDocuments({ $or: [{ taskStatus: 'In Progress' }, { taskStatus: 'Pending' }, { status: 'Pending' }] }),
      Lead.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('client', 'name mobileNo phone email'),
      Booking.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('client', 'name mobileNo phone')
        .populate('inventory', 'unitNo unitNumber')
    ]);

    const approvedBookingIds = new Set(approvedBookings.map((b) => b._id.toString()));

    const totalRevenue = approvedBookings.reduce(
      (acc, b) => acc + Number(b.netSaleAmount ?? b.actualPrice ?? b.totalAmount ?? 0),
      0
    );

    const totalReceived = confirmedPayments
      .filter((p) => !p.booking || approvedBookingIds.has(p.booking.toString()))
      .reduce((acc, p) => acc + Number(p.amount ?? 0), 0);

    const recentLeads = recentLeadsRaw.map((l) => {
      const obj = l.toObject();
      const clientObj = obj.client && typeof obj.client === 'object' ? obj.client : null;
      return {
        ...obj,
        name: clientObj?.name || obj.name || 'Unnamed Lead',
        phone: clientObj?.mobileNo || clientObj?.phone || obj.phone || ''
      };
    });

    const recentBookings = recentBookingsRaw.map((b) => {
      const obj = b.toObject();
      const unitObj = obj.inventory ?? obj.unit ?? null;
      return {
        ...obj,
        status: obj.status === 'Confirmed' ? 'Approved' : obj.status,
        unit: unitObj
          ? { ...unitObj, unitNumber: unitObj.unitNo ?? unitObj.unitNumber ?? 'N/A' }
          : null,
        totalAmount: obj.netSaleAmount ?? obj.actualPrice ?? obj.totalAmount ?? 0,
        downPayment: obj.downPayment ?? 0
      };
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          counts: {
            leads: totalLeads,
            clients: totalClients,
            projects: activeProjects,
            inventory: totalInventory,
            availableUnits,
            bookedUnits,
            bookingsCount: approvedBookings.length,
            revenue: totalRevenue,
            receivedAmount: totalReceived,
            pendingTasks
          },
          recentLeads,
          recentBookings
        }
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET Dashboard Stats Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load dashboard stats.' }, { status: 500 });
  }
}