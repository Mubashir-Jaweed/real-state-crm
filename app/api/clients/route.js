import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Client from '@/models/Client';

// GET: Fetch clients with search & status filters
export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    let query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { cnic: { $regex: search, $options: 'i' } }
      ];
    }

    const clients = await Client.find(query)
      .populate('assignedTo', 'firstName lastName email')
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, count: clients.length, data: clients }, { status: 200 });
  } catch (error) {
    console.error("GET Clients Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Create a new Client
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { name, phone, email, cnic, address, city, status, assignedTo, remarks } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, message: 'Name and Phone number are required.' },
        { status: 400 }
      );
    }

    const newClient = await Client.create({
      name,
      phone,
      email,
      cnic,
      address,
      city,
      status: status || 'Active',
      assignedTo: assignedTo || null,
      remarks
    });

    const populatedClient = await Client.findById(newClient._id)
      .populate('assignedTo', 'firstName lastName');

    return NextResponse.json(
      { success: true, message: 'Client created successfully.', data: populatedClient },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Client Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}