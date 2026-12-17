import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Role from '@/models/Role';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '@/lib/auth';
import { guard } from '@/lib/policy';
import {
  attemptKey,
  getLockRemainingMs,
  registerFailure,
  clearAttempts,
  getDummyHash
} from '@/lib/loginLimiter';

const INVALID = 'Invalid email or password.';

async function handle_POST(req) {
  try {
    let payload;
    try {
      payload = await req.json();
    } catch {
      return NextResponse.json({ success: false, message: 'Email and password are required.' }, { status: 400 });
    }

    const email = typeof payload?.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const password = typeof payload?.password === 'string' ? payload.password : '';

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Email and password are required.' },
        { status: 400 }
      );
    }

    await connectDB();
    void Role; // make sure the Role model is registered before populate

    const key = attemptKey(email, req);
    const lockedMs = await getLockRemainingMs(key);
    if (lockedMs > 0) {
      const minutes = Math.ceil(lockedMs / 60000);
      return NextResponse.json(
        { success: false, message: `Too many failed attempts. Try again in ${minutes} minute(s).` },
        { status: 429, headers: { 'Retry-After': String(Math.ceil(lockedMs / 1000)) } }
      );
    }

    const user = await User.findOne({ email }).populate('role');

    // Always run bcrypt so a missing account takes as long as a wrong password.
    const isMatch = await bcrypt.compare(password, user?.password || getDummyHash());

    if (!user || !isMatch) {
      await registerFailure(key);
      return NextResponse.json({ success: false, message: INVALID }, { status: 401 });
    }

    await clearAttempts(key);

    if (user.status !== 'Active') {
      return NextResponse.json(
        { success: false, message: 'Account is inactive. Please contact administrator.' },
        { status: 403 }
      );
    }

    const tokenData = {
      id: user._id.toString(),
      email: user.email,
      role: user.role ? user.role.name : 'User',
      firstName: user.firstName,
      lastName: user.lastName,
      tokenVersion: user.tokenVersion || 0
    };

    const token = jwt.sign(tokenData, getJwtSecret(), { expiresIn: '7d' });

    const response = NextResponse.json(
      {
        success: true,
        message: 'Login successful.',
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role ? user.role.name : 'User'
        }
      },
      { status: 200 }
    );

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60,
      path: '/'
    });

    return response;
  } catch (error) {
    console.error('Login API Error:', error);
    return NextResponse.json({ success: false, message: 'Authentication failed.' }, { status: 500 });
  }
}

export const POST = guard('auth/login', 'POST', handle_POST);
