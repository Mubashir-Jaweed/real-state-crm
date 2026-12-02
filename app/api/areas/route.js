import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Area from '@/models/Area';
import { requireAuth } from '@/lib/auth';

export async function GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const areas = await Area.find({ status: { $ne: 'Inactive' } }).sort({ name: 1 });
    return NextResponse.json({ success: true, count: areas.length, data: areas }, { status: 200 });
  } catch (error) {
    console.error('GET Areas Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch areas.' }, { status: 500 });
  }
}

export async function POST(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const body = await req.json();
    const name = body.name?.trim();
    if (!name) {
      return NextResponse.json({ success: false, message: 'Area name is required.' }, { status: 400 });
    }

    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing = await Area.findOne({ name: { $regex: `^${escaped}$`, $options: 'i' } });
    if (existing) {
      return NextResponse.json({ success: true, data: existing }, { status: 200 });
    }

    const area = await Area.create({
      name,
      city: body.city?.trim() || '',
      status: 'Active'
    });

    return NextResponse.json({ success: true, data: area }, { status: 201 });
  } catch (error) {
    console.error('POST Area Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}