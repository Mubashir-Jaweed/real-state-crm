import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Team from '@/models/Team';
import { guard } from '@/lib/policy';

// GET: Fetch all sales teams with populated members
async function handle_GET() {
  try {
    await connectDB();
    const teams = await Team.find()
      .populate('members', 'firstName lastName email phone')
      .populate('subOrdinateTo', 'firstName lastName email')
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, count: teams.length, data: teams }, { status: 200 });
  } catch (error) {
    console.error("GET Teams Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Create a new team
async function handle_POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { teamName, teamType, members, subOrdinateTo } = body;

    if (!teamName) {
      return NextResponse.json(
        { success: false, message: 'Team Name is required.' },
        { status: 400 }
      );
    }

    const newTeam = await Team.create({
      teamName,
      teamType: teamType || 'Sales',
      members: members || [],
      subOrdinateTo: subOrdinateTo || null
    });

    const populatedTeam = await Team.findById(newTeam._id)
      .populate('members', 'firstName lastName')
      .populate('subOrdinateTo', 'firstName lastName');

    return NextResponse.json(
      { success: true, message: 'Team created successfully.', data: populatedTeam },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Team Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export const GET = guard('teams', 'GET', handle_GET);
export const POST = guard('teams', 'POST', handle_POST);
