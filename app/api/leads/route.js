import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Lead from '@/models/Lead';
import Client from '@/models/Client';
import Project from '@/models/Project';
import Area from '@/models/Area';
import { requireAuth } from '@/lib/auth';

const VALID_LEAD_STATUSES = ['Open', 'In Progress', 'Close Won', 'Close Loss'];
const VALID_LEAD_PRIORITIES = ['High', 'Medium', 'Low'];

function normalizeLeadStatus(status) {
  if (!status) return 'Open';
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

async function attachPopulatedAreas(rawDocs) {
  const validAreaIds = [];
  for (const doc of rawDocs) {
    const val = doc.areaOfInterest;
    if (val && mongoose.Types.ObjectId.isValid(String(val))) {
      validAreaIds.push(String(val));
    }
  }

  const uniqueIds = [...new Set(validAreaIds)];
  const areaDocs = uniqueIds.length
    ? await Area.find({ _id: { $in: uniqueIds } }).select('name city').lean()
    : [];
  const areaMap = new Map(areaDocs.map((a) => [a._id.toString(), a]));

  return rawDocs.map((obj) => {
    const rawArea = obj.areaOfInterest;
    let resolvedAreaObj = null;
    if (rawArea && typeof rawArea === 'object' && rawArea.name) {
      resolvedAreaObj = rawArea;
    } else if (rawArea && areaMap.has(String(rawArea))) {
      resolvedAreaObj = areaMap.get(String(rawArea));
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
    const status = normalizeLeadStatus(obj.status) || obj.status || 'Open';
    const budgetMin = obj.budgetMin ?? obj.budget ?? 0;
    const budgetMax = obj.budgetMax ?? obj.budget ?? 0;

    const normalizedProject = projectObj
      ? {
          ...projectObj,
          name: projectObj.name ?? projectObj.projectName ?? '',
          projectName: projectObj.projectName ?? projectObj.name ?? ''
        }
      : null;

    return {
      ...obj,
      status,
      name,
      phone,
      email,
      areaOfInterest: resolvedAreaObj || null,
      areaName,
      city: areaName,
      budget: budgetMax || budgetMin || 0,
      budgetMin,
      budgetMax,
      project: normalizedProject,
      interestedProject: normalizedProject,
      assignTo: assignObj,
      assignedTo: assignObj
    };
  });
}

export async function GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get('status');
    const source = searchParams.get('source');
    const search = searchParams.get('search')?.trim().toLowerCase();

    const query = {};
    if (statusParam && statusParam !== 'All') {
      const canonicalStatus = normalizeLeadStatus(statusParam);
      if (!canonicalStatus) {
        return NextResponse.json({ success: false, message: 'Invalid lead status filter.' }, { status: 400 });
      }
      if (canonicalStatus === 'Open') {
        query.status = { $in: ['Open', 'New'] };
      } else if (canonicalStatus === 'In Progress') {
        query.status = { $in: ['In Progress', 'Contacted', 'In Discussion', 'Site Visit Done'] };
      } else if (canonicalStatus === 'Close Won') {
        query.status = { $in: ['Close Won', 'Closed / Won', 'Converted', 'Won'] };
      } else if (canonicalStatus === 'Close Loss') {
        query.status = { $in: ['Close Loss', 'Lost'] };
      }
    }

    if (source && source !== 'All') {
      query.source = source;
    }

    const leads = await Lead.find(query)
      .populate('client', 'name mobileNo phone email city cmc cnic')
      .populate('project', 'name projectName address location')
      .populate('assignTo', 'firstName lastName email')
      .populate('createdBy', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .lean();

    let normalized = await attachPopulatedAreas(leads);

    if (search) {
      normalized = normalized.filter(
        (l) =>
          l.name?.toLowerCase().includes(search) ||
          l.phone?.toLowerCase().includes(search) ||
          l.email?.toLowerCase().includes(search) ||
          l.areaName?.toLowerCase().includes(search)
      );
    }

    return NextResponse.json({ success: true, count: normalized.length, data: normalized }, { status: 200 });
  } catch (error) {
    console.error('GET Leads Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch leads.' }, { status: 500 });
  }
}

