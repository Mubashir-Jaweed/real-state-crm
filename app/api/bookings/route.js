import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Booking from '@/models/Booking';
import Inventory from '@/models/Inventory';
import Client from '@/models/Client';
import Project from '@/models/Project';
import { requireAuth } from '@/lib/auth';
import { guard } from '@/lib/policy';
import { escapeRegex, parsePagination, paginationBody, parseSort } from '@/lib/api-utils';

const VALID_BOOKING_STATUSES = ['Pending Approval', 'Approved', 'Cancelled'];

function normalizeBookingStatus(status) {
  if (!status) return 'Pending Approval';
  if (status === 'Confirmed') return 'Approved';
  return VALID_BOOKING_STATUSES.includes(status) ? status : null;
}

function normalizeBookingOutput(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;

  const rawUnit = obj.inventory ?? obj.unit ?? null;
  let normalizedUnit = rawUnit;
  if (rawUnit && typeof rawUnit === 'object') {
    const uNo = rawUnit.unitNo ?? rawUnit.unitNumber ?? '';
    const uPrice = rawUnit.salePrice ?? rawUnit.price ?? 0;
    const uType = rawUnit.inventoryType ?? rawUnit.unitType ?? '';
    normalizedUnit = {
      ...rawUnit,
      unitNo: uNo,
      unitNumber: uNo,
      salePrice: uPrice,
      price: uPrice,
      inventoryType: uType,
      unitType: uType
    };
  }

  let normalizedClient = obj.client;
  if (normalizedClient && typeof normalizedClient === 'object') {
    const phone = normalizedClient.mobileNo ?? normalizedClient.phone ?? '';
    normalizedClient = { ...normalizedClient, mobileNo: phone, phone };
  }

  let normalizedProject = obj.project;
  if (normalizedProject && typeof normalizedProject === 'object') {
    const pName = normalizedProject.name ?? normalizedProject.projectName ?? '';
    normalizedProject = { ...normalizedProject, name: pName, projectName: pName };
  }

  const netSaleAmount = obj.netSaleAmount ?? obj.actualPrice ?? obj.totalAmount ?? 0;
  const actualPrice = obj.actualPrice ?? netSaleAmount;
  const canonicalStatus = normalizeBookingStatus(obj.status) || obj.status;

  return {
    ...obj,
    status: canonicalStatus,
    inventory: normalizedUnit,
    unit: normalizedUnit,
    client: normalizedClient,
    project: normalizedProject,
    actualPrice,
    netSaleAmount,
    totalAmount: netSaleAmount,
    downPayment: obj.downPayment ?? 0
  };
}

async function handle_GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search')?.trim();

    const query = {};
    if (status && status !== 'All') {
      if (status === 'Approved' || status === 'Confirmed') {
        query.status = { $in: ['Approved', 'Confirmed'] };
      } else {
        query.status = status;
      }
    }

    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      const [clientIds, projectIds, unitIds] = await Promise.all([
        Client.find({ $or: [{ name: rx }, { mobileNo: rx }, { phone: rx }] }).select('_id').limit(20000).lean(),
        Project.find({ $or: [{ name: rx }, { projectName: rx }] }).select('_id').limit(2000).lean(),
        Inventory.find({ $or: [{ unitNo: rx }, { unitNumber: rx }] }).select('_id').limit(20000).lean()
      ]);
      query.$or = [
        { client: { $in: clientIds.map((c) => c._id) } },
        { project: { $in: projectIds.map((p) => p._id) } },
        { inventory: { $in: unitIds.map((u) => u._id) } }
      ];
    }

    const pg = parsePagination(searchParams);
    const sort = parseSort(searchParams, ['createdAt', 'bookingDate', 'status'], { createdAt: -1 });

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate('client', 'name mobileNo phone email cmc cnic')
        .populate('project', 'name projectName address location')
        .populate('inventory', 'unitNo unitNumber block floor inventoryType unitType salePrice price')
        .populate('bookedBy', 'firstName lastName')
        .sort(sort)
        .skip(pg.skip)
        .limit(pg.limit),
      pg.paginated ? Booking.countDocuments(query) : null
    ]);

    const normalized = bookings.map(normalizeBookingOutput);

    return NextResponse.json(
      { success: true, count: normalized.length, data: normalized, ...paginationBody(pg, total) },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET Bookings Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch bookings.' }, { status: 500 });
  }
}

