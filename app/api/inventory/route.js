// app/api/inventory/route.js
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Inventory from '@/models/Inventory';
import Project from '@/models/Project';
import { requireAuth } from '@/lib/auth';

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

export async function GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const projectId = searchParams.get('project');
    const search = searchParams.get('search')?.trim();

    const query = {};
    if (status && status !== 'All') {
      query.status = status;
    }

    if (projectId && projectId !== 'All') {
      if (!mongoose.Types.ObjectId.isValid(projectId)) {
        return NextResponse.json({ success: false, message: 'Invalid project ID filter.' }, { status: 400 });
      }
      query.project = projectId;
    }

    if (search) {
      query.$or = [
        { unitNo: { $regex: search, $options: 'i' } },
        { unitNumber: { $regex: search, $options: 'i' } },
        { block: { $regex: search, $options: 'i' } },
        { inventoryType: { $regex: search, $options: 'i' } },
        { unitType: { $regex: search, $options: 'i' } }
      ];
    }

    const units = await Inventory.find(query)
      .populate('project', 'name projectName address location')
      .sort({ createdAt: -1 });

    const normalized = units.map(normalizeInventoryOutput);
    return NextResponse.json({ success: true, count: normalized.length, data: normalized }, { status: 200 });
  } catch (error) {
    console.error('GET Inventory Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch inventory.' }, { status: 500 });
  }
}

export async function POST(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const body = await req.json();

    const unitNo = (body.unitNo ?? body.unitNumber ?? '').trim();
    const project = body.project;
    const inventoryType = body.inventoryType ?? body.unitType ?? 'Apartment';
    const salePrice = Number(body.salePrice ?? body.price ?? 0);

    if (!unitNo || !project) {
      return NextResponse.json(
        { success: false, message: 'Unit number and project are required.' },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(project)) {
      return NextResponse.json({ success: false, message: 'Invalid project ID.' }, { status: 400 });
    }

    const newUnit = await Inventory.create({
      unitNo,
      project,
      inventoryType,
      floor: body.floor || '',
      block: body.block || '',
      size: body.size || '',
      salePrice,
      status: body.status || 'Available',
      remarks: body.remarks || ''
    });

    const populated = await Inventory.findById(newUnit._id).populate(
      'project',
      'name projectName address location'
    );

    return NextResponse.json(
      { success: true, message: 'Inventory unit created successfully.', data: normalizeInventoryOutput(populated) },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST Inventory Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}