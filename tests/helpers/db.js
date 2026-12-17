import { MongoMemoryServer } from 'mongodb-memory-server';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';

export const PASSWORD = 'Passw0rd!';

export async function startDb(name = 'crm_test') {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri(name);
  delete global.mongoose;
  const mongoose = (await import('mongoose')).default;
  const connectDB = (await import('@/lib/db')).default;
  await connectDB();
  return { mongod, mongoose };
}

export async function stopDb(handle) {
  if (!handle) return;
  await handle.mongoose.disconnect();
  await handle.mongod.stop();
}

export async function seedRoles() {
  const Role = (await import('@/models/Role')).default;
  const [admin, superAdmin, manager, staff] = await Role.create([
    { name: 'Admin' },
    { name: 'Super Admin' },
    { name: 'Manager' },
    { name: 'Sales' }
  ]);
  return { admin, superAdmin, manager, staff };
}

let counter = 0;
export async function makeUser(role, overrides = {}) {
  const User = (await import('@/models/User')).default;
  counter += 1;
  return User.create({
    firstName: overrides.firstName || `User${counter}`,
    lastName: 'Test',
    email: overrides.email || `user${counter}@test.com`,
    password: await bcrypt.hash(overrides.plainPassword || PASSWORD, 4),
    role: role._id,
    status: 'Active',
    ...overrides
  });
}

export const tokenFor = (u, extra = {}) =>
  jwt.sign(
    { id: u._id.toString(), email: u.email, role: 'x', tokenVersion: u.tokenVersion || 0, ...extra },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

export function makeReq(method, url, { token, body, headers = {} } = {}) {
  const init = { method, headers: { ...headers } };
  if (token) init.headers.cookie = `token=${token}`;
  if (body !== undefined) {
    init.headers['content-type'] = 'application/json';
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  return new NextRequest(`http://localhost${url}`, init);
}

export const ctx = (params = {}) => ({ params: Promise.resolve(params) });

export const json = async (res) => ({ status: res.status, body: await res.json() });
