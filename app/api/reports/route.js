import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Booking from '@/models/Booking';
import Payment from '@/models/Payment';
import Lead from '@/models/Lead';
import Inventory from '@/models/Inventory';

export async function GET() {
  try {
    await connectDB();

    const [bookings, payments, leads, inventory] = await Promise.all([
      Booking.find({ status: 'Confirmed' }).populate('project', 'projectName'),
      Payment.find({ status: 'Confirmed' }),
      Lead.find(),
      Inventory.find()
    ]);

    const totalSalesRevenue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const totalCollections = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalReceivables = Math.max(0, totalSalesRevenue - totalCollections);

    const totalUnits = inventory.length;
    const soldUnits = inventory.filter(i => i.status === 'Booked' || i.status === 'Sold').length;
    const occupancyRate = totalUnits > 0 ? ((soldUnits / totalUnits) * 100).toFixed(1) : 0;

    const totalLeads = leads.length;
    const closedWonLeads = leads.filter(l => l.status === 'Closed / Won').length;
    const leadConversionRate = totalLeads > 0 ? ((closedWonLeads / totalLeads) * 100).toFixed(1) : 0;

    return NextResponse.json({
      success: true,
      data: {
        financials: {
          totalSalesRevenue,
          totalCollections,
          totalReceivables,
          totalBookingsCount: bookings.length
        },
        inventory: {
          totalUnits,
          soldUnits,
          availableUnits: totalUnits - soldUnits,
          occupancyRate
        },
        leads: {
          totalLeads,
          closedWonLeads,
          leadConversionRate
        }
      }
    }, { status: 200 });
  } catch (error) {
    console.error("GET Reports Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}