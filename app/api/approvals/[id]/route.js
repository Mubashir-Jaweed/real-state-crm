import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import ApprovalRequest from '@/models/ApprovalRequest';
import { guard } from '@/lib/policy';
import { isValidObjectId } from '@/lib/api-utils';

// PUT: Process Approval Request (Approve or Reject)
async function handle_PUT(req, { params, user }) {
  try {
    if (!isValidObjectId(params?.id)) {
      return NextResponse.json({ success: false, message: 'Invalid approval request ID.' }, { status: 400 });
    }
    await connectDB();
    const body = await req.json();

    const { status, comments } = body;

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
        actionBy: user.id,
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

export const PUT = guard('approvals/[id]', 'PUT', handle_PUT);
