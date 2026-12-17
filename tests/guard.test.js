import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';

let mongod, mongoose, User, Role, withAuth, hasRole;
let adminRole, staffRole, admin, staff, disabled;

const sign = (u, extra = {}) =>
  jwt.sign(
    { id: u._id.toString(), email: u.email, role: 'x', tokenVersion: u.tokenVersion || 0, ...extra },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

const makeReq = (token, via = 'cookie') =>
  new NextRequest('http://localhost/api/test', {
    headers: token
      ? via === 'cookie' ? { cookie: `token=${token}` } : { authorization: `Bearer ${token}` }
      : {}
  });

const echo = async (req, ctx) =>
  NextResponse.json({ success: true, user: ctx.user, params: ctx.params });

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri('crm_guard_test');
  delete global.mongoose;

  mongoose = (await import('mongoose')).default;
  const connectDB = (await import('@/lib/db')).default;
  await connectDB();
  User = (await import('@/models/User')).default;
  Role = (await import('@/models/Role')).default;
  ({ withAuth, hasRole } = await import('@/lib/guard'));

  const hash = await bcrypt.hash('Passw0rd!', 10);
  adminRole = await Role.create({ name: 'Admin' });
  staffRole = await Role.create({ name: 'Staff' });

  admin = await User.create({ firstName: 'A', lastName: 'Dmin', email: 'Admin@Test.com', password: hash, role: adminRole._id, status: 'Active', tokenVersion: 0 });
  staff = await User.create({ firstName: 'S', lastName: 'Taff', email: 'staff@test.com', password: hash, role: staffRole._id, status: 'Active' });
  disabled = await User.create({ firstName: 'D', lastName: 'Is', email: 'dis@test.com', password: hash, role: staffRole._id, status: 'Disabled' });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('User model', () => {
  it('lowercases and trims email', async () => {
    const u = await User.findById(admin._id).lean();
    expect(u.email).toBe('admin@test.com');
  });
  it('tokenVersion defaults to 0', async () => {
    const u = await User.findById(staff._id).lean();
    expect(u.tokenVersion ?? 0).toBe(0);
  });
});

describe('withAuth: authentication', () => {
  const h = () => withAuth(echo);

  it('401 without a token', async () => {
    const res = await h()(makeReq(null), { params: {} });
    expect(res.status).toBe(401);
    expect((await res.json()).success).toBe(false);
  });

  it('401 with a garbage token', async () => {
    const res = await h()(makeReq('not.a.jwt'), { params: {} });
    expect(res.status).toBe(401);
  });

  it('401 with a token signed by the wrong secret', async () => {
    const bad = jwt.sign({ id: admin._id.toString(), tokenVersion: 0 }, 'wrong-secret');
    const res = await h()(makeReq(bad), { params: {} });
    expect(res.status).toBe(401);
  });

  it('200 with a valid cookie token and passes a full user object', async () => {
    const res = await h()(makeReq(sign(admin)), { params: {} });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user).toMatchObject({ email: 'admin@test.com', firstName: 'A', role: 'Admin' });
    expect(body.user.id).toBe(admin._id.toString());
    expect(body.user.roleId).toBeTruthy();
    expect(body.user).not.toHaveProperty('password');
  });

  it('200 with a valid Bearer token', async () => {
    const res = await h()(makeReq(sign(admin), 'bearer'), { params: {} });
    expect(res.status).toBe(200);
  });

  it('401 for a disabled user', async () => {
    const res = await h()(makeReq(sign(disabled)), { params: {} });
    expect(res.status).toBe(401);
  });

  it('401 when the user no longer exists', async () => {
    const ghost = { _id: new mongoose.Types.ObjectId(), email: 'ghost@test.com', tokenVersion: 0 };
    const res = await h()(makeReq(sign(ghost)), { params: {} });
    expect(res.status).toBe(401);
  });

  it('401 after tokenVersion is bumped, 200 with a fresh token', async () => {
    const u = await User.create({ firstName: 'T', email: 'tv@test.com', password: 'x', role: staffRole._id, status: 'Active' });
    const oldToken = sign(u);
    expect((await h()(makeReq(oldToken), { params: {} })).status).toBe(200);

    await User.updateOne({ _id: u._id }, { $inc: { tokenVersion: 1 } });
    expect((await h()(makeReq(oldToken), { params: {} })).status).toBe(401);

    const fresh = await User.findById(u._id);
    expect((await h()(makeReq(sign(fresh)), { params: {} })).status).toBe(200);
  });
});

describe('withAuth: roles', () => {
  it('403 when the role is not allowed', async () => {
    const res = await withAuth(echo, { roles: ['Admin'] })(makeReq(sign(staff)), { params: {} });
    expect(res.status).toBe(403);
  });

  it('200 when the role is allowed', async () => {
    const res = await withAuth(echo, { roles: ['Admin'] })(makeReq(sign(admin)), { params: {} });
    expect(res.status).toBe(200);
  });

  it('role comparison is case-insensitive', async () => {
    const res = await withAuth(echo, { roles: ['aDmIn'] })(makeReq(sign(admin)), { params: {} });
    expect(res.status).toBe(200);
  });

  it('any authenticated user passes when no roles are given', async () => {
    const res = await withAuth(echo)(makeReq(sign(staff)), { params: {} });
    expect(res.status).toBe(200);
  });

  it('hasRole works', () => {
    expect(hasRole({ role: 'Admin' }, ['admin', 'manager'])).toBe(true);
    expect(hasRole({ role: 'Staff' }, ['admin'])).toBe(false);
  });
});

describe('withAuth: handler behaviour', () => {
  it('awaits params when it is a Promise', async () => {
    const res = await withAuth(echo)(makeReq(sign(admin)), { params: Promise.resolve({ id: '42' }) });
    expect((await res.json()).params.id).toBe('42');
  });

  it('returns 500 without leaking internals when the handler throws', async () => {
    const boom = withAuth(async () => { throw new Error('secret-db-detail'); });
    const res = await boom(makeReq(sign(admin)), { params: {} });
    expect(res.status).toBe(500);
    const text = JSON.stringify(await res.json());
    expect(text).not.toMatch(/secret-db-detail/);
  });
});

describe('login route: JWT carries tokenVersion', () => {
  const login = async (email, password) => {
    const { POST } = await import('@/app/api/auth/login/route');
    return POST(new NextRequest('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password })
    }));
  };

  it('valid login sets a cookie whose JWT contains the user tokenVersion', async () => {
    await User.updateOne({ _id: staff._id }, { $set: { tokenVersion: 3 } });
    const res = await login('staff@test.com', 'Passw0rd!');
    expect(res.status).toBe(200);
    const token = res.cookies.get('token')?.value;
    expect(token).toBeTruthy();
    expect(jwt.decode(token).tokenVersion).toBe(3);
  });

  it('that token is accepted by withAuth', async () => {
    const res = await login('staff@test.com', 'Passw0rd!');
    const token = res.cookies.get('token').value;
    const out = await withAuth(echo)(makeReq(token), { params: {} });
    expect(out.status).toBe(200);
  });

  it('wrong password gives 401 and no cookie', async () => {
    const res = await login('staff@test.com', 'nope');
    expect(res.status).toBe(401);
    expect(res.cookies.get('token')?.value).toBeFalsy();
  });

  it('email is matched case-insensitively', async () => {
    const res = await login('  STAFF@test.com ', 'Passw0rd!');
    expect(res.status).toBe(200);
  });
});
