// app/api/clients/[id]/route.js
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Client from '@/models/Client';
import { requireAuth } from '@/lib/auth';
import { guard } from '@/lib/policy';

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

async function handle_GET(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid client ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const client = await Client.findById(params.id).populate('assignTo', 'firstName lastName email');
    if (!client) {
      return NextResponse.json({ success: false, message: 'Client not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: normalizeClientOutput(client) }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_PUT(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid client ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const body = await req.json();
    const updates = {};

    if (body.name !== undefined) updates.name = body.name.trim();
    if (body.mobileNo !== undefined || body.phone !== undefined) {
      updates.mobileNo = (body.mobileNo ?? body.phone).trim();
    }
    if (body.cmc !== undefined || body.cnic !== undefined) {
      updates.cmc = (body.cmc ?? body.cnic).trim();
    }
    if (body.email !== undefined) updates.email = body.email.trim();
    if (body.address !== undefined) updates.address = body.address;
    if (body.city !== undefined) updates.city = body.city;
    if (body.status !== undefined) updates.status = body.status;
    if (body.remarks !== undefined) updates.remarks = body.remarks;
    if (body.assignTo !== undefined || body.assignedTo !== undefined) {
      const assignVal = body.assignTo ?? body.assignedTo;
      if (assignVal && !mongoose.Types.ObjectId.isValid(assignVal)) {
        return NextResponse.json({ success: false, message: 'Invalid assigned user ID.' }, { status: 400 });
      }
      updates.assignTo = assignVal || null;
    }

    const updated = await Client.findByIdAndUpdate(params.id, updates, {
      new: true,
      runValidators: true
    }).populate('assignTo', 'firstName lastName email');

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Client not found.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'Client updated successfully.', data: normalizeClientOutput(updated) },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_DELETE(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid client ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const deleted = await Client.findByIdAndDelete(params.id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Client not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: 'Client deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('clients/[id]', 'GET', handle_GET);
export const PUT = guard('clients/[id]', 'PUT', handle_PUT);
export const DELETE = guard('clients/[id]', 'DELETE', handle_DELETE);
