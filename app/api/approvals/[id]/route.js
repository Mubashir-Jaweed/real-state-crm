import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import ApprovalRequest from '@/models/ApprovalRequest';

// PUT: Process Approval Request (Approve or Reject)
export async function PUT(req, { params }) {
  try {
    await connectDB();
    const body = await req.json();

    const { status, actionBy, comments } = body;

    if (!status || !['Approved', 'Rejected'].includes(status)) {
      return NextResponse.json(
        { success: false, message: 'Valid status (Approved/Rejected) is required.' },
        { status: 400 }
      );
    }

    const updatedRequest = await ApprovalRequest.findByIdAndUpdate(
      params.id,
      {
        status,
        actionBy: actionBy || null,
        comments: comments || '',
        actionAt: new Date()
      },
      { new: true }
    )
      .populate('requestedBy', 'firstName lastName')
      .populate('actionBy', 'firstName lastName');

    if (!updatedRequest) {
      return NextResponse.json({ success: false, message: 'Approval request not found.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: `Request successfully ${status.toLowerCase()}.`, data: updatedRequest },
      { status: 200 }
    );
  } catch (error) {
    console.error("PUT Approval Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}