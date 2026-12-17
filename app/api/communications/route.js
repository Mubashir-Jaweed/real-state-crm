import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import SMSLog from '@/models/SMSLog';
import Communication from '@/models/Communication';
import Client from '@/models/Client';
import Project from '@/models/Project';
import SMSMasking from '@/models/SMSMasking';
import { requireAuth } from '@/lib/auth';
import { guard } from '@/lib/policy';

function normalizeCommunicationItem(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  const clientObj = obj.client && typeof obj.client === 'object' ? obj.client : null;
  const recipient = clientObj?.mobileNo || clientObj?.phone || clientObj?.name || '';

  return {
    _id: obj._id,
    sourceModel: 'Communication',
    type: obj.type || 'SMS',
    recipient: obj.recipient || recipient,
    recipientPhone: obj.recipient || recipient,
    content: obj.content || '',
    message: obj.content || '',
    status: obj.status || 'Sent',
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt
  };
}

function normalizeSMSLogItem(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  const clientObj = obj.client && typeof obj.client === 'object' ? obj.client : null;
  const projectObj = obj.project && typeof obj.project === 'object' ? obj.project : null;
  const sentByObj = obj.sentBy && typeof obj.sentBy === 'object' ? obj.sentBy : null;

  const recipientPhone = clientObj?.mobileNo || clientObj?.phone || clientObj?.name || 'Client Record';

  return {
    _id: obj._id,
    sourceModel: 'SMSLog',
    type: obj.contentType || 'SMS',
    contentType: obj.contentType || 'Transactional',
    recipient: recipientPhone,
    recipientPhone,
    content: obj.messageBody || '',
    message: obj.messageBody || '',
    client: clientObj || obj.client || null,
    project: projectObj || obj.project || null,
    sentBy: sentByObj || obj.sentBy || null,
    status: 'Sent',
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt
  };
}

async function handle_GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();

    const [commRecords, smsLogRecords, maskings] = await Promise.all([
      Communication.find().sort({ createdAt: -1 }).limit(100),
      SMSLog.find()
        .populate('client', 'name mobileNo phone email')
        .populate('project', 'name projectName')
        .populate('sentBy', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .limit(100),
      SMSMasking.find({ status: 'Active' })
    ]);

    const logs = [
      ...commRecords.map(normalizeCommunicationItem),
      ...smsLogRecords.map(normalizeSMSLogItem)
    ].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return NextResponse.json({ success: true, data: { logs, maskings } }, { status: 200 });
  } catch (error) {
    console.error('GET Communications Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch communications.' }, { status: 500 });
  }
}

async function handle_POST(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const body = await req.json();

    const recipient = (body.recipient ?? body.recipientPhone ?? body.mobileNo ?? body.phone ?? '').trim();
    const content = (body.content ?? body.message ?? body.messageBody ?? body.smsText ?? '').trim();
    const type = body.type || 'SMS';

    if (!recipient || !content) {
      return NextResponse.json(
        { success: false, message: 'Recipient and message content are required.' },
        { status: 400 }
      );
    }

    const commDoc = await Communication.create({
      type,
      recipient,
      content,
      status: body.status || 'Sent'
    });

    let resolvedClientId = null;
    if (body.client && mongoose.Types.ObjectId.isValid(body.client)) {
      resolvedClientId = body.client;
    } else {
      const matchedClient = await Client.findOne({
        $or: [{ mobileNo: recipient }, { phone: recipient }, { email: recipient.toLowerCase() }]
      });
      if (matchedClient) {
        resolvedClientId = matchedClient._id;
      }
    }

    if (resolvedClientId || (body.project && mongoose.Types.ObjectId.isValid(body.project))) {
      await SMSLog.create({
        contentType: body.contentType || type,
        client: resolvedClientId,
        project: body.project && mongoose.Types.ObjectId.isValid(body.project) ? body.project : null,
        messageBody: content,
        sentBy: mongoose.Types.ObjectId.isValid(auth.user.id) ? auth.user.id : null
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Communication recorded successfully.',
        data: normalizeCommunicationItem(commDoc)
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST Communication Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('communications', 'GET', handle_GET);
export const POST = guard('communications', 'POST', handle_POST);
