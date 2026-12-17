import { NextResponse } from 'next/server';
import crypto from 'crypto';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Role from '@/models/Role';
import bcrypt from 'bcryptjs';
import { guard } from '@/lib/policy';

function secretsMatch(provided, expected) {
  if (!provided || !expected) return false;
  const providedBuf = Buffer.from(String(provided));
  const expectedBuf = Buffer.from(String(expected));
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

async function handle_GET() {
  return NextResponse.json(
    { success: false, message: 'Method not allowed. Use POST with valid seed authorization.' },
    { status: 405 }
  );
}

async function handle_POST(req) {
  try {
    const seedSecret = process.env.SEED_SECRET?.trim();
    const adminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;

    const missingVars = [];
    if (!seedSecret) missingVars.push('SEED_SECRET');
    if (!adminEmail) missingVars.push('INITIAL_ADMIN_EMAIL');
    if (!adminPassword) missingVars.push('INITIAL_ADMIN_PASSWORD');

    if (missingVars.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: `Seed configuration incomplete. Missing required environment variables: ${missingVars.join(', ')}.`
        },
        { status: 500 }
      );
    }

    const providedSecret =
      req.headers.get('x-seed-secret') ||
      req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');

    if (!secretsMatch(providedSecret, seedSecret)) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized seed request.' },
        { status: 401 }
      );
    }

    await connectDB();

    let adminRole = await Role.findOne({ name: 'Admin' });
    if (!adminRole) {
      adminRole = await Role.create({ name: 'Admin' });
    }

    const existingAdminByEmail = await User.findOne({ email: adminEmail });
    if (existingAdminByEmail) {
      return NextResponse.json(
        {
          success: true,
          message: 'Admin user already exists. Existing account and password preserved.',
          user: { id: existingAdminByEmail._id, email: existingAdminByEmail.email }
        },
        { status: 200 }
      );
    }

    const existingAdminByRole = await User.findOne({ role: adminRole._id });
    if (existingAdminByRole) {
      return NextResponse.json(
        {
          success: true,
          message: 'An Admin user already exists. Existing account preserved.',
          user: { id: existingAdminByRole._id, email: existingAdminByRole.email }
        },
        { status: 200 }
      );
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    const adminUser = await User.create({
      firstName: 'Admin',
      lastName: 'User',
      email: adminEmail,
      password: hashedPassword,
      role: adminRole._id,
      status: 'Active'
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Initial Admin user created successfully.',
        user: { id: adminUser._id, email: adminUser.email }
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Seeding Error:', error);
    return NextResponse.json({ success: false, message: 'Seed operation failed.' }, { status: 500 });
  }
}

export const GET = guard('auth/seed', 'GET', handle_GET);
export const POST = guard('auth/seed', 'POST', handle_POST);
