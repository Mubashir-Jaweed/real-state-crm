import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Lead from '@/models/Lead';

// GET: Fetch leads with status, source, and search filters
export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const source = searchParams.get('source');
    const search = searchParams.get('search');

    let query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    if (source && source !== 'All') {
      query.source = source;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } }
      ];
    }

    const leads = await Lead.find(query)
      .populate('assignedTo', 'firstName lastName email')
      .populate('interestedProject', 'projectName')
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, count: leads.length, data: leads }, { status: 200 });
  } catch (error) {
    console.error("GET Leads Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Create a new Lead
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { name, phone, email, source, status, priority, budget, city, interestedProject, assignedTo, remarks } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, message: 'Name and Phone number are required.' },
        { status: 400 }
      );
    }

    const newLead = await Lead.create({
      name,
      phone,
      email: email || '',
      source: source || 'Direct Inquiry',
      status: status || 'New',
      priority: priority || 'Medium',
      budget: budget ? Number(budget) : null,
      city: city || '',
      interestedProject: interestedProject || null,
      assignedTo: assignedTo || null,
      remarks: remarks || ''
    });

    const populatedLead = await Lead.findById(newLead._id)
      .populate('assignedTo', 'firstName lastName')
      .populate('interestedProject', 'projectName');

    return NextResponse.json(
      { success: true, message: 'Lead recorded successfully.', data: populatedLead },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Lead Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}