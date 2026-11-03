import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import SMSLog from '@/models/SMSLog';
import SMSMasking from '@/models/SMSMasking';

// GET: Fetch SMS communication logs and active maskings
export async function GET() {
  try {
    await connectDB();

    const [logs, maskings] = await Promise.all([
      SMSLog.find()
        .populate('lead', 'name phone')
        .populate('client', 'name phone')
        .populate('sentBy', 'firstName lastName')
        .sort({ createdAt: -1 }),
      SMSMasking.find({ status: 'Active' })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        logs,
        maskings
      }
    }, { status: 200 });
  } catch (error) {
    console.error("GET Communications Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Send/Log SMS Communication message
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { recipientPhone, message, masking, lead, client, sentBy } = body;

    if (!recipientPhone || !message) {
      return NextResponse.json(
        { success: false, message: 'Recipient Phone number and Message content are required.' },
        { status: 400 }
      );
    }

    const newSMS = await SMSLog.create({
      recipientPhone,
      message,
      masking: masking || '',
      status: 'Sent',
      lead: lead || null,
      client: client || null,
      sentBy: sentBy || null
    });

    return NextResponse.json(
      { success: true, message: 'SMS log recorded successfully.', data: newSMS },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Communication Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}