// app/api/projects/[id]/route.js
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Project from '@/models/Project';
import { requireAuth } from '@/lib/auth';
import { guard } from '@/lib/policy';

function normalizeProjectOutput(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  const name = obj.name ?? obj.projectName ?? '';
  const address = obj.address ?? obj.location ?? '';

  return {
    ...obj,
    name,
    projectName: name,
    address,
    location: address
  };
}

async function handle_GET(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid project ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const project = await Project.findById(params.id);
    if (!project) {
      return NextResponse.json({ success: false, message: 'Project not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: normalizeProjectOutput(project) }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_PUT(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid project ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const body = await req.json();
    const updates = {};

    if (body.name !== undefined || body.projectName !== undefined) {
      updates.name = (body.name ?? body.projectName).trim();
    }
    if (body.address !== undefined || body.location !== undefined) {
      updates.address = (body.address ?? body.location).trim();
    }
    if (body.projectType !== undefined) updates.projectType = body.projectType;
    if (body.totalUnits !== undefined) updates.totalUnits = Number(body.totalUnits) || 0;
    if (body.status !== undefined) updates.status = body.status;
    if (body.description !== undefined) updates.description = body.description;

    const updated = await Project.findByIdAndUpdate(params.id, updates, {
      new: true,
      runValidators: true
    });

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Project not found.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'Project updated successfully.', data: normalizeProjectOutput(updated) },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_DELETE(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid project ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const deleted = await Project.findByIdAndDelete(params.id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Project not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: 'Project deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('projects/[id]', 'GET', handle_GET);
export const PUT = guard('projects/[id]', 'PUT', handle_PUT);
export const DELETE = guard('projects/[id]', 'DELETE', handle_DELETE);