async function handle_POST(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const body = await req.json();

    const client = body.client;
    const project = body.project;
    const inventoryId = body.inventory ?? body.unit;
    const actualPrice = Number(body.actualPrice ?? body.totalAmount ?? 0);
    const netSaleAmount = Number(body.netSaleAmount ?? body.totalAmount ?? actualPrice);
    const downPayment = Number(body.downPayment ?? 0);

    if (!client || !project || !inventoryId || !Number.isFinite(netSaleAmount) || netSaleAmount <= 0) {
      return NextResponse.json(
        { success: false, message: 'Client, Project, Unit, and valid Sale Amount are required.' },
        { status: 400 }
      );
    }

    if (
      !mongoose.Types.ObjectId.isValid(client) ||
      !mongoose.Types.ObjectId.isValid(project) ||
      !mongoose.Types.ObjectId.isValid(inventoryId)
    ) {
      return NextResponse.json({ success: false, message: 'Invalid ObjectId reference.' }, { status: 400 });
    }

    if (downPayment < 0 || downPayment > netSaleAmount) {
      return NextResponse.json(
        { success: false, message: 'Down payment cannot be negative or exceed net sale amount.' },
        { status: 400 }
      );
    }

    const [clientDoc, projectDoc, unitDoc] = await Promise.all([
      Client.findById(client),
      Project.findById(project),
      Inventory.findById(inventoryId)
    ]);

    if (!clientDoc) {
      return NextResponse.json({ success: false, message: 'Selected client not found.' }, { status: 404 });
    }
    if (!projectDoc) {
      return NextResponse.json({ success: false, message: 'Selected project not found.' }, { status: 404 });
    }
    if (!unitDoc) {
      return NextResponse.json({ success: false, message: 'Selected inventory unit not found.' }, { status: 404 });
    }

    if (unitDoc.project && unitDoc.project.toString() !== project.toString()) {
      return NextResponse.json(
        { success: false, message: 'Selected inventory unit does not belong to the chosen project.' },
        { status: 400 }
      );
    }

    if (unitDoc.status !== 'Available') {
      return NextResponse.json(
        { success: false, message: `Unit is currently ${unitDoc.status} and cannot be booked.` },
        { status: 400 }
      );
    }

    const existingActiveBooking = await Booking.findOne({
      $or: [{ inventory: inventoryId }, { unit: inventoryId }],
      status: { $in: ['Pending Approval', 'Approved', 'Confirmed'] }
    });

    if (existingActiveBooking) {
      return NextResponse.json(
        { success: false, message: 'An active booking already exists for this inventory unit.' },
        { status: 409 }
      );
    }

    const newBooking = await Booking.create({
      client,
      project,
      inventory: inventoryId,
      bookingDate: body.bookingDate || new Date(),
      actualPrice: Number.isFinite(actualPrice) && actualPrice > 0 ? actualPrice : netSaleAmount,
      netSaleAmount,
      downPayment,
      status: 'Pending Approval',
      remarks: body.remarks || '',
      bookedBy: mongoose.Types.ObjectId.isValid(auth.user.id) ? auth.user.id : null
    });

    await Inventory.findByIdAndUpdate(inventoryId, { status: 'Booked' });

    const populated = await Booking.findById(newBooking._id)
      .populate('client', 'name mobileNo phone email')
      .populate('project', 'name projectName')
      .populate('inventory', 'unitNo unitNumber block floor');

    return NextResponse.json(
      { success: true, message: 'Booking submitted for approval.', data: normalizeBookingOutput(populated) },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST Booking Error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export const GET = guard('bookings', 'GET', handle_GET);
export const POST = guard('bookings', 'POST', handle_POST);
