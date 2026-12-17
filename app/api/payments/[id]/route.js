import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Payment from '@/models/Payment';
import Booking from '@/models/Booking';
import { requireAuth, requireRole } from '@/lib/auth';
import { guard } from '@/lib/policy';

const VALID_PAYMENT_STATUSES = ['Pending', 'Confirmed', 'Rejected', 'Cancelled'];

function isBookingApproved(status) {
  return status === 'Approved' || status === 'Confirmed';
}

async function handle_GET(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid payment ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const payment = await Payment.findById(params.id)
      .populate('client', 'name mobileNo phone email cmc cnic address')
      .populate('booking')
      .populate('receivedBy', 'firstName lastName');

    if (!payment) {
      return NextResponse.json({ success: false, message: 'Payment receipt not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: payment }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_PUT(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid payment ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const existing = await Payment.findById(params.id);
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Payment receipt not found.' }, { status: 404 });
    }

    const body = await req.json();
    const updates = {};

    if (body.status !== undefined) {
      if (!VALID_PAYMENT_STATUSES.includes(body.status)) {
        return NextResponse.json(
          { success: false, message: 'Invalid payment status. Allowed: Pending, Confirmed, Rejected, Cancelled.' },
          { status: 400 }
        );
      }
      if ((body.status === 'Rejected' || body.status === 'Cancelled') && existing.status === 'Confirmed') {
        const authz = await requireRole(req, ['Admin', 'Super Admin', 'Manager']);
        if (!authz.authorized) return authz.response;
      }
      updates.status = body.status;
    }

    if (body.paymentMethod !== undefined) updates.paymentMethod = body.paymentMethod;
    if (body.paymentType !== undefined) updates.paymentType = body.paymentType;
    if (body.referenceNumber !== undefined) updates.referenceNumber = body.referenceNumber;
    if (body.remarks !== undefined) updates.remarks = body.remarks;

    if (body.amount !== undefined) {
      const amt = Number(body.amount);
      if (!Number.isFinite(amt) || amt <= 0) {
        return NextResponse.json({ success: false, message: 'Amount must be greater than zero.' }, { status: 400 });
      }
      if (amt !== existing.amount && existing.status === 'Confirmed') {
        const authz = await requireRole(req, ['Admin', 'Super Admin', 'Manager']);
        if (!authz.authorized) return authz.response;
      }
      updates.amount = amt;
    }

    const targetStatus = updates.status ?? existing.status;
    const targetAmount = updates.amount ?? existing.amount;
    let netSaleAmount = 0;

    if (targetStatus === 'Confirmed') {
      const bookingDoc = await Booking.findById(existing.booking);
      if (!bookingDoc) {
        return NextResponse.json({ success: false, message: 'Associated booking not found.' }, { status: 404 });
      }
      if (!isBookingApproved(bookingDoc.status)) {
        return NextResponse.json(
          { success: false, message: 'Cannot confirm payment unless associated booking is Approved.' },
          { status: 400 }
        );
      }

      netSaleAmount = Number(bookingDoc.netSaleAmount ?? bookingDoc.actualPrice ?? bookingDoc.totalAmount ?? 0);
      if (netSaleAmount > 0) {
        const otherConfirmed = await Payment.aggregate([
          {
            $match: {
              booking: existing.booking,
              status: 'Confirmed',
              _id: { $ne: existing._id }
            }
          },
          { $group: { _id: null, totalPaid: { $sum: '$amount' } } }
        ]);
        const otherTotal = otherConfirmed[0]?.totalPaid || 0;
        if (otherTotal + targetAmount > netSaleAmount) {
          return NextResponse.json(
            {
              success: false,
              message: `Updated payment exceeds remaining booking balance (Remaining: ${Math.max(0, netSaleAmount - otherTotal).toLocaleString()}).`
            },
            { status: 400 }
          );
        }
      }
    }

    const updated = await Payment.findByIdAndUpdate(params.id, updates, {
      new: true,
      runValidators: true
    }).populate('client', 'name mobileNo phone');

    if (targetStatus === 'Confirmed' && netSaleAmount > 0) {
      const postAgg = await Payment.aggregate([
        { $match: { booking: existing.booking, status: 'Confirmed' } },
        { $group: { _id: null, totalPaid: { $sum: '$amount' } } }
      ]);
      const postTotal = postAgg[0]?.totalPaid || 0;
      if (postTotal > netSaleAmount) {
        await Payment.findByIdAndUpdate(params.id, {
          status: existing.status,
          amount: existing.amount
        });
        return NextResponse.json(
          { success: false, message: 'Concurrent payment update exceeded booking balance. Change reverted.' },
          { status: 409 }
        );
      }
    }

    return NextResponse.json(
      { success: true, message: 'Payment receipt updated successfully.', data: updated },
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
    return NextResponse.json({ success: false, message: 'Invalid payment ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const deleted = await Payment.findByIdAndDelete(params.id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Payment receipt not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: 'Payment receipt deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('payments/[id]', 'GET', handle_GET);
export const PUT = guard('payments/[id]', 'PUT', handle_PUT);
export const DELETE = guard('payments/[id]', 'DELETE', handle_DELETE);
