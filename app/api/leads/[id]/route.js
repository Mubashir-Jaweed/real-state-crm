import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Lead from '@/models/Lead';

// GET: Single Lead Details
export async function GET(req, { params }) {
  try {
    await connectDB();
    const lead = await Lead.findById(params.id)
      .populate('assignedTo', 'firstName lastName email')
      .populate('interestedProject', 'projectName location');

    if (!lead) {
      return NextResponse.json({ success: false, message: 'Lead record not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: lead }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT: Update Lead Details or Status
export async function PUT(req, { params }) {
  try {
    await connectDB();
    const body = await req.json();

    const updatedLead = await Lead.findByIdAndUpdate(params.id, body, {
      new: true,
      runValidators: true
    })
      .populate('assignedTo', 'firstName lastName')
      .populate('interestedProject', 'projectName');

    if (!updatedLead) {
      return NextResponse.json({ success: false, message: 'Lead update failed.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'Lead updated successfully.', data: updatedLead },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE: Delete Lead Record
export async function DELETE(req, { params }) {
  try {
    await connectDB();
    const deletedLead = await Lead.findByIdAndDelete(params.id);

    if (!deletedLead) {
      return NextResponse.json({ success: false, message: 'Lead record not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Lead deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}