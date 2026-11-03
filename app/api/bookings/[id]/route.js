import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Booking from '@/models/Booking';
import Inventory from '@/models/Inventory';

// GET: Single Booking Details
export async function GET(req, { params }) {
  try {
    await connectDB();
    const booking = await Booking.findById(params.id)
      .populate('client', 'name phone email cnic address')
      .populate('project', 'projectName location')
      .populate('unit', 'unitNumber block floor size price')
      .populate('bookedBy', 'firstName lastName');

    if (!booking) {
      return NextResponse.json({ success: false, message: 'Booking not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: booking }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT: Update Booking Details or Status
export async function PUT(req, { params }) {
  try {
    await connectDB();
    const body = await req.json();

    const booking = await Booking.findById(params.id);
    if (!booking) {
      return NextResponse.json({ success: false, message: 'Booking not found.' }, { status: 404 });
    }

    const updatedBooking = await Booking.findByIdAndUpdate(params.id, body, {
      new: true,
      runValidators: true
    })
      .populate('client', 'name phone')
      .populate('project', 'projectName')
      .populate('unit', 'unitNumber');

    // If status changed to Cancelled, release the inventory unit back to 'Available'
    if (body.status === 'Cancelled' && booking.status !== 'Cancelled') {
      await Inventory.findByIdAndUpdate(booking.unit, { status: 'Available' });
    }

    return NextResponse.json(
      { success: true, message: 'Booking updated successfully.', data: updatedBooking },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE: Delete Booking
export async function DELETE(req, { params }) {
  try {
    await connectDB();
    const booking = await Booking.findByIdAndDelete(params.id);

    if (!booking) {
      return NextResponse.json({ success: false, message: 'Booking not found.' }, { status: 404 });
    }

    // Release associated inventory unit
    if (booking.unit) {
      await Inventory.findByIdAndUpdate(booking.unit, { status: 'Available' });
    }

    return NextResponse.json({ success: true, message: 'Booking deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}