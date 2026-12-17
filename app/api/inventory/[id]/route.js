// app/api/inventory/[id]/route.js
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Inventory from '@/models/Inventory';
import { requireAuth } from '@/lib/auth';
import { guard } from '@/lib/policy';

function normalizeInventoryOutput(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  const unitNo = obj.unitNo ?? obj.unitNumber ?? '';
  const salePrice = obj.salePrice ?? obj.price ?? 0;
  const inventoryType = obj.inventoryType ?? obj.unitType ?? 'Apartment';

  let project = obj.project;
  if (project && typeof project === 'object') {
    const pName = project.name ?? project.projectName ?? '';
    const pAddress = project.address ?? project.location ?? '';
    project = { ...project, name: pName, projectName: pName, address: pAddress, location: pAddress };
  }

  return {
    ...obj,
    project,
    unitNo,
    unitNumber: unitNo,
    salePrice,
    price: salePrice,
    inventoryType,
    unitType: inventoryType
  };
}

async function handle_GET(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid inventory unit ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const unit = await Inventory.findById(params.id).populate('project', 'name projectName address location');
    if (!unit) {
      return NextResponse.json({ success: false, message: 'Inventory unit not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: normalizeInventoryOutput(unit) }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_PUT(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid inventory unit ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const body = await req.json();
    const updates = {};

    if (body.unitNo !== undefined || body.unitNumber !== undefined) {
      updates.unitNo = (body.unitNo ?? body.unitNumber).trim();
    }
    if (body.salePrice !== undefined || body.price !== undefined) {
      updates.salePrice = Number(body.salePrice ?? body.price) || 0;
    }
    if (body.inventoryType !== undefined || body.unitType !== undefined) {
      updates.inventoryType = body.inventoryType ?? body.unitType;
    }
    if (body.block !== undefined) updates.block = body.block;
    if (body.floor !== undefined) updates.floor = body.floor;
    if (body.size !== undefined) updates.size = body.size;
    if (body.status !== undefined) updates.status = body.status;
    if (body.remarks !== undefined) updates.remarks = body.remarks;

    const updated = await Inventory.findByIdAndUpdate(params.id, updates, {
      new: true,
      runValidators: true
    }).populate('project', 'name projectName address location');

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Inventory unit not found.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'Inventory unit updated successfully.', data: normalizeInventoryOutput(updated) },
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
    return NextResponse.json({ success: false, message: 'Invalid inventory unit ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const deleted = await Inventory.findByIdAndDelete(params.id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Inventory unit not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: 'Inventory unit deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('inventory/[id]', 'GET', handle_GET);
export const PUT = guard('inventory/[id]', 'PUT', handle_PUT);
export const DELETE = guard('inventory/[id]', 'DELETE', handle_DELETE);
