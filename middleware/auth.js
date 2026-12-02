import { requireAuth, requireRole, verifyToken } from '@/lib/auth';

export function verifyAuth(req) {
  const result = requireAuth(req);
  if (!result.authenticated) {
    return { valid: false, user: null, response: result.response };
  }
  return { valid: true, user: result.user, response: null };
}

export { requireAuth, requireRole, verifyToken };