// app/api/clients/route.js
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Client from '@/models/Client';
import { requireAuth } from '@/lib/auth';

function normalizeClientOutput(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  const mobileNo = obj.mobileNo ?? obj.phone ?? '';
  const cmc = obj.cmc ?? obj.cnic ?? '';
  const assignTo = obj.assignTo ?? obj.assignedTo ?? null;

  return {
    ...obj,
    mobileNo,
    phone: mobileNo,
    cmc,
    cnic: cmc,
    assignTo,
    assignedTo: assignTo
  };
}

export async function GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search')?.trim();

    const query = {};
    if (status && status !== 'All') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { mobileNo: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { cmc: { $regex: search, $options: 'i' } },
        { cnic: { $regex: search, $options: 'i' } }
      ];
    }

    const clients = await Client.find(query)
      .populate('assignTo', 'firstName lastName email')
      .sort({ createdAt: -1 });

    const normalized = clients.map(normalizeClientOutput);
    return NextResponse.json({ success: true, count: normalized.length, data: normalized }, { status: 200 });
  } catch (error) {
    console.error('GET Clients Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch clients.' }, { status: 500 });
  }
}

export async function POST(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const body = await req.json();

    const name = body.name?.trim();
    const mobileNo = (body.mobileNo ?? body.phone ?? '').trim();
    const cmc = (body.cmc ?? body.cnic ?? '').trim();
    const assignTo = body.assignTo ?? body.assignedTo ?? null;

    if (!name || !mobileNo) {
      return NextResponse.json(
        { success: false, message: 'Name and phone/mobile number are required.' },
        { status: 400 }
      );
    }

    if (assignTo && !mongoose.Types.ObjectId.isValid(assignTo)) {
      return NextResponse.json({ success: false, message: 'Invalid assigned user ID.' }, { status: 400 });
    }

    const newClient = await Client.create({
      name,
      mobileNo,
      email: body.email?.trim() || '',
      cmc,
      address: body.address || '',
      city: body.city || '',
      status: body.status || 'Active',
      assignTo: assignTo || null,
      remarks: body.remarks || ''
    });

    const populated = await Client.findById(newClient._id).populate('assignTo', 'firstName lastName email');
    return NextResponse.json(
      { success: true, message: 'Client created successfully.', data: normalizeClientOutput(populated) },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST Client Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}