import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Setting from '@/models/Setting';

// GET: Fetch system options
export async function GET() {
  try {
    await connectDB();
    let settings = await Setting.findOne();

    if (!settings) {
      settings = await Setting.create({
        companyName: 'Al-Ghafoor Group',
        currency: 'PKR',
        supportEmail: 'info@alghafoor.com',
        phone: '+92 21 111 222 333'
      });
    }

    return NextResponse.json({ success: true, data: settings }, { status: 200 });
  } catch (error) {
    console.error("GET Settings Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT: Update system options
export async function PUT(req) {
  try {
    await connectDB();
    const body = await req.json();

    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create(body);
    } else {
      settings = await Setting.findByIdAndUpdate(settings._id, body, { new: true });
    }

    return NextResponse.json({ success: true, message: 'Settings updated successfully.', data: settings }, { status: 200 });
  } catch (error) {
    console.error("PUT Settings Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}