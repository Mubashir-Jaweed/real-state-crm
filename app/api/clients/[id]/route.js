import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Client from '@/models/Client';

// GET: Single Client Details
export async function GET(req, { params }) {
  try {
    await connectDB();
    const client = await Client.findById(params.id)
      .populate('assignedTo', 'firstName lastName email');

    if (!client) {
      return NextResponse.json({ success: false, message: 'Client not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: client }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT: Update Client Details
export async function PUT(req, { params }) {
  try {
    await connectDB();
    const body = await req.json();

    const updatedClient = await Client.findByIdAndUpdate(params.id, body, {
      new: true,
      runValidators: true
    }).populate('assignedTo', 'firstName lastName');

    if (!updatedClient) {
      return NextResponse.json({ success: false, message: 'Client update failed.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'Client updated successfully.', data: updatedClient },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE: Delete Client
export async function DELETE(req, { params }) {
  try {
    await connectDB();
    const deletedClient = await Client.findByIdAndDelete(params.id);

    if (!deletedClient) {
      return NextResponse.json({ success: false, message: 'Client not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Client deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}