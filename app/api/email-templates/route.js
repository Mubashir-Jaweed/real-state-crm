import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import EmailTemplate from '@/models/EmailTemplate';
import { guard } from '@/lib/policy';

async function handle_GET() {
  try {
    await connectDB();
    const templates = await EmailTemplate.find().sort({ createdAt: -1 });
    return NextResponse.json({ success: true, count: templates.length, data: templates }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

async function handle_POST(req, { user }) {
  try {
    await connectDB();
    const body = await req.json();
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const mailBody = typeof body.body === 'string' ? body.body : '';
    if (!subject || !mailBody.trim()) {
      return NextResponse.json({ success: false, message: 'Subject and mail body are required.' }, { status: 400 });
    }
    const newTemplate = await EmailTemplate.create({
      subject,
      body: mailBody,
      ...(Array.isArray(body.replaceTags) ? { replaceTags: body.replaceTags.map(String) } : {}),
      ...(typeof body.attachmentUrl === 'string' ? { attachmentUrl: body.attachmentUrl } : {}),
      sendOnLeadCreate: body.sendOnLeadCreate === true,
      createdBy: [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Admin'
    });
    return NextResponse.json({ success: true, message: 'Email template created.', data: newTemplate }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export const GET = guard('email-templates', 'GET', handle_GET);
export const POST = guard('email-templates', 'POST', handle_POST);
