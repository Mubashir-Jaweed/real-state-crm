import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Project from '@/models/Project';

// GET: Fetch all projects with search & status filters
export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    let query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { projectName: { $regex: search,$options: 'i' } },
        { location: { $regex: search,$options: 'i' } },
        { projectType: { $regex: search,$options: 'i' } }
      ];
    }

    const projects = await Project.find(query).sort({ createdAt: -1 });

    return NextResponse.json({ success: true, count: projects.length, data: projects }, { status: 200 });
  } catch (error) {
    console.error("GET Projects Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Create a new project
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { projectName, projectType, location, totalUnits, status, description } = body;

    if (!projectName) {
      return NextResponse.json(
        { success: false, message: 'Project Name is required.' },
        { status: 400 }
      );
    }

    const newProject = await Project.create({
      projectName,
      projectType: projectType || 'Residential',
      location: location || '',
      totalUnits: Number(totalUnits) || 0,
      status: status || 'Ongoing',
      description: description || ''
    });

    return NextResponse.json(
      { success: true, message: 'Project created successfully.', data: newProject },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Project Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}