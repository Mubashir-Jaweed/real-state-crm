import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Role from '@/models/Role';
import { verifyToken } from '@/lib/auth';

const json = (status, message) =>
  NextResponse.json({ success: false, message }, { status });

function readToken(req) {
  const cookieToken = req.cookies?.get('token')?.value;
  const authHeader = req.headers?.get('authorization');
  const bearer =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  return cookieToken || bearer || null;
}

export function hasRole(user, roles) {
  if (!Array.isArray(roles) || roles.length === 0) return true;
  const mine = String(user?.role || '').trim().toLowerCase();
  return roles.some((r) => String(r).trim().toLowerCase() === mine);
}

export function withAuth(handler, options = {}) {
  return async function guarded(req, ctx = {}) {
    try {
      const decoded = verifyToken(readToken(req));
      if (!decoded || !decoded.id) {
        return json(401, 'Unauthorized. Valid session required.');
      }

      await connectDB();
      // Role must be registered before populate
      void Role;
      const dbUser = await User.findById(decoded.id).populate('role').lean();

      if (!dbUser || dbUser.status !== 'Active') {
        return json(401, 'Unauthorized. User account not found or inactive.');
      }
      if ((dbUser.tokenVersion || 0) !== (decoded.tokenVersion || 0)) {
        return json(401, 'Session expired. Please log in again.');
      }

      const user = {
        id: dbUser._id.toString(),
        email: dbUser.email,
        firstName: dbUser.firstName,
        lastName: dbUser.lastName,
        role: dbUser.role?.name || '',
        roleId: dbUser.role?._id ? dbUser.role._id.toString() : null,
        tokenVersion: dbUser.tokenVersion || 0
      };

      if (!hasRole(user, options.roles)) {
        return json(403, 'Forbidden. You do not have permission to perform this action.');
      }

      const params = ctx.params ? await ctx.params : ctx.params;
      return await handler(req, { params, user });
    } catch (error) {
      console.error('Guard error:', error);
      return json(500, 'Server error.');
    }
  };
}
