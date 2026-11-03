import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Payment from '@/models/Payment';

// GET: Single Payment Receipt
export async function GET(req, { params }) {
  try {
    await connectDB();
    const payment = await Payment.findById(params.id)
      .populate('client', 'name phone email cnic address')
      .populate('booking')
      .populate('receivedBy', 'firstName lastName');

    if (!payment) {
      return NextResponse.json({ success: false, message: 'Payment receipt not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: payment }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT: Update Payment Record
export async function PUT(req, { params }) {
  try {
    await connectDB();
    const body = await req.json();

    const updatedPayment = await Payment.findByIdAndUpdate(params.id, body, {
      new: true,
      runValidators: true
    }).populate('client', 'name');

    if (!updatedPayment) {
      return NextResponse.json({ success: false, message: 'Payment update failed.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'Payment receipt updated successfully.', data: updatedPayment },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE: Delete Payment Record
export async function DELETE(req, { params }) {
  try {
    await connectDB();
    const deletedPayment = await Payment.findByIdAndDelete(params.id);

    if (!deletedPayment) {
      return NextResponse.json({ success: false, message: 'Payment receipt not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Payment receipt deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}