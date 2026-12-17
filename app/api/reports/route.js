import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Booking from '@/models/Booking';
import Payment from '@/models/Payment';
import Lead from '@/models/Lead';
import Inventory from '@/models/Inventory';
import { requireAuth } from '@/lib/auth';
import { guard } from '@/lib/policy';

async function handle_GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();

    const [approvedBookings, confirmedPayments, leads, inventory] = await Promise.all([
      Booking.find({ status: { $in: ['Approved', 'Confirmed'] } }),
      Payment.find({ status: 'Confirmed' }),
      Lead.find(),
      Inventory.find()
    ]);

    const approvedBookingIds = new Set(approvedBookings.map((b) => b._id.toString()));

    const totalSalesRevenue = approvedBookings.reduce(
      (sum, b) => sum + Number(b.netSaleAmount ?? b.actualPrice ?? b.totalAmount ?? 0),
      0
    );
    const totalCollections = confirmedPayments
      .filter((p) => !p.booking || approvedBookingIds.has(p.booking.toString()))
      .reduce((sum, p) => sum + Number(p.amount ?? 0), 0);
    const totalReceivables = Math.max(0, totalSalesRevenue - totalCollections);

    const totalUnits = inventory.length;
    const soldUnits = inventory.filter((i) => i.status === 'Booked' || i.status === 'Sold').length;
    const occupancyRate = totalUnits > 0 ? ((soldUnits / totalUnits) * 100).toFixed(1) : '0.0';

    const totalLeads = leads.length;
    const closedWonLeads = leads.filter((l) =>
      ['Close Won', 'Closed / Won', 'Converted', 'Won'].includes(l.status)
    ).length;
    const leadConversionRate = totalLeads > 0 ? ((closedWonLeads / totalLeads) * 100).toFixed(1) : '0.0';

    return NextResponse.json(
      {
        success: true,
        data: {
          financials: {
            totalSalesRevenue,
            totalCollections,
            totalReceivables,
            totalBookingsCount: approvedBookings.length
          },
          inventory: {
            totalUnits,
            soldUnits,
            availableUnits: Math.max(0, totalUnits - soldUnits),
            occupancyRate
          },
          leads: {
            totalLeads,
            closedWonLeads,
            leadConversionRate
          }
        }
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET Reports Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to generate report.' }, { status: 500 });
  }
}

export const GET = guard('reports', 'GET', handle_GET);
