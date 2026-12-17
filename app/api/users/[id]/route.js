import bcrypt from 'bcryptjs';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Role from '@/models/Role';
import { ok, fail, isValidObjectId, parseJsonBody } from '@/lib/api-utils';
import { guard } from '@/lib/policy';
import { updateUserSchema, zodFail } from '@/lib/schemas';
import {
  getRoleName,
  isAdminRoleName,
  isSuperAdminName,
  countOtherActiveAdmins
} from '@/lib/userRules';

async function handle_GET(req, { params }) {
  try {
    if (!isValidObjectId(params?.id)) return fail('Invalid user ID.', 400);
    await connectDB();
    const user = await User.findById(params.id).select('-password').populate('role', 'name permissions');
    if (!user) return fail('User not found.', 404);
    return ok({ data: user });
  } catch (error) {
    console.error('GET User Error:', error);
    return fail('Failed to fetch user.', 500);
  }
}

async function handle_PUT(req, { params, user: actor }) {
  try {
    if (!isValidObjectId(params?.id)) return fail('Invalid user ID.', 400);

    const parsedBody = await parseJsonBody(req);
    if (!parsedBody.ok) return parsedBody.response;

    const parsed = updateUserSchema.safeParse(parsedBody.body);
    if (!parsed.success) return zodFail(parsed.error);
    const data = parsed.data;

    await connectDB();
    void Role;
    const target = await User.findById(params.id).populate('role', 'name');
    if (!target) return fail('User not found.', 404);

    const isSelf = target._id.toString() === actor.id;
    const targetRoleName = target.role?.name || '';
    const actorIsSuper = isSuperAdminName(actor.role);

    if (isSuperAdminName(targetRoleName) && !actorIsSuper) {
      return fail('Only a Super Admin can modify a Super Admin account.', 403);
    }

    const roleChanging = data.role !== undefined && String(data.role) !== String(target.role?._id || '');
    let newRoleName = targetRoleName;
    if (roleChanging) {
      if (isSelf) return fail('You cannot change your own role.', 403);
      const nr = await Role.findById(data.role).select('name').lean();
      if (!nr) return fail('Selected role does not exist.', 400);
      newRoleName = nr.name;
      if (isSuperAdminName(newRoleName) && !actorIsSuper) {
        return fail('Only a Super Admin can assign the Super Admin role.', 403);
      }
    }

    const disabling = data.status === 'Disabled' && target.status !== 'Disabled';
    if (disabling && isSelf) return fail('You cannot disable your own account.', 403);

    // Never leave the system without an active Admin
    const losesAdminPower =
      target.status === 'Active' &&
      isAdminRoleName(targetRoleName) &&
      (disabling || (roleChanging && !isAdminRoleName(newRoleName)));
    if (losesAdminPower && (await countOtherActiveAdmins(target._id)) === 0) {
      return fail('This is the last active Admin. Create or keep another Admin first.', 400);
    }

    if (data.email && data.email !== target.email) {
      const clash = await User.findOne({ email: data.email, _id: { $ne: target._id } }).select('_id').lean();
      if (clash) return fail('A user with this email address already exists.', 400);
    }

    const $set = { ...data };
    if (data.password) $set.password = await bcrypt.hash(data.password, 10);
    else delete $set.password;

    const sessionAffecting = Boolean(data.password) || roleChanging || disabling;
    const update = { $set };
    if (sessionAffecting) update.$inc = { tokenVersion: 1 };

    const updated = await User.findByIdAndUpdate(target._id, update, { new: true, runValidators: true })
      .select('-password')
      .populate('role', 'name');

    return ok({ message: 'User details updated successfully.', data: updated });
  } catch (error) {
    if (error?.code === 11000) return fail('A user with this email address already exists.', 400);
    console.error('PUT User Error:', error);
    return fail('Failed to update user.', 500);
  }
}

async function handle_DELETE(req, { params, user: actor }) {
  try {
    if (!isValidObjectId(params?.id)) return fail('Invalid user ID.', 400);
    await connectDB();
    void Role;
    const target = await User.findById(params.id).populate('role', 'name');
    if (!target) return fail('User not found.', 404);

    if (target._id.toString() === actor.id) return fail('You cannot delete your own account.', 403);

    const targetRoleName = target.role?.name || '';
    if (isSuperAdminName(targetRoleName) && !isSuperAdminName(actor.role)) {
      return fail('Only a Super Admin can delete a Super Admin account.', 403);
    }

    if (
      target.status === 'Active' &&
      isAdminRoleName(targetRoleName) &&
      (await countOtherActiveAdmins(target._id)) === 0
    ) {
      return fail('This is the last active Admin and cannot be deleted.', 400);
    }

    await User.findByIdAndDelete(target._id);
    return ok({ message: 'User deleted successfully.' });
  } catch (error) {
    console.error('DELETE User Error:', error);
    return fail('Failed to delete user.', 500);
  }
}

export const GET = guard('users/[id]', 'GET', handle_GET);
export const PUT = guard('users/[id]', 'PUT', handle_PUT);
export const DELETE = guard('users/[id]', 'DELETE', handle_DELETE);
