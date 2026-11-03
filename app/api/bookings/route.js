import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Booking from '@/models/Booking';
import Inventory from '@/models/Inventory';

// GET: Fetch all bookings with search and status filters
export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    let query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .populate('client', 'name phone email cnic')
      .populate('project', 'projectName location')
      .populate('unit', 'unitNumber block floor unitType price')
      .populate('bookedBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    // Client-side search filtering if search term provided
    let filteredBookings = bookings;
    if (search) {
      const term = search.toLowerCase();
      filteredBookings = bookings.filter((b) => 
        b.client?.name?.toLowerCase().includes(term) ||
        b.client?.phone?.includes(term) ||
        b.project?.projectName?.toLowerCase().includes(term) ||
        b.unit?.unitNumber?.toLowerCase().includes(term)
      );
    }

    return NextResponse.json({ success: true, count: filteredBookings.length, data: filteredBookings }, { status: 200 });
  } catch (error) {
    console.error("GET Bookings Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Create a new property booking
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { client, project, unit, bookingDate, totalAmount, downPayment, status, remarks } = body;

    if (!client || !project || !unit || !totalAmount) {
      return NextResponse.json(
        { success: false, message: 'Client, Project, Unit, and Total Amount are required.' },
        { status: 400 }
      );
    }

    const newBooking = await Booking.create({
      client,
      project,
      unit,
      bookingDate: bookingDate || new Date(),
      totalAmount: Number(totalAmount),
      downPayment: Number(downPayment) || 0,
      status: status || 'Confirmed',
      remarks: remarks || ''
    });

    // Automatically update inventory unit status to 'Booked'
    await Inventory.findByIdAndUpdate(unit, { status: 'Booked' });

    const populatedBooking = await Booking.findById(newBooking._id)
      .populate('client', 'name phone email')
      .populate('project', 'projectName')
      .populate('unit', 'unitNumber block floor');

    return NextResponse.json(
      { success: true, message: 'Booking created successfully.', data: populatedBooking },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Booking Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}