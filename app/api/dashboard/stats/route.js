import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Lead from '@/models/Lead';
import Client from '@/models/Client';
import Project from '@/models/Project';
import Inventory from '@/models/Inventory';
import Booking from '@/models/Booking';
import Task from '@/models/Task';

export async function GET() {
  try {
    await connectDB();

    const [
      totalLeads,
      totalClients,
      activeProjects,
      totalInventory,
      availableUnits,
      bookedUnits,
      confirmedBookings,
      pendingTasks,
      recentLeads,
      recentBookings
    ] = await Promise.all([
      Lead.countDocuments(),
      Client.countDocuments(),
      Project.countDocuments({ status: 'Ongoing' }),
      Inventory.countDocuments(),
      Inventory.countDocuments({ status: 'Available' }),
      Inventory.countDocuments({ status: 'Booked' }),
      Booking.find({ status: 'Confirmed' }),
      Task.countDocuments({ status: 'Pending' }),
      Lead.find().sort({ createdAt: -1 }).limit(5).populate('assignedTo', 'firstName lastName'),
      Booking.find().sort({ createdAt: -1 }).limit(5).populate('client', 'name').populate('unit', 'unitNumber')
    ]);

    const totalRevenue = confirmedBookings.reduce((acc, b) => acc + (b.totalAmount || 0), 0);
    const totalReceived = confirmedBookings.reduce((acc, b) => acc + (b.downPayment || 0), 0);

    return NextResponse.json({
      success: true,
      data: {
        counts: {
          leads: totalLeads,
          clients: totalClients,
          projects: activeProjects,
          inventory: totalInventory,
          availableUnits,
          bookedUnits,
          bookingsCount: confirmedBookings.length,
          revenue: totalRevenue,
          receivedAmount: totalReceived,
          pendingTasks
        },
        recentLeads,
        recentBookings
      }
    }, { status: 200 });
  } catch (error) {
    console.error("GET Dashboard Stats Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}