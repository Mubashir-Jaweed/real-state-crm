import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Task from '@/models/Task';
import Client from '@/models/Client';
import { requireAuth } from '@/lib/auth';
import { guard } from '@/lib/policy';

const VALID_PRIORITIES = ['High', 'Moderate', 'Low'];
const VALID_STATUSES = ['In Progress', 'Completed'];

function normalizePriority(val) {
  if (val === 'Medium') return 'Moderate';
  return VALID_PRIORITIES.includes(val) ? val : null;
}

function normalizeStatus(val) {
  if (val === 'Pending') return 'In Progress';
  return VALID_STATUSES.includes(val) ? val : null;
}

function normalizeTaskOutput(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  const taskDescription = obj.taskDescription ?? obj.title ?? '';
  const dateTime = obj.dateTime ?? obj.dueDate ?? null;
  const taskPriority = obj.taskPriority ?? (obj.priority === 'Medium' ? 'Moderate' : obj.priority) ?? 'Moderate';
  const taskStatus = obj.taskStatus ?? (obj.status === 'Pending' ? 'In Progress' : obj.status) ?? 'In Progress';
  const assignedTo = obj.assignedTo ?? obj.assignTo ?? null;

  return {
    ...obj,
    taskDescription,
    title: taskDescription,
    dateTime,
    dueDate: dateTime,
    taskPriority,
    priority: taskPriority,
    taskStatus,
    status: taskStatus,
    assignedTo,
    assignTo: assignedTo
  };
}

async function handle_GET(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid task ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const task = await Task.findById(params.id)
      .populate('assignedTo', 'firstName lastName email')
      .populate('client', 'name mobileNo phone')
      .populate('lead', 'status source');

    if (!task) {
      return NextResponse.json({ success: false, message: 'Task not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: normalizeTaskOutput(task) }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

async function handle_PUT(req, { params }) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    return NextResponse.json({ success: false, message: 'Invalid task ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const body = await req.json();
    const updates = {};

    if (body.taskDescription !== undefined || body.title !== undefined) {
      const desc = (body.taskDescription ?? body.title).trim();
      if (!desc) {
        return NextResponse.json({ success: false, message: 'Task description cannot be empty.' }, { status: 400 });
      }
      updates.taskDescription = desc;
    }

    if (body.dateTime !== undefined || body.dueDate !== undefined) {
      updates.dateTime = body.dateTime ?? body.dueDate;
    }

    if (body.taskPriority !== undefined || body.priority !== undefined) {
      const prio = normalizePriority(body.taskPriority ?? body.priority);
      if (!prio) {
        return NextResponse.json(
          { success: false, message: 'Invalid priority. Allowed values: High, Moderate, Low.' },
          { status: 400 }
        );
      }
      updates.taskPriority = prio;
    }

    if (body.taskStatus !== undefined || body.status !== undefined) {
      const st = normalizeStatus(body.taskStatus ?? body.status);
      if (!st) {
        return NextResponse.json(
          { success: false, message: 'Invalid status. Allowed values: In Progress, Completed.' },
          { status: 400 }
        );
      }
      updates.taskStatus = st;
    }

    if (body.assignedTo !== undefined || body.assignTo !== undefined) {
      const userId = body.assignedTo ?? body.assignTo;
      if (userId && !mongoose.Types.ObjectId.isValid(userId)) {
        return NextResponse.json({ success: false, message: 'Invalid assigned user ID.' }, { status: 400 });
      }
      updates.assignedTo = userId || null;
    }

    if (body.client !== undefined) {
      if (!body.client || !mongoose.Types.ObjectId.isValid(body.client)) {
        return NextResponse.json({ success: false, message: 'Valid client ID is required.' }, { status: 400 });
      }
      const clientExists = await Client.exists({ _id: body.client });
      if (!clientExists) {
        return NextResponse.json({ success: false, message: 'Referenced client not found.' }, { status: 404 });
      }
      updates.client = body.client;
    }

    const updated = await Task.findByIdAndUpdate(params.id, updates, {
      new: true,
      runValidators: true
    })
      .populate('assignedTo', 'firstName lastName email')
      .populate('client', 'name mobileNo phone')
      .populate('lead', 'status source');

    if (!updated) {
      return NextResponse.json({ success: false, message: 'Task not found.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'Task updated successfully.', data: normalizeTaskOutput(updated) },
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
    return NextResponse.json({ success: false, message: 'Invalid task ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const deleted = await Task.findByIdAndDelete(params.id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Task not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: 'Task deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('tasks/[id]', 'GET', handle_GET);
export const PUT = guard('tasks/[id]', 'PUT', handle_PUT);
export const DELETE = guard('tasks/[id]', 'DELETE', handle_DELETE);
