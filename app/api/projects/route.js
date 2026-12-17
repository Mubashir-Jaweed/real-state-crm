// app/api/projects/route.js
import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Project from '@/models/Project';
import { requireAuth } from '@/lib/auth';
import { guard } from '@/lib/policy';
import { escapeRegex } from '@/lib/api-utils';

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

async function handle_GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search')?.trim();

    const query = {};
    if (status && status !== 'All') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { name: { $regex: escapeRegex(search), $options: 'i' } },
        { projectName: { $regex: escapeRegex(search), $options: 'i' } },
        { address: { $regex: escapeRegex(search), $options: 'i' } },
        { location: { $regex: escapeRegex(search), $options: 'i' } },
        { projectType: { $regex: escapeRegex(search), $options: 'i' } }
      ];
    }

    const projects = await Project.find(query).sort({ createdAt: -1 });
    const normalized = projects.map(normalizeProjectOutput);

    return NextResponse.json({ success: true, count: normalized.length, data: normalized }, { status: 200 });
  } catch (error) {
    console.error('GET Projects Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch projects.' }, { status: 500 });
  }
}

async function handle_POST(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const body = await req.json();

    const name = (body.name ?? body.projectName ?? '').trim();
    const address = (body.address ?? body.location ?? '').trim();

    if (!name) {
      return NextResponse.json({ success: false, message: 'Project name is required.' }, { status: 400 });
    }

    const newProject = await Project.create({
      name,
      projectType: body.projectType || 'Residential',
      address,
      totalUnits: Number(body.totalUnits) || 0,
      status: body.status || 'Ongoing',
      description: body.description || ''
    });

    return NextResponse.json(
      { success: true, message: 'Project created successfully.', data: normalizeProjectOutput(newProject) },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST Project Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('projects', 'GET', handle_GET);
export const POST = guard('projects', 'POST', handle_POST);
