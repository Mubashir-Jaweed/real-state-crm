import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Booking from '@/models/Booking';
import Inventory from '@/models/Inventory';
import { requireAuth, requireRole } from '@/lib/auth';
import { guard } from '@/lib/policy';

async function handle_GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const pendingBookings = await Booking.find({ status: 'Pending Approval' })
      .populate('client', 'name mobileNo phone email')
      .populate('project', 'name projectName')
      .populate('inventory', 'unitNo unitNumber block floor salePrice')
      .populate('bookedBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    return NextResponse.json(
      { success: true, count: pendingBookings.length, data: pendingBookings },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET Approvals Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load pending approvals.' }, { status: 500 });
  }
}

async function handle_PUT(req) {
  const authz = await requireRole(req, ['Admin', 'Super Admin', 'Manager']);
  if (!authz.authorized) return authz.response;

  try {
    await connectDB();
    const body = await req.json();
    const bookingId = body.bookingId ?? body.id;
    const action = body.action ?? body.status;

    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return NextResponse.json({ success: false, message: 'Valid booking ID is required.' }, { status: 400 });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return NextResponse.json({ success: false, message: 'Booking not found.' }, { status: 404 });
    }

    if (booking.status !== 'Pending Approval') {
      return NextResponse.json(
        { success: false, message: `Booking cannot be processed from status '${booking.status}'.` },
        { status: 400 }
      );
    }

    let nextStatus = null;
    if (action === 'Approve' || action === 'Approved') {
      nextStatus = 'Approved';
    } else if (action === 'Reject' || action === 'Cancel' || action === 'Cancelled') {
      nextStatus = 'Cancelled';
    }

    if (!nextStatus) {
      return NextResponse.json(
        { success: false, message: 'Invalid approval action. Use Approved or Cancelled.' },
        { status: 400 }
      );
    }

    const updated = await Booking.findByIdAndUpdate(
      bookingId,
      {
        status: nextStatus,
        approvedBy: mongoose.Types.ObjectId.isValid(authz.user.id) ? authz.user.id : null,
        ...(body.remarks !== undefined ? { remarks: body.remarks } : {})
      },
      { new: true, runValidators: true }
    );

    const inventoryId = booking.inventory ?? booking.unit;
    if (inventoryId) {
      if (nextStatus === 'Approved') {
        await Inventory.findByIdAndUpdate(inventoryId, { status: 'Booked' });
      } else if (nextStatus === 'Cancelled') {
        const otherActive = await Booking.findOne({
          _id: { $ne: booking._id },
          $or: [{ inventory: inventoryId }, { unit: inventoryId }],
          status: { $in: ['Pending Approval', 'Approved', 'Confirmed'] }
        });
        if (!otherActive) {
          await Inventory.findByIdAndUpdate(inventoryId, { status: 'Available' });
        }
      }
    }

    return NextResponse.json(
      { success: true, message: `Booking ${nextStatus.toLowerCase()}.`, data: updated },
      { status: 200 }
    );
  } catch (error) {
    console.error('PUT Approvals Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('approvals', 'GET', handle_GET);
export const PUT = guard('approvals', 'PUT', handle_PUT);
