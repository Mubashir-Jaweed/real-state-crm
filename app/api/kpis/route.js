import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import KPI from '@/models/KPI';
import { guard } from '@/lib/policy';
import { isValidObjectId } from '@/lib/api-utils';

async function handle_GET() {
  try {
    await connectDB();
    const kpis = await KPI.find().populate('user', 'firstName lastName email').sort({ createdAt: -1 });
    return NextResponse.json({ success: true, count: kpis.length, data: kpis }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

async function handle_POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    if (!body.team || !body.month || !isValidObjectId(body.user)) {
      return NextResponse.json({ success: false, message: 'Team, month and a valid user are required.' }, { status: 400 });
    }
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
    const newKPI = await KPI.create({
      team: String(body.team),
      user: body.user,
      month: String(body.month),
      ...(body.year !== undefined ? { year: num(body.year) } : {}),
      primaryUnitTarget: num(body.primaryUnitTarget),
      salesTarget: num(body.salesTarget),
      callsTarget: num(body.callsTarget),
      meetingsTarget: num(body.meetingsTarget),
      emailsTarget: num(body.emailsTarget),
      leadsTarget: num(body.leadsTarget)
    });
    return NextResponse.json({ success: true, message: 'KPI target created.', data: newKPI }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export const GET = guard('kpis', 'GET', handle_GET);
export const POST = guard('kpis', 'POST', handle_POST);
