import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Model from '@/models/Communication';
import { verifyAuth } from '@/middleware/auth';

/**
 * @route   GET /api/communications/[id]
 * @desc    Get a single record by ID
 */
export async function GET(req, { params }) {
  try {
    await connectDB();
    const auth = verifyAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const data = await Model.findById(params.id);
    if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ success: true, data }, { status: 200 });
  } catch (error) { return NextResponse.json({ success: false, error: error.message }, { status: 500 }); }
}

/**
 * @route   PUT /api/communications/[id]
 * @desc    Update a single record by ID
 */
export async function PUT(req, { params }) {
  try {
    await connectDB();
    const auth = verifyAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await req.json();
    const data = await Model.findByIdAndUpdate(params.id, body, { new: true, runValidators: true });
    if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ success: true, data }, { status: 200 });
  } catch (error) { return NextResponse.json({ success: false, error: error.message }, { status: 500 }); }
}

/**
 * @route   DELETE /api/communications/[id]
 * @desc    Delete a single record by ID
 */
export async function DELETE(req, { params }) {
  try {
    await connectDB();
    const auth = verifyAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const data = await Model.findByIdAndDelete(params.id);
    if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ success: true, message: 'Deleted successfully' }, { status: 200 });
  } catch (error) { return NextResponse.json({ success: false, error: error.message }, { status: 500 }); }
}
