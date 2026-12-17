import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import RebateConfig from '@/models/RebateConfig';
import { guard } from '@/lib/policy';

// GET: Fetch all rebate configurations
async function handle_GET() {
  try {
    await connectDB();
    const rebates = await RebateConfig.find()
      .populate('staff', 'firstName lastName email')
      .populate('project', 'projectName location')
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, count: rebates.length, data: rebates }, { status: 200 });
  } catch (error) {
    console.error("GET Rebates Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Create a new rebate configuration rule
async function handle_POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { staff, project, commissionPercentage, ratePerSize } = body;

    if (!staff || !project) {
      return NextResponse.json(
        { success: false, message: 'Staff member and Project are required.' },
        { status: 400 }
      );
    }

    const newRebate = await RebateConfig.create({
      staff,
      project,
      commissionPercentage: Number(commissionPercentage) || 0,
      ratePerSize: Number(ratePerSize) || 0
    });

    const populatedRebate = await RebateConfig.findById(newRebate._id)
      .populate('staff', 'firstName lastName')
      .populate('project', 'projectName');

    return NextResponse.json(
      { success: true, message: 'Rebate configuration saved successfully.', data: populatedRebate },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Rebate Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export const GET = guard('rebates', 'GET', handle_GET);
export const POST = guard('rebates', 'POST', handle_POST);
