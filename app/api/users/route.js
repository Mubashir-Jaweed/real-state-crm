import bcrypt from 'bcryptjs';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Role from '@/models/Role';
import {
  ok,
  fail,
  escapeRegex,
  isValidObjectId,
  parseJsonBody,
  parsePagination,
  paginationBody,
  parseSort
} from '@/lib/api-utils';
import { guard } from '@/lib/policy';
import { isSuperAdminName } from '@/lib/userRules';
import { createUserSchema, zodFail } from '@/lib/schemas';

async function handle_GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const roleId = searchParams.get('role');
    const search = searchParams.get('search')?.trim();

    const query = {};
    if (roleId && roleId !== 'All') {
      if (!isValidObjectId(roleId)) return fail('Invalid role filter.', 400);
      query.role = roleId;
    }
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      query.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }, { phone: rx }];
    }

    const pg = parsePagination(searchParams);
    const sort = parseSort(searchParams, ['createdAt', 'firstName', 'email', 'status'], { createdAt: -1 });

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password')
        .populate('role', 'name permissions')
        .sort(sort)
        .skip(pg.skip)
        .limit(pg.limit),
      pg.paginated ? User.countDocuments(query) : null
    ]);

    return ok({ count: users.length, data: users, ...paginationBody(pg, total) });
  } catch (error) {
    console.error('GET Users Error:', error);
    return fail('Failed to fetch users.', 500);
  }
}

async function handle_POST(req, { user: actor }) {
  try {
    const parsedBody = await parseJsonBody(req);
    if (!parsedBody.ok) return parsedBody.response;

    const parsed = createUserSchema.safeParse(parsedBody.body);
    if (!parsed.success) return zodFail(parsed.error);
    const data = parsed.data;

    await connectDB();

    const role = await Role.findById(data.role).select('name').lean();
    if (!role) return fail('Selected role does not exist.', 400);

    if (isSuperAdminName(role.name) && !isSuperAdminName(actor.role)) {
      return fail('Only a Super Admin can create another Super Admin.', 403);
    }

    const existing = await User.findOne({ email: data.email }).select('_id').lean();
    if (existing) return fail('A user with this email address already exists.', 400);

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const created = await User.create({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: hashedPassword,
      phone: data.phone,
      ...(data.phoneExt !== undefined ? { phoneExt: data.phoneExt } : {}),
      ...(data.designation !== undefined ? { designation: data.designation } : {}),
      ...(data.team !== undefined ? { team: data.team } : {}),
      role: data.role,
      status: data.status
    });

    const populated = await User.findById(created._id).select('-password').populate('role', 'name');
    return ok({ message: 'User created successfully.', data: populated }, 201);
  } catch (error) {
    if (error?.code === 11000) return fail('A user with this email address already exists.', 400);
    console.error('POST User Error:', error);
    return fail('Failed to create user.', 500);
  }
}

export const GET = guard('users', 'GET', handle_GET);
export const POST = guard('users', 'POST', handle_POST);
