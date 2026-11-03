import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Payment from '@/models/Payment';
import Booking from '@/models/Booking';

// GET: Fetch payments with filters
export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const bookingId = searchParams.get('booking');
    const paymentMethod = searchParams.get('method');
    const search = searchParams.get('search');

    let query = {};

    if (bookingId && bookingId !== 'All') {
      query.booking = bookingId;
    }

    if (paymentMethod && paymentMethod !== 'All') {
      query.paymentMethod = paymentMethod;
    }

    const payments = await Payment.find(query)
      .populate('client', 'name phone email cnic')
      .populate('booking')
      .populate('receivedBy', 'firstName lastName')
      .sort({ paymentDate: -1 });

    let filteredPayments = payments;
    if (search) {
      const term = search.toLowerCase();
      filteredPayments = payments.filter((p) =>
        p.receiptNumber?.toLowerCase().includes(term) ||
        p.client?.name?.toLowerCase().includes(term) ||
        p.client?.phone?.includes(term)
      );
    }

    return NextResponse.json({ success: true, count: filteredPayments.length, data: filteredPayments }, { status: 200 });
  } catch (error) {
    console.error("GET Payments Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Record New Installment / Payment Receipt
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { booking, client, amount, paymentMethod, paymentType, referenceNumber, paymentDate, remarks, receivedBy } = body;

    if (!booking || !client || !amount) {
      return NextResponse.json(
        { success: false, message: 'Booking, Client, and Amount are required.' },
        { status: 400 }
      );
    }

    const receiptNumber = `REC-${Date.now().toString().slice(-6)}`;

    const newPayment = await Payment.create({
      receiptNumber,
      booking,
      client,
      amount: Number(amount),
      paymentMethod: paymentMethod || 'Bank Transfer',
      paymentType: paymentType || 'Installment',
      referenceNumber: referenceNumber || '',
      paymentDate: paymentDate || new Date(),
      status: 'Confirmed',
      remarks: remarks || '',
      receivedBy: receivedBy || null
    });

    // Automatically update Booking downPayment/received totals
    await Booking.findByIdAndUpdate(booking, {
      $inc: { downPayment: Number(amount) }
    });

    const populatedPayment = await Payment.findById(newPayment._id)
      .populate('client', 'name phone')
      .populate('booking');

    return NextResponse.json(
      { success: true, message: 'Payment recorded and receipt generated.', data: populatedPayment },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Payment Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}