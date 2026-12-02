import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Role from '@/models/Role';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return secret;
}

export function verifyToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
}

export function requireAuth(req) {
  const cookieToken = req.cookies?.get('token')?.value;
  const authHeader = req.headers?.get('authorization');
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;

  const token = cookieToken || bearerToken;
  const decoded = verifyToken(token);

  if (!decoded) {
    return {
      authenticated: false,
      user: null,
      response: NextResponse.json(
        { success: false, message: 'Unauthorized. Valid session required.' },
        { status: 401 }
      )
    };
  }

  return {
    authenticated: true,
    user: decoded,
    response: null
  };
}

export async function requireRole(req, allowedRoles = ['Admin', 'Super Admin', 'Manager']) {
  const auth = requireAuth(req);
  if (!auth.authenticated) {
    return { authorized: false, user: null, response: auth.response };
  }

  try {
    await connectDB();
    const dbUser = await User.findById(auth.user.id).select('-password').populate('role');
    if (!dbUser || dbUser.status !== 'Active') {
      return {
        authorized: false,
        user: null,
        response: NextResponse.json(
          { success: false, message: 'Unauthorized. User account not found or inactive.' },
          { status: 401 }
        )
      };
    }

    const roleName = (dbUser.role?.name || auth.user.role || '').trim().toLowerCase();
    const normalizedAllowed = allowedRoles.map((r) => r.trim().toLowerCase());

    if (!normalizedAllowed.includes(roleName)) {
      return {
        authorized: false,
        user: null,
        response: NextResponse.json(
          { success: false, message: 'Forbidden. You do not have permission to perform this action.' },
          { status: 403 }
        )
      };
    }

    return {
      authorized: true,
      user: {
        id: dbUser._id.toString(),
        email: dbUser.email,
        firstName: dbUser.firstName,
        lastName: dbUser.lastName,
        role: dbUser.role?.name || 'User'
      },
      response: null
    };
  } catch (error) {
    console.error('Role Authorization Error:', error);
    return {
      authorized: false,
      user: null,
      response: NextResponse.json(
        { success: false, message: 'Authorization check failed.' },
        { status: 500 }
      )
    };
  }
}