import connectDB from '@/lib/db';
import Role from '@/models/Role';
import { ok, fail } from '@/lib/api-utils';
import { guard } from '@/lib/policy';

async function handle_GET() {
  try {
    await connectDB();
    const roles = await Role.find().select('name permissions').sort({ name: 1 }).lean();
    return ok({ count: roles.length, data: roles });
  } catch (error) {
    console.error('GET Roles Error:', error);
    return fail('Failed to fetch roles.', 500);
  }
}

export const GET = guard('roles', 'GET', handle_GET);