export async function POST(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const body = await req.json();

    const providedClientId = body.client;
    const name = body.name?.trim();
    const phone = (body.phone ?? body.mobileNo ?? '').trim();
    const email = body.email?.trim() || '';
    const areaInput = body.areaOfInterest ?? body.areaName ?? body.city ?? '';
    const projectId = body.project ?? body.interestedProject ?? null;
    const assignToId = body.assignTo ?? body.assignedTo ?? null;

    if (projectId && !mongoose.Types.ObjectId.isValid(projectId)) {
      return NextResponse.json({ success: false, message: 'Invalid project ID.' }, { status: 400 });
    }
    if (assignToId && !mongoose.Types.ObjectId.isValid(assignToId)) {
      return NextResponse.json({ success: false, message: 'Invalid assigned user ID.' }, { status: 400 });
    }

    const status = normalizeLeadStatus(body.status);
    if (!status) {
      return NextResponse.json(
        { success: false, message: 'Invalid lead status. Allowed: Open, In Progress, Close Won, Close Loss.' },
        { status: 400 }
      );
    }

    const priority = body.priority || 'Medium';
    if (!VALID_LEAD_PRIORITIES.includes(priority)) {
      return NextResponse.json(
        { success: false, message: 'Invalid lead priority. Allowed: High, Medium, Low.' },
        { status: 400 }
      );
    }

    const areaObjectId = await resolveAreaObjectId(areaInput);
    const resolvedAreaDoc = areaObjectId ? await Area.findById(areaObjectId).lean() : null;

    let clientDoc = null;
    if (providedClientId) {
      if (!mongoose.Types.ObjectId.isValid(providedClientId)) {
        return NextResponse.json({ success: false, message: 'Invalid client ID.' }, { status: 400 });
      }
      clientDoc = await Client.findById(providedClientId);
      if (!clientDoc) {
        return NextResponse.json({ success: false, message: 'Selected client not found.' }, { status: 404 });
      }
    } else {
      if (!name || !phone) {
        return NextResponse.json(
          { success: false, message: 'Client reference or Lead Name and Phone number are required.' },
          { status: 400 }
        );
      }

      clientDoc = await Client.findOne({
        $or: [{ mobileNo: phone }, { phone }]
      });

      if (!clientDoc) {
        clientDoc = await Client.create({
          name,
          mobileNo: phone,
          email,
          city: resolvedAreaDoc?.name || '',
          assignTo: assignToId || null,
          status: 'Active'
        });
      }
    }

    const budgetMin =
      body.budgetMin !== undefined && body.budgetMin !== ''
        ? Number(body.budgetMin)
        : body.budget !== undefined && body.budget !== ''
          ? Number(body.budget)
          : 0;
    const budgetMax =
      body.budgetMax !== undefined && body.budgetMax !== ''
        ? Number(body.budgetMax)
        : body.budget !== undefined && body.budget !== ''
          ? Number(body.budget)
          : 0;

    const newLead = await Lead.create({
      client: clientDoc._id,
      project: projectId || null,
      source: body.source || 'Direct Call',
      priority,
      budgetMin: Number.isFinite(budgetMin) ? budgetMin : 0,
      budgetMax: Number.isFinite(budgetMax) ? budgetMax : 0,
      areaOfInterest: areaObjectId,
      remarks: body.remarks || '',
      status,
      assignTo: assignToId || null,
      createdBy: mongoose.Types.ObjectId.isValid(auth.user.id) ? auth.user.id : null
    });

    const populatedLead = await Lead.findById(newLead._id)
      .populate('client', 'name mobileNo phone email city')
      .populate('project', 'name projectName address location')
      .populate('assignTo', 'firstName lastName email')
      .populate('createdBy', 'firstName lastName email')
      .lean();

    const [normalized] = await attachPopulatedAreas([populatedLead]);

    return NextResponse.json(
      { success: true, message: 'Lead recorded successfully.', data: normalized },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST Lead Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}