import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Inventory from '@/models/Inventory';
import Project from '@/models/Project';

// GET: Fetch all inventory units with search & status filters
export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const projectId = searchParams.get('project');
    const search = searchParams.get('search');

    let query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    if (projectId && projectId !== 'All') {
      query.project = projectId;
    }

    if (search) {
      query.$or = [
        { unitNumber: { $regex: search, $options: 'i' } },
        { block: { $regex: search, $options: 'i' } },
        { unitType: { $regex: search, $options: 'i' } }
      ];
    }

    const inventory = await Inventory.find(query)
      .populate('project', 'projectName location')
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, count: inventory.length, data: inventory }, { status: 200 });
  } catch (error) {
    console.error("GET Inventory Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Create a new inventory unit
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { unitNumber, project, unitType, floor, block, size, price, status, remarks } = body;

    if (!unitNumber || !project) {
      return NextResponse.json(
        { success: false, message: 'Unit Number and Project are required.' },
        { status: 400 }
      );
    }

    const newUnit = await Inventory.create({
      unitNumber,
      project,
      unitType: unitType || 'Apartment',
      floor: floor || '',
      block: block || '',
      size: size || '',
      price: Number(price) || 0,
      status: status || 'Available',
      remarks: remarks || ''
    });

    const populatedUnit = await Inventory.findById(newUnit._id).populate('project', 'projectName');

    return NextResponse.json(
      { success: true, message: 'Inventory unit created successfully.', data: populatedUnit },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Inventory Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}