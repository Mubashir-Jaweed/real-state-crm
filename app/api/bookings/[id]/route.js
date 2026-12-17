import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Booking from '@/models/Booking';
import Inventory from '@/models/Inventory';
import Payment from '@/models/Payment';
import { requireAuth, requireRole } from '@/lib/auth';
import { guard } from '@/lib/policy';

const VALID_BOOKING_STATUSES = ['Pending Approval', 'Approved', 'Cancelled'];

function normalizeBookingStatus(status) {
  if (status === 'Confirmed') return 'Approved';
  return VALID_BOOKING_STATUSES.includes(status) ? status : null;
}

async function handle_GET(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid booking ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const booking = await Booking.findById(params.id)
      .populate('client', 'name mobileNo phone email cmc cnic address')
      .populate('project', 'name projectName address location')
      .populate('inventory', 'unitNo unitNumber block floor size salePrice price')
      .populate('bookedBy', 'firstName lastName');

    if (!booking) {
      return NextResponse.json({ success: false, message: 'Booking not found.' }, { status: 404 });
    }

    const obj = booking.toObject();
    obj.status = normalizeBookingStatus(obj.status) || obj.status;

    return NextResponse.json({ success: true, data: obj }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_PUT(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid booking ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const body = await req.json();

    const booking = await Booking.findById(params.id);
    if (!booking) {
      return NextResponse.json({ success: false, message: 'Booking not found.' }, { status: 404 });
    }

    const currentCanonicalStatus = normalizeBookingStatus(booking.status) || booking.status;
    const updates = {};

    if (body.status !== undefined) {
      const canonicalStatus = normalizeBookingStatus(body.status);
      if (!canonicalStatus) {
        return NextResponse.json(
          { success: false, message: 'Invalid booking status. Allowed: Pending Approval, Approved, Cancelled.' },
          { status: 400 }
        );
      }

      if (canonicalStatus === 'Approved' && currentCanonicalStatus !== 'Approved') {
        const authz = await requireRole(req, ['Admin', 'Super Admin', 'Manager']);
        if (!authz.authorized) return authz.response;
        updates.approvedBy = mongoose.Types.ObjectId.isValid(authz.user.id) ? authz.user.id : null;
      }

      updates.status = canonicalStatus;
    }

    if (body.remarks !== undefined) updates.remarks = body.remarks;
    if (body.bookingDate !== undefined) updates.bookingDate = body.bookingDate;

    const inventoryId = booking.inventory ?? booking.unit;
    if (updates.status && updates.status !== 'Cancelled' && currentCanonicalStatus === 'Cancelled' && inventoryId) {
      const [unitDoc, otherActive] = await Promise.all([
        Inventory.findById(inventoryId),
        Booking.findOne({
          _id: { $ne: booking._id },
          $or: [{ inventory: inventoryId }, { unit: inventoryId }],
          status: { $in: ['Pending Approval', 'Approved', 'Confirmed'] }
        })
      ]);

      if ((unitDoc && unitDoc.status !== 'Available') || otherActive) {
        return NextResponse.json(
          { success: false, message: 'Cannot re-open booking because unit is no longer available.' },
          { status: 400 }
        );
      }
      await Inventory.findByIdAndUpdate(inventoryId, { status: 'Booked' });
    }

    const updatedBooking = await Booking.findByIdAndUpdate(params.id, updates, {
      new: true,
      runValidators: true
    })
      .populate('client', 'name mobileNo phone')
      .populate('project', 'name projectName')
      .populate('inventory', 'unitNo unitNumber');

    if (updates.status === 'Cancelled' && currentCanonicalStatus !== 'Cancelled' && inventoryId) {
      const otherActive = await Booking.findOne({
        _id: { $ne: booking._id },
        $or: [{ inventory: inventoryId }, { unit: inventoryId }],
        status: { $in: ['Pending Approval', 'Approved', 'Confirmed'] }
      });
      if (!otherActive) {
        await Inventory.findByIdAndUpdate(inventoryId, { status: 'Available' });
      }
    }

    return NextResponse.json(
      { success: true, message: 'Booking updated successfully.', data: updatedBooking },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_DELETE(req, { params }) {
  const authz = await requireRole(req, ['Admin', 'Super Admin', 'Manager']);
  if (!authz.authorized) return authz.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid booking ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const confirmedPaymentCount = await Payment.countDocuments({
      booking: params.id,
      status: 'Confirmed'
    });

    if (confirmedPaymentCount > 0) {
      return NextResponse.json(
        {
          success: false,
          message: 'Cannot delete booking with confirmed payments. Cancel or reject associated payments first.'
        },
        { status: 400 }
      );
    }

    const booking = await Booking.findByIdAndDelete(params.id);
    if (!booking) {
      return NextResponse.json({ success: false, message: 'Booking not found.' }, { status: 404 });
    }

    const inventoryId = booking.inventory ?? booking.unit;
    if (inventoryId) {
      const otherActive = await Booking.findOne({
        $or: [{ inventory: inventoryId }, { unit: inventoryId }],
        status: { $in: ['Pending Approval', 'Approved', 'Confirmed'] }
      });
      if (!otherActive) {
        await Inventory.findByIdAndUpdate(inventoryId, { status: 'Available' });
      }
    }

    return NextResponse.json({ success: true, message: 'Booking deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('bookings/[id]', 'GET', handle_GET);
export const PUT = guard('bookings/[id]', 'PUT', handle_PUT);
export const DELETE = guard('bookings/[id]', 'DELETE', handle_DELETE);
