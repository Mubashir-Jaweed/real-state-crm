import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Task from '@/models/Task';

// GET: Fetch tasks with status, priority, and search filters
export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const search = searchParams.get('search');

    let query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    if (priority && priority !== 'All') {
      query.priority = priority;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search,$options: 'i' } },
        { description: { $regex: search,$options: 'i' } }
      ];
    }

    const tasks = await Task.find(query)
      .populate('assignedTo', 'firstName lastName email')
      .populate('lead', 'name phone')
      .populate('client', 'name phone')
      .sort({ dueDate: 1 });

    return NextResponse.json({ success: true, count: tasks.length, data: tasks }, { status: 200 });
  } catch (error) {
    console.error("GET Tasks Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Create a new task or follow-up
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { title, description, dueDate, priority, status, assignedTo, lead, client } = body;

    if (!title) {
      return NextResponse.json(
        { success: false, message: 'Task Title is required.' },
        { status: 400 }
      );
    }

    const newTask = await Task.create({
      title,
      description: description || '',
      dueDate: dueDate || new Date(),
      priority: priority || 'Medium',
      status: status || 'Pending',
      assignedTo: assignedTo || null,
      lead: lead || null,
      client: client || null
    });

    const populatedTask = await Task.findById(newTask._id)
      .populate('assignedTo', 'firstName lastName')
      .populate('lead', 'name')
      .populate('client', 'name');

    return NextResponse.json(
      { success: true, message: 'Task created successfully.', data: populatedTask },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Task Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}