import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Inventory from '@/models/Inventory';

// GET: Single Inventory Unit
export async function GET(req, { params }) {
  try {
    await connectDB();
    const unit = await Inventory.findById(params.id).populate('project', 'projectName location');

    if (!unit) {
      return NextResponse.json({ success: false, message: 'Inventory unit not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: unit }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT: Update Inventory Unit
export async function PUT(req, { params }) {
  try {
    await connectDB();
    const body = await req.json();

    const updatedUnit = await Inventory.findByIdAndUpdate(params.id, body, {
      new: true,
      runValidators: true
    }).populate('project', 'projectName');

    if (!updatedUnit) {
      return NextResponse.json({ success: false, message: 'Inventory unit update failed.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'Inventory unit updated successfully.', data: updatedUnit },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE: Delete Inventory Unit
export async function DELETE(req, { params }) {
  try {
    await connectDB();
    const deletedUnit = await Inventory.findByIdAndDelete(params.id);

    if (!deletedUnit) {
      return NextResponse.json({ success: false, message: 'Inventory unit not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Inventory unit deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}