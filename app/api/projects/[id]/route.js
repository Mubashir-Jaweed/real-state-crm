import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Project from '@/models/Project';

// GET: Single Project Details
export async function GET(req, { params }) {
  try {
    await connectDB();
    const project = await Project.findById(params.id);

    if (!project) {
      return NextResponse.json({ success: false, message: 'Project not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: project }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT: Update Project
export async function PUT(req, { params }) {
  try {
    await connectDB();
    const body = await req.json();

    const updatedProject = await Project.findByIdAndUpdate(params.id, body, {
      new: true,
      runValidators: true
    });

    if (!updatedProject) {
      return NextResponse.json({ success: false, message: 'Project update failed.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'Project updated successfully.', data: updatedProject },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE: Delete Project
export async function DELETE(req, { params }) {
  try {
    await connectDB();
    const deletedProject = await Project.findByIdAndDelete(params.id);

    if (!deletedProject) {
      return NextResponse.json({ success: false, message: 'Project not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Project deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}