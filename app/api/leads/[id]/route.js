import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Lead from '@/models/Lead';
import Client from '@/models/Client';
import Area from '@/models/Area';
import { requireAuth, requireRole } from '@/lib/auth';
import { guard } from '@/lib/policy';

const VALID_LEAD_STATUSES = ['Open', 'In Progress', 'Close Won', 'Close Loss'];
const VALID_LEAD_PRIORITIES = ['High', 'Medium', 'Low'];

function normalizeLeadStatus(status) {
  const legacyMap = {
    New: 'Open',
    Contacted: 'In Progress',
    'In Discussion': 'In Progress',
    'Site Visit Done': 'In Progress',
    'Closed / Won': 'Close Won',
    Converted: 'Close Won',
    Won: 'Close Won',
    Lost: 'Close Loss'
  };
  const mapped = legacyMap[status] || status;
  return VALID_LEAD_STATUSES.includes(mapped) ? mapped : null;
}

async function resolveAreaObjectId(areaInput) {
  if (!areaInput) return null;
  if (typeof areaInput === 'object' && areaInput._id && mongoose.Types.ObjectId.isValid(areaInput._id)) {
    return new mongoose.Types.ObjectId(areaInput._id);
  }
  const strVal = String(areaInput).trim();
  if (!strVal) return null;

  if (mongoose.Types.ObjectId.isValid(strVal)) {
    const found = await Area.findById(strVal);
    return found ? found._id : null;
  }

  const escaped = strVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let areaDoc = await Area.findOne({ name: { $regex: `^${escaped}$`, $options: 'i' } });
  if (!areaDoc) {
    areaDoc = await Area.create({ name: strVal, status: 'Active' });
  }
  return areaDoc._id;
}

async function normalizeSingleLead(obj) {
  if (!obj) return null;
  const rawArea = obj.areaOfInterest;
  let resolvedAreaObj = null;

  if (rawArea && typeof rawArea === 'object' && rawArea.name) {
    resolvedAreaObj = rawArea;
  } else if (rawArea && mongoose.Types.ObjectId.isValid(String(rawArea))) {
    resolvedAreaObj = await Area.findById(rawArea).select('name areaName city').lean();
    if (resolvedAreaObj) resolvedAreaObj = { ...resolvedAreaObj, name: resolvedAreaObj.name ?? resolvedAreaObj.areaName ?? '' };
  }

  const clientObj = obj.client && typeof obj.client === 'object' ? obj.client : null;
  const projectObj = obj.project && typeof obj.project === 'object' ? obj.project : obj.interestedProject || null;
  const assignObj = obj.assignTo && typeof obj.assignTo === 'object' ? obj.assignTo : obj.assignedTo || null;

  const name = clientObj?.name || obj.name || 'Unnamed Lead';
  const phone = clientObj?.mobileNo || clientObj?.phone || obj.phone || '';
  const email = clientObj?.email || obj.email || '';
  const areaName =
    resolvedAreaObj?.name ||
    (typeof rawArea === 'string' && !mongoose.Types.ObjectId.isValid(rawArea) ? rawArea : '') ||
    clientObj?.city ||
    obj.city ||
    '';

  return {
    ...obj,
    status: normalizeLeadStatus(obj.status) || obj.status || 'Open',
    name,
    phone,
    email,
    areaOfInterest: resolvedAreaObj || null,
    areaName,
    city: areaName,
    project: projectObj,
    interestedProject: projectObj,
    assignTo: assignObj,
    assignedTo: assignObj
  };
}

async function handle_GET(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid lead ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const lead = await Lead.findById(params.id)
      .populate('client', 'name mobileNo phone email city cmc cnic')
      .populate('project', 'name projectName address location')
      .populate('assignTo', 'firstName lastName email')
      .populate('createdBy', 'firstName lastName email')
      .lean();

    if (!lead) {
      return NextResponse.json({ success: false, message: 'Lead record not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: await normalizeSingleLead(lead) }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_PUT(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid lead ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const existingLead = await Lead.findById(params.id);
    if (!existingLead) {
      return NextResponse.json({ success: false, message: 'Lead record not found.' }, { status: 404 });
    }

    const body = await req.json();
    const updates = {};

    if (body.source !== undefined) updates.source = body.source;
    if (body.priority !== undefined) {
      if (!VALID_LEAD_PRIORITIES.includes(body.priority)) {
        return NextResponse.json({ success: false, message: 'Invalid priority.' }, { status: 400 });
      }
      updates.priority = body.priority;
    }
    if (body.status !== undefined) {
      const canonicalStatus = normalizeLeadStatus(body.status);
      if (!canonicalStatus) {
        return NextResponse.json(
          { success: false, message: 'Invalid status. Allowed: Open, In Progress, Close Won, Close Loss.' },
          { status: 400 }
        );
      }
      updates.status = canonicalStatus;
    }
    if (body.remarks !== undefined) updates.remarks = body.remarks;
    if (body.areaOfInterest !== undefined || body.areaName !== undefined || body.city !== undefined) {
      const rawArea = body.areaOfInterest ?? body.areaName ?? body.city;
      updates.areaOfInterest = await resolveAreaObjectId(rawArea);
    }
    if (body.budgetMin !== undefined) updates.budgetMin = Number(body.budgetMin) || 0;
    if (body.budgetMax !== undefined) updates.budgetMax = Number(body.budgetMax) || 0;

    if (body.project !== undefined || body.interestedProject !== undefined) {
      const pId = body.project ?? body.interestedProject;
      if (pId && !mongoose.Types.ObjectId.isValid(pId)) {
        return NextResponse.json({ success: false, message: 'Invalid project ID.' }, { status: 400 });
      }
      updates.project = pId || null;
    }

    if (body.assignTo !== undefined || body.assignedTo !== undefined) {
      const aId = body.assignTo ?? body.assignedTo;
      if (aId && !mongoose.Types.ObjectId.isValid(aId)) {
        return NextResponse.json({ success: false, message: 'Invalid assigned user ID.' }, { status: 400 });
      }
      updates.assignTo = aId || null;
    }

    if (existingLead.client && (body.name !== undefined || body.phone !== undefined || body.email !== undefined)) {
      const clientUpdates = {};
      if (body.name?.trim()) clientUpdates.name = body.name.trim();
      if (body.phone?.trim()) clientUpdates.mobileNo = body.phone.trim();
      if (body.email !== undefined) clientUpdates.email = body.email.trim();
      if (Object.keys(clientUpdates).length > 0) {
        await Client.findByIdAndUpdate(existingLead.client, clientUpdates);
      }
    }

    const updatedLead = await Lead.findByIdAndUpdate(params.id, updates, {
      new: true,
      runValidators: true
    })
      .populate('client', 'name mobileNo phone email city')
      .populate('project', 'name projectName address location')
      .populate('assignTo', 'firstName lastName email')
      .lean();

    return NextResponse.json(
      { success: true, message: 'Lead updated successfully.', data: await normalizeSingleLead(updatedLead) },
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
    return NextResponse.json({ success: false, message: 'Invalid lead ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const deletedLead = await Lead.findByIdAndDelete(params.id);

    if (!deletedLead) {
      return NextResponse.json({ success: false, message: 'Lead record not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Lead deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('leads/[id]', 'GET', handle_GET);
export const PUT = guard('leads/[id]', 'PUT', handle_PUT);
export const DELETE = guard('leads/[id]', 'DELETE', handle_DELETE);
