import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Recording from '@/models/Recording';
import { guard } from '@/lib/policy';
import { escapeRegex } from '@/lib/api-utils';

// GET: Fetch call recordings with filters and search
async function handle_GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');
    const search = searchParams.get('search');

    let query = {};

    if (type && type !== 'All') {
      query.type = type;
    }

    if (search) {
      query.$or = [
        { phoneExt: { $regex: escapeRegex(search), $options: 'i' } },
        { duration: { $regex: escapeRegex(search), $options: 'i' } }
      ];
    }

    const recordings = await Recording.find(query)
      .populate('project', 'projectName')
      .populate('lead', 'name phone')
      .populate('client', 'name phone')
      .populate('assignedTo', 'firstName lastName email')
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, count: recordings.length, data: recordings }, { status: 200 });
  } catch (error) {
    console.error("GET Recordings Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Add new call recording record
async function handle_POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { project, lead, client, assignedTo, phoneExt, duration, type, audioFile } = body;

    const newRecording = await Recording.create({
      project: project || null,
      lead: lead || null,
      client: client || null,
      assignedTo: assignedTo || null,
      phoneExt: phoneExt || '',
      duration: duration || '00:00',
      type: type || 'INCOMING',
      audioFile: audioFile || ''
    });

    const populatedRecording = await Recording.findById(newRecording._id)
      .populate('project', 'projectName')
      .populate('lead', 'name')
      .populate('client', 'name')
      .populate('assignedTo', 'firstName lastName');

    return NextResponse.json(
      { success: true, message: 'Recording log created successfully.', data: populatedRecording },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Recording Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export const GET = guard('recordings', 'GET', handle_GET);
export const POST = guard('recordings', 'POST', handle_POST);
