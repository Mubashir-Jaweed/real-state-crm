import { NextResponse } from 'next/server';
import crypto from 'crypto';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Payment from '@/models/Payment';
import Booking from '@/models/Booking';
import { requireAuth } from '@/lib/auth';
import { guard } from '@/lib/policy';
import Client from '@/models/Client';
import { escapeRegex, parsePagination, paginationBody, parseSort } from '@/lib/api-utils';

function generateReceiptNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `REC-${datePart}-${randomPart}`;
}

function isBookingApproved(status) {
  return status === 'Approved' || status === 'Confirmed';
}

async function handle_GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const bookingId = searchParams.get('booking');
    const paymentMethod = searchParams.get('method');
    const search = searchParams.get('search')?.trim();

    const query = {};
    if (bookingId && bookingId !== 'All') {
      if (!mongoose.Types.ObjectId.isValid(bookingId)) {
        return NextResponse.json({ success: false, message: 'Invalid booking ID.' }, { status: 400 });
      }
      query.booking = bookingId;
    }

    if (paymentMethod && paymentMethod !== 'All') {
      query.paymentMethod = paymentMethod;
    }

    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      const clientIds = await Client.find({ $or: [{ name: rx }, { mobileNo: rx }, { phone: rx }] })
        .select('_id')
        .limit(20000)
        .lean();
      query.$or = [
        { receiptNumber: rx },
        { referenceNumber: rx },
        { client: { $in: clientIds.map((c) => c._id) } }
      ];
    }

    const pg = parsePagination(searchParams);
    const sort = parseSort(searchParams, ['paymentDate', 'createdAt', 'amount'], { paymentDate: -1 });

    const [payments, total] = await Promise.all([
      Payment.find(query)
        .populate('client', 'name mobileNo phone email cmc cnic')
        .populate('booking')
        .populate('receivedBy', 'firstName lastName')
        .sort(sort)
        .skip(pg.skip)
        .limit(pg.limit),
      pg.paginated ? Payment.countDocuments(query) : null
    ]);

    return NextResponse.json(
      { success: true, count: payments.length, data: payments, ...paginationBody(pg, total) },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET Payments Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch payments.' }, { status: 500 });
  }
}

async function handle_POST(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const body = await req.json();

    const { booking, client, amount, paymentMethod, paymentType, referenceNumber, paymentDate, remarks } = body;
    const numericAmount = Number(amount);

    if (!booking || !client || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { success: false, message: 'Valid booking, client, and positive payment amount are required.' },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(booking) || !mongoose.Types.ObjectId.isValid(client)) {
      return NextResponse.json({ success: false, message: 'Invalid booking or client ID.' }, { status: 400 });
    }

    const bookingDoc = await Booking.findById(booking);
    if (!bookingDoc) {
      return NextResponse.json({ success: false, message: 'Booking record not found.' }, { status: 404 });
    }

    if (bookingDoc.status === 'Cancelled') {
      return NextResponse.json(
        { success: false, message: 'Cannot record payment against a cancelled booking.' },
        { status: 400 }
      );
    }

    if (!isBookingApproved(bookingDoc.status)) {
      return NextResponse.json(
        {
          success: false,
          message: `Payments can only be recorded against Approved bookings (current status: ${bookingDoc.status}).`
        },
        { status: 400 }
      );
    }

    if (bookingDoc.client && bookingDoc.client.toString() !== client.toString()) {
      return NextResponse.json(
        { success: false, message: 'Selected client does not match the client associated with this booking.' },
        { status: 400 }
      );
    }

    const netSaleAmount = Number(bookingDoc.netSaleAmount ?? bookingDoc.actualPrice ?? bookingDoc.totalAmount ?? 0);
    const paymentPayload = {
      receiptNumber: generateReceiptNumber(),
      booking,
      client: bookingDoc.client || client,
      amount: numericAmount,
      paymentMethod: paymentMethod || 'Bank Transfer',
      paymentType: paymentType || 'Installment',
      referenceNumber: referenceNumber || '',
      paymentDate: paymentDate || new Date(),
      status: 'Confirmed',
      remarks: remarks || '',
      receivedBy: mongoose.Types.ObjectId.isValid(auth.user.id) ? auth.user.id : null
    };

    let createdPaymentId = null;
    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const agg = await Payment.aggregate([
          { $match: { booking: new mongoose.Types.ObjectId(booking), status: 'Confirmed' } },
          { $group: { _id: null, totalPaid: { $sum: '$amount' } } }
        ]).session(session);

        const alreadyPaid = agg[0]?.totalPaid || 0;
        if (netSaleAmount > 0 && alreadyPaid + numericAmount > netSaleAmount) {
          throw new Error(
            `OVERPAYMENT:Payment exceeds remaining balance (Remaining: ${Math.max(0, netSaleAmount - alreadyPaid).toLocaleString()}).`
          );
        }

        const [created] = await Payment.create([paymentPayload], { session });
        createdPaymentId = created._id;
      });
    } catch (txError) {
      if (txError.message?.startsWith('OVERPAYMENT:')) {
        return NextResponse.json(
          { success: false, message: txError.message.replace('OVERPAYMENT:', '') },
          { status: 400 }
        );
      }

      const isUnsupportedTx =
        txError.code === 20 ||
        txError.codeName === 'IllegalOperation' ||
        /Transaction numbers are only allowed on a replica set/i.test(txError.message || '');

      if (!isUnsupportedTx) {
        throw txError;
      }

      const preAgg = await Payment.aggregate([
        { $match: { booking: new mongoose.Types.ObjectId(booking), status: 'Confirmed' } },
        { $group: { _id: null, totalPaid: { $sum: '$amount' } } }
      ]);
      const prePaid = preAgg[0]?.totalPaid || 0;
      if (netSaleAmount > 0 && prePaid + numericAmount > netSaleAmount) {
        return NextResponse.json(
          {
            success: false,
            message: `Payment exceeds remaining balance (Remaining: ${Math.max(0, netSaleAmount - prePaid).toLocaleString()}).`
          },
          { status: 400 }
        );
      }

      const created = await Payment.create(paymentPayload);
      createdPaymentId = created._id;

      const postAgg = await Payment.aggregate([
        { $match: { booking: new mongoose.Types.ObjectId(booking), status: 'Confirmed' } },
        { $group: { _id: null, totalPaid: { $sum: '$amount' } } }
      ]);
      const postPaid = postAgg[0]?.totalPaid || 0;
      if (netSaleAmount > 0 && postPaid > netSaleAmount) {
        await Payment.deleteOne({ _id: createdPaymentId });
        return NextResponse.json(
          { success: false, message: 'Concurrent payment exceeded booking balance. Receipt aborted.' },
          { status: 409 }
        );
      }
    } finally {
      await session.endSession();
    }

    const populated = await Payment.findById(createdPaymentId)
      .populate('client', 'name mobileNo phone')
      .populate('booking');

    return NextResponse.json(
      { success: true, message: 'Payment recorded and receipt generated.', data: populated },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST Payment Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('payments', 'GET', handle_GET);
export const POST = guard('payments', 'POST', handle_POST);
