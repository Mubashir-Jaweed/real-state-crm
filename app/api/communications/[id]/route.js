import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Communication from '@/models/Communication';
import SMSLog from '@/models/SMSLog';
import { requireAuth, requireRole } from '@/lib/auth';
import { guard } from '@/lib/policy';

function normalizeCommunicationItem(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    _id: obj._id,
    sourceModel: 'Communication',
    type: obj.type || 'SMS',
    recipient: obj.recipient || '',
    recipientPhone: obj.recipient || '',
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

async function findRecordById(id, sourceHint) {
  if (sourceHint === 'SMSLog') {
    const sms = await SMSLog.findById(id)
      .populate('client', 'name mobileNo phone email')
      .populate('project', 'name projectName')
      .populate('sentBy', 'firstName lastName email');
    return sms ? { model: 'SMSLog', doc: sms } : null;
  }

  if (sourceHint === 'Communication') {
    const comm = await Communication.findById(id);
    return comm ? { model: 'Communication', doc: comm } : null;
  }

  const comm = await Communication.findById(id);
  if (comm) return { model: 'Communication', doc: comm };

  const sms = await SMSLog.findById(id)
    .populate('client', 'name mobileNo phone email')
    .populate('project', 'name projectName')
    .populate('sentBy', 'firstName lastName email');
  if (sms) return { model: 'SMSLog', doc: sms };

  return null;
}

async function handle_GET(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid communication ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const sourceHint = searchParams.get('sourceModel');

    const found = await findRecordById(params.id, sourceHint);
    if (!found) {
      return NextResponse.json({ success: false, message: 'Communication record not found.' }, { status: 404 });
    }

    const normalized =
      found.model === 'Communication'
        ? normalizeCommunicationItem(found.doc)
        : normalizeSMSLogItem(found.doc);

    return NextResponse.json({ success: true, data: normalized }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_PUT(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid communication ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const body = await req.json();
    const sourceHint = body.sourceModel;
    const found = await findRecordById(params.id, sourceHint);

    if (!found) {
      return NextResponse.json({ success: false, message: 'Communication record not found.' }, { status: 404 });
    }

    if (found.model === 'Communication') {
      const updates = {};
      if (body.type !== undefined) updates.type = body.type;
      if (body.recipient !== undefined || body.recipientPhone !== undefined) {
        updates.recipient = (body.recipient ?? body.recipientPhone).trim();
      }
      if (body.content !== undefined || body.message !== undefined) {
        updates.content = (body.content ?? body.message).trim();
      }
      if (body.status !== undefined) updates.status = body.status;

      const updated = await Communication.findByIdAndUpdate(params.id, updates, {
        new: true,
        runValidators: true
      });
      return NextResponse.json(
        { success: true, message: 'Communication updated.', data: normalizeCommunicationItem(updated) },
        { status: 200 }
      );
    }

    const smsUpdates = {};
    if (body.contentType !== undefined) smsUpdates.contentType = body.contentType;
    if (body.messageBody !== undefined || body.content !== undefined || body.message !== undefined) {
      const msg = (body.messageBody ?? body.content ?? body.message).trim();
      if (!msg) {
        return NextResponse.json({ success: false, message: 'Message body cannot be empty.' }, { status: 400 });
      }
      smsUpdates.messageBody = msg;
    }

    const updatedSms = await SMSLog.findByIdAndUpdate(params.id, smsUpdates, {
      new: true,
      runValidators: true
    })
      .populate('client', 'name mobileNo phone email')
      .populate('project', 'name projectName')
      .populate('sentBy', 'firstName lastName email');

    return NextResponse.json(
      { success: true, message: 'SMS log updated.', data: normalizeSMSLogItem(updatedSms) },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_DELETE(req, { params }) {
  const authz = await requireRole(req, ['Admin', 'Super Admin', 'Manager']);
  if (!authz.authorized) return authz.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid communication ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    let sourceHint = searchParams.get('sourceModel');
    if (!sourceHint) {
      const body = await req.json().catch(() => null);
      sourceHint = body?.sourceModel || null;
    }

    const found = await findRecordById(params.id, sourceHint);

    if (!found) {
      return NextResponse.json({ success: false, message: 'Communication record not found.' }, { status: 404 });
    }

    if (found.model === 'Communication') {
      await Communication.findByIdAndDelete(params.id);
    } else {
      await SMSLog.findByIdAndDelete(params.id);
    }

    return NextResponse.json({ success: true, message: 'Communication record deleted.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('communications/[id]', 'GET', handle_GET);
export const PUT = guard('communications/[id]', 'PUT', handle_PUT);
export const DELETE = guard('communications/[id]', 'DELETE', handle_DELETE);
