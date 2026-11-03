import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Task from '@/models/Task';

// GET: Single Task Details
export async function GET(req, { params }) {
  try {
    await connectDB();
    const task = await Task.findById(params.id)
      .populate('assignedTo', 'firstName lastName email')
      .populate('lead', 'name phone')
      .populate('client', 'name phone');

    if (!task) {
      return NextResponse.json({ success: false, message: 'Task not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: task }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT: Update Task Status or Details
export async function PUT(req, { params }) {
  try {
    await connectDB();
    const body = await req.json();

    const updatedTask = await Task.findByIdAndUpdate(params.id, body, {
      new: true,
      runValidators: true
    })
      .populate('assignedTo', 'firstName lastName')
      .populate('lead', 'name')
      .populate('client', 'name');

    if (!updatedTask) {
      return NextResponse.json({ success: false, message: 'Task update failed.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'Task updated successfully.', data: updatedTask },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE: Delete Task
export async function DELETE(req, { params }) {
  try {
    await connectDB();
    const deletedTask = await Task.findByIdAndDelete(params.id);

    if (!deletedTask) {
      return NextResponse.json({ success: false, message: 'Task not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Task deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}