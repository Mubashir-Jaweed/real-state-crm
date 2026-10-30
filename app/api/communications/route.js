import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Model from '@/models/Communication';
import { verifyAuth } from '@/middleware/auth';

/**
 * @route   GET /api/communications
 * @desc    Get all records with filters, search, pagination, and sorting
 * @query   page, limit, search, sortBy, sortOrder, [any field name for exact match filter]
 * @return  { success: true, data: Array, total: Number, page: Number }
 */
export async function GET(req) {
  try {
    await connectDB();
    const auth = verifyAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 15;
    const search = searchParams.get('search') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 1 : -1;

    let query = {};
    // Dynamic search logic
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    // Add exact match filters for any other query params provided
    for (const [key, value] of searchParams.entries()) {
      if (!['page', 'limit', 'search', 'sortBy', 'sortOrder'].includes(key)) {
        query[key] = value;
      }
    }

    const data = await Model.find(query)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit);
      
    const total = await Model.countDocuments(query);

    return NextResponse.json({ success: true, total, page, totalPages: Math.ceil(total / limit), data }, { status: 200 });
  } catch (error) { return NextResponse.json({ success: false, error: error.message }, { status: 500 }); }
}

/**
 * @route   POST /api/communications
 * @desc    Create a new record
 * @body    { ...fields }
 * @return  { success: true, data: Object }
 */
export async function POST(req) {
  try {
    await connectDB();
    const auth = verifyAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await req.json();
    const newData = await Model.create(body);
    return NextResponse.json({ success: true, data: newData }, { status: 201 });
  } catch (error) { return NextResponse.json({ success: false, error: error.message }, { status: 500 }); }
}

/**
 * @route   DELETE /api/communications
 * @desc    Delete all records (Use with extreme caution!)
 */
export async function DELETE(req) {
  try {
    await connectDB();
    const auth = verifyAuth(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    
    // Optional: add strict role check here
    await Model.deleteMany({});
    return NextResponse.json({ success: true, message: 'All records deleted.' }, { status: 200 });
  } catch (error) { return NextResponse.json({ success: false, error: error.message }, { status: 500 }); }
}
