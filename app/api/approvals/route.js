import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import ApprovalRequest from '@/models/ApprovalRequest';

// GET: Fetch all approval requests with status filter
export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');

    let query = {};
    if (status && status !== 'All') {
      query.status = status;
    }

    const requests = await ApprovalRequest.find(query)
      .populate('requestedBy', 'firstName lastName email')
      .populate('actionBy', 'firstName lastName email')
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, count: requests.length, data: requests }, { status: 200 });
  } catch (error) {
    console.error("GET Approvals Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Create a new approval request
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { referenceType, referenceId, requestedBy, comments } = body;

    if (!referenceType || !referenceId || !requestedBy) {
      return NextResponse.json(
        { success: false, message: 'Reference Type, Reference ID, and Requested By user are required.' },
        { status: 400 }
      );
    }

    const newRequest = await ApprovalRequest.create({
      referenceType,
      referenceId,
      requestedBy,
      status: 'Pending',
      comments: comments || ''
    });

    const populatedRequest = await ApprovalRequest.findById(newRequest._id)
      .populate('requestedBy', 'firstName lastName');

    return NextResponse.json(
      { success: true, message: 'Approval request submitted successfully.', data: populatedRequest },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Approval Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}