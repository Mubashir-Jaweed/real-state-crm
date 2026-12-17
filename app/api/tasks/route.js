import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Task from '@/models/Task';
import Client from '@/models/Client';
import { requireAuth } from '@/lib/auth';
import { guard } from '@/lib/policy';
import { escapeRegex, parsePagination, paginationBody, parseSort } from '@/lib/api-utils';

const VALID_PRIORITIES = ['High', 'Moderate', 'Low'];
const VALID_STATUSES = ['In Progress', 'Completed'];

function normalizePriority(val) {
  if (!val) return 'Moderate';
  if (val === 'Medium') return 'Moderate';
  return VALID_PRIORITIES.includes(val) ? val : null;
}

function normalizeStatus(val) {
  if (!val) return 'In Progress';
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

async function handle_GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const search = searchParams.get('search')?.trim();

    const andConditions = [];

    if (status && status !== 'All') {
      const canonicalStatus = normalizeStatus(status);
      if (!canonicalStatus) {
        return NextResponse.json({ success: false, message: 'Invalid task status filter.' }, { status: 400 });
      }
      if (canonicalStatus === 'In Progress') {
        andConditions.push({
          $or: [{ taskStatus: 'In Progress' }, { taskStatus: 'Pending' }, { status: 'In Progress' }, { status: 'Pending' }]
        });
      } else {
        andConditions.push({ $or: [{ taskStatus: canonicalStatus }, { status: canonicalStatus }] });
      }
    }

    if (priority && priority !== 'All') {
      const canonicalPriority = normalizePriority(priority);
      if (!canonicalPriority) {
        return NextResponse.json({ success: false, message: 'Invalid task priority filter.' }, { status: 400 });
      }
      if (canonicalPriority === 'Moderate') {
        andConditions.push({
          $or: [{ taskPriority: 'Moderate' }, { taskPriority: 'Medium' }, { priority: 'Moderate' }, { priority: 'Medium' }]
        });
      } else {
        andConditions.push({ $or: [{ taskPriority: canonicalPriority }, { priority: canonicalPriority }] });
      }
    }

    if (search) {
      andConditions.push({
        $or: [
          { taskDescription: { $regex: escapeRegex(search), $options: 'i' } },
          { title: { $regex: escapeRegex(search), $options: 'i' } }
        ]
      });
    }

    const query = andConditions.length > 0 ? { $and: andConditions } : {};

    const pg = parsePagination(searchParams);
    const sort = parseSort(searchParams, ['dateTime', 'createdAt', 'taskStatus', 'taskPriority'], {
      dateTime: 1,
      createdAt: -1
    });

    const [tasks, total] = await Promise.all([
      Task.find(query)
        .populate('assignedTo', 'firstName lastName email')
        .populate('client', 'name mobileNo phone')
        .populate('lead', 'status source')
        .sort(sort)
        .skip(pg.skip)
        .limit(pg.limit),
      pg.paginated ? Task.countDocuments(query) : null
    ]);

    const normalized = tasks.map(normalizeTaskOutput);
    return NextResponse.json(
      { success: true, count: normalized.length, data: normalized, ...paginationBody(pg, total) },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET Tasks Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch tasks.' }, { status: 500 });
  }
}

async function handle_POST(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const body = await req.json();

    const taskDescription = (body.taskDescription ?? body.title ?? '').trim();
    if (!taskDescription) {
      return NextResponse.json({ success: false, message: 'Task description is required.' }, { status: 400 });
    }

    const clientId = body.client;
    if (!clientId || !mongoose.Types.ObjectId.isValid(clientId)) {
      return NextResponse.json({ success: false, message: 'A valid client reference is required.' }, { status: 400 });
    }

    const clientExists = await Client.exists({ _id: clientId });
    if (!clientExists) {
      return NextResponse.json({ success: false, message: 'Referenced client does not exist.' }, { status: 404 });
    }

    const assignedToId = body.assignedTo ?? body.assignTo ?? null;
    if (assignedToId && !mongoose.Types.ObjectId.isValid(assignedToId)) {
      return NextResponse.json({ success: false, message: 'Invalid assigned user ID.' }, { status: 400 });
    }

    const leadId = body.lead || null;
    if (leadId && !mongoose.Types.ObjectId.isValid(leadId)) {
      return NextResponse.json({ success: false, message: 'Invalid lead ID.' }, { status: 400 });
    }

    const taskPriority = normalizePriority(body.taskPriority ?? body.priority);
    if (!taskPriority) {
      return NextResponse.json(
        { success: false, message: 'Invalid priority. Allowed values: High, Moderate, Low.' },
        { status: 400 }
      );
    }

    const taskStatus = normalizeStatus(body.taskStatus ?? body.status);
    if (!taskStatus) {
      return NextResponse.json(
        { success: false, message: 'Invalid status. Allowed values: In Progress, Completed.' },
        { status: 400 }
      );
    }

    const newTask = await Task.create({
      taskDescription,
      dateTime: body.dateTime ?? body.dueDate ?? new Date(),
      taskPriority,
      taskStatus,
      assignedTo: assignedToId || null,
      client: clientId,
      lead: leadId || null
    });

    const populated = await Task.findById(newTask._id)
      .populate('assignedTo', 'firstName lastName email')
      .populate('client', 'name mobileNo phone')
      .populate('lead', 'status source');

    return NextResponse.json(
      { success: true, message: 'Task created successfully.', data: normalizeTaskOutput(populated) },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST Task Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('tasks', 'GET', handle_GET);
export const POST = guard('tasks', 'POST', handle_POST);
