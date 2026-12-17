import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Role from '@/models/Role';
import { requireAuth } from '@/lib/auth';
import { guard } from '@/lib/policy';

async function handle_GET(req) {
  try {
    const auth = requireAuth(req);
    if (!auth.authenticated) {
      return auth.response;
    }

    await connectDB();
    const user = await User.findById(auth.user.id).select('-password').populate('role');

    if (!user || user.status !== 'Active') {
      return NextResponse.json(
        { success: false, message: 'User account not found or inactive.' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        success: true,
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
  } catch (error) {
    console.error('Auth Me Error:', error);
    return NextResponse.json(
      { success: false, message: 'Invalid token or session expired.' },
      { status: 401 }
    );
  }
}

export const GET = guard('auth/me', 'GET', handle_GET);
