import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import EmailTemplate from '@/models/EmailTemplate';

export async function GET() {
  try {
    await connectDB();
    const templates = await EmailTemplate.find().sort({ createdAt: -1 });
    return NextResponse.json({ success: true, count: templates.length, data: templates }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const newTemplate = await EmailTemplate.create(body);
    return NextResponse.json({ success: true, message: 'Email template created.', data: newTemplate }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}