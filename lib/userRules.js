import User from '@/models/User';
import Role from '@/models/Role';
import { escapeRegex } from '@/lib/api-utils';

export const SUPER_ADMIN = 'Super Admin';
export const ADMIN_ROLE_NAMES = ['Admin', 'Super Admin'];

const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

export const isSuperAdminName = (name) => same(name, SUPER_ADMIN);
export const isAdminRoleName = (name) => ADMIN_ROLE_NAMES.some((n) => same(n, name));

export async function getRoleName(roleId) {
  if (!roleId) return '';
  const role = await Role.findById(roleId).select('name').lean();
  return role?.name || '';
}

/** How many OTHER active Admin / Super Admin accounts exist besides excludeUserId. */
export async function countOtherActiveAdmins(excludeUserId) {
  const patterns = ADMIN_ROLE_NAMES.map((n) => new RegExp(`^${escapeRegex(n)}$`, 'i'));
  const roles = await Role.find({ name: { $in: patterns } }).select('_id').lean();
  if (!roles.length) return 0;
  return User.countDocuments({
    status: 'Active',
    role: { $in: roles.map((r) => r._id) },
    _id: { $ne: excludeUserId }
  });
}
