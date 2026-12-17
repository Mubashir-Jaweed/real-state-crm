import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Town from '@/models/Town';
import { guard } from '@/lib/policy';

async function handle_GET() {
  try {
    await connectDB();
    const towns = await Town.find().sort({ townName: 1 });
    return NextResponse.json({ success: true, count: towns.length, data: towns }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

async function handle_POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const townName = typeof body.townName === 'string' ? body.townName.trim() : '';
    if (!townName) {
      return NextResponse.json({ success: false, message: 'Town name is required.' }, { status: 400 });
    }
    const newTown = await Town.create({
      townName,
      ...(typeof body.state === 'string' ? { state: body.state.trim() } : {}),
      ...(typeof body.city === 'string' ? { city: body.city.trim() } : {}),
      ...(typeof body.unionCouncil === 'string' ? { unionCouncil: body.unionCouncil.trim() } : {})
    });
    return NextResponse.json({ success: true, message: 'Town location added.', data: newTown }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export const GET = guard('towns', 'GET', handle_GET);
export const POST = guard('towns', 'POST', handle_POST);
