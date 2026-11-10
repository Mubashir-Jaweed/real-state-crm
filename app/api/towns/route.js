import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Town from '@/models/Town';

export async function GET() {
  try {
    await connectDB();
    const towns = await Town.find().sort({ townName: 1 });
    return NextResponse.json({ success: true, count: towns.length, data: towns }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const newTown = await Town.create(body);
    return NextResponse.json({ success: true, message: 'Town location added.', data: newTown }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}