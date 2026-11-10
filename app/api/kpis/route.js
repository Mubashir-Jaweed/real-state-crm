import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import KPI from '@/models/KPI';

export async function GET() {
  try {
    await connectDB();
    const kpis = await KPI.find().populate('user', 'firstName lastName email').sort({ createdAt: -1 });
    return NextResponse.json({ success: true, count: kpis.length, data: kpis }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const newKPI = await KPI.create(body);
    return NextResponse.json({ success: true, message: 'KPI target created.', data: newKPI }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}