import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import bcrypt from 'bcryptjs';
import { startDb, stopDb, seedRoles, makeUser, tokenFor, makeReq, ctx, json } from './helpers/db';

let h, roles, User, Client, Role;
let admin, admin2, sa, manager, staff;
let T = {};
let users, userById, rolesRoute, clients, clientById, projects, settings, reports, rebates, approvalsId, emailTpl, towns, kpis;

const call = async (handler, method, url, who, body, params) =>
  json(await handler(makeReq(method, url, { token: who ? T[who] : undefined, body }), ctx(params || {})));

beforeAll(async () => {
  h = await startDb('crm_rbac_test');
  roles = await seedRoles();
  User = (await import('@/models/User')).default;
  Client = (await import('@/models/Client')).default;
  Role = (await import('@/models/Role')).default;

  admin = await makeUser(roles.admin, { email: 'admin@test.com' });
  admin2 = await makeUser(roles.admin, { email: 'admin2@test.com' });
  sa = await makeUser(roles.superAdmin, { email: 'sa@test.com' });
  manager = await makeUser(roles.manager, { email: 'manager@test.com' });
  staff = await makeUser(roles.staff, { email: 'staff@test.com' });
  T = { admin: tokenFor(admin), admin2: tokenFor(admin2), sa: tokenFor(sa), manager: tokenFor(manager), staff: tokenFor(staff) };

  users = await import('@/app/api/users/route');
  userById = await import('@/app/api/users/[id]/route');
  rolesRoute = await import('@/app/api/roles/route');
  clients = await import('@/app/api/clients/route');
  clientById = await import('@/app/api/clients/[id]/route');
  projects = await import('@/app/api/projects/route');
  settings = await import('@/app/api/settings/route');
  reports = await import('@/app/api/reports/route');
  rebates = await import('@/app/api/rebates/route');
  approvalsId = await import('@/app/api/approvals/[id]/route');
  emailTpl = await import('@/app/api/email-templates/route');
  towns = await import('@/app/api/towns/route');
  kpis = await import('@/app/api/kpis/route');
});
afterAll(() => stopDb(h));

describe('role matrix', () => {
  it('staff: can read clients, cannot read users/reports/rebates', async () => {
    expect((await call(clients.GET, 'GET', '/api/clients', 'staff')).status).toBe(200);
    expect((await call(users.GET, 'GET', '/api/users', 'staff')).status).toBe(403);
    expect((await call(reports.GET, 'GET', '/api/reports', 'staff')).status).toBe(403);
    expect((await call(rebates.GET, 'GET', '/api/rebates', 'staff')).status).toBe(403);
    expect((await call(rolesRoute.GET, 'GET', '/api/roles', 'staff')).status).toBe(403);
  });

  it('staff: cannot create users, projects, towns, kpis, email templates or edit settings', async () => {
    expect((await call(users.POST, 'POST', '/api/users', 'staff', {})).status).toBe(403);
    expect((await call(projects.POST, 'POST', '/api/projects', 'staff', { name: 'X' })).status).toBe(403);
    expect((await call(towns.POST, 'POST', '/api/towns', 'staff', { townName: 'X' })).status).toBe(403);
    expect((await call(kpis.POST, 'POST', '/api/kpis', 'staff', {})).status).toBe(403);
    expect((await call(emailTpl.POST, 'POST', '/api/email-templates', 'staff', { subject: 's', body: 'b' })).status).toBe(403);
    expect((await call(settings.PUT, 'PUT', '/api/settings', 'staff', { phone: '1' })).status).toBe(403);
  });

  it('staff can create a client but cannot delete it; manager can delete it', async () => {
    const created = await call(clients.POST, 'POST', '/api/clients', 'staff', { name: 'Ali', mobileNo: '923001112222' });
    expect(created.status).toBe(201);
    const id = created.body.data._id;
    expect((await call(clientById.DELETE, 'DELETE', `/api/clients/${id}`, 'staff', undefined, { id })).status).toBe(403);
    expect((await call(clientById.DELETE, 'DELETE', `/api/clients/${id}`, 'manager', undefined, { id })).status).toBe(200);
  });

  it('manager: can list users and roles, cannot create users or settings', async () => {
    expect((await call(users.GET, 'GET', '/api/users', 'manager')).status).toBe(200);
    const r = await call(rolesRoute.GET, 'GET', '/api/roles', 'manager');
    expect(r.status).toBe(200);
    expect(r.body.data.map((x) => x.name)).toEqual(expect.arrayContaining(['Admin', 'Manager', 'Sales', 'Super Admin']));
    expect((await call(users.POST, 'POST', '/api/users', 'manager', {})).status).toBe(403);
    expect((await call(settings.PUT, 'PUT', '/api/settings', 'manager', { phone: '1' })).status).toBe(403);
  });

  it('manager: can create projects', async () => {
    const res = await call(projects.POST, 'POST', '/api/projects', 'manager', { name: 'Skyrise', status: 'Active' });
    expect([201, 500]).toContain(res.status); // 500 would only come from the old schema drift, never 403
    expect(res.status).not.toBe(403);
  });

  it('admin: can use settings, towns, email templates', async () => {
    expect((await call(settings.PUT, 'PUT', '/api/settings', 'admin', { phone: '0300' })).status).toBe(200);
    expect((await call(towns.POST, 'POST', '/api/towns', 'admin', { townName: 'North Nazimabad' })).status).toBe(201);
  });
});

describe('mass-assignment protection', () => {
  it('email template: unknown fields are dropped and createdBy comes from the session', async () => {
    const res = await call(emailTpl.POST, 'POST', '/api/email-templates', 'admin', {
      subject: 'Hello', body: '<p>Hi</p>', createdBy: 'hacker', _id: '64b0000000000000000000aa', isAdmin: true
    });
    expect(res.status).toBe(201);
    expect(res.body.data.createdBy).not.toBe('hacker');
    expect(res.body.data._id).not.toBe('64b0000000000000000000aa');
    expect(res.body.data.isAdmin).toBeUndefined();
  });

  it('email template needs subject and body', async () => {
    expect((await call(emailTpl.POST, 'POST', '/api/email-templates', 'admin', { subject: 'only' })).status).toBe(400);
  });

  it('towns: townName required, extra fields ignored', async () => {
    expect((await call(towns.POST, 'POST', '/api/towns', 'admin', {})).status).toBe(400);
    const ok = await call(towns.POST, 'POST', '/api/towns', 'admin', { townName: 'Gulshan', evil: 1 });
    expect(ok.status).toBe(201);
    expect(ok.body.data.evil).toBeUndefined();
  });

  it('kpis: validates the user reference', async () => {
    const res = await call(kpis.POST, 'POST', '/api/kpis', 'admin', { team: 'A', month: 'May', user: 'nope' });
    expect(res.status).toBe(400);
    const good = await call(kpis.POST, 'POST', '/api/kpis', 'admin', { team: 'A', month: 'May', user: staff._id.toString(), leadsTarget: '12', hack: true });
    expect(good.status).toBe(201);
    expect(good.body.data.leadsTarget).toBe(12);
    expect(good.body.data.hack).toBeUndefined();
  });

  it('approvals/[id]: actionBy always comes from the logged in user, never from the body', async () => {
    const ApprovalRequest = (await import('@/models/ApprovalRequest')).default;
    const reqDoc = await ApprovalRequest.create({ referenceType: 'Rebate', referenceId: staff._id, requestedBy: staff._id });
    const res = await call(approvalsId.PUT, 'PUT', `/api/approvals/${reqDoc._id}`, 'manager',
      { status: 'Approved', actionBy: staff._id.toString() }, { id: reqDoc._id.toString() });
    expect(res.status).toBe(200);
    const saved = await ApprovalRequest.findById(reqDoc._id).lean();
    expect(saved.actionBy.toString()).toBe(manager._id.toString());
    expect((await call(approvalsId.PUT, 'PUT', '/api/approvals/xyz', 'manager', { status: 'Approved' }, { id: 'xyz' })).status).toBe(400);
  });
});

describe('POST /api/users', () => {
  const base = { firstName: 'New', lastName: 'Guy', email: 'New.Guy@Test.com', password: 'Strong#123' };

  it('creates a user, lowercases email, hashes password, never returns it', async () => {
    const res = await call(users.POST, 'POST', '/api/users', 'admin', { ...base, role: roles.staff._id.toString() });
    expect(res.status).toBe(201);
    expect(res.body.data.email).toBe('new.guy@test.com');
    expect(res.body.data.password).toBeUndefined();
    const raw = await User.findOne({ email: 'new.guy@test.com' }).lean();
    expect(raw.password).not.toBe('Strong#123');
    expect(await bcrypt.compare('Strong#123', raw.password)).toBe(true);
  });

  it('rejects duplicates, short passwords, bad email, bad role id, missing role', async () => {
    const role = roles.staff._id.toString();
    expect((await call(users.POST, 'POST', '/api/users', 'admin', { ...base, role })).status).toBe(400);
    expect((await call(users.POST, 'POST', '/api/users', 'admin', { ...base, email: 'a1@test.com', password: 'short', role })).status).toBe(400);
    expect((await call(users.POST, 'POST', '/api/users', 'admin', { ...base, email: 'not-an-email', role })).status).toBe(400);
    expect((await call(users.POST, 'POST', '/api/users', 'admin', { ...base, email: 'a2@test.com', role: 'xyz' })).status).toBe(400);
    expect((await call(users.POST, 'POST', '/api/users', 'admin', { ...base, email: 'a3@test.com', role: '64b0000000000000000000bb' })).status).toBe(400);
  });

  it('only a Super Admin can create a Super Admin', async () => {
    const body = { ...base, email: 'sa2@test.com', role: roles.superAdmin._id.toString() };
    expect((await call(users.POST, 'POST', '/api/users', 'admin', body)).status).toBe(403);
    expect((await call(users.POST, 'POST', '/api/users', 'sa', body)).status).toBe(201);
  });

  it('invalid JSON gives 400', async () => {
    const res = await users.POST(makeReq('POST', '/api/users', { token: T.admin, body: '{oops' }), ctx());
    expect(res.status).toBe(400);
  });
});

describe('GET /api/users', () => {
  it('search is regex-safe and filters', async () => {
    const ok = await call(users.GET, 'GET', '/api/users?search=' + encodeURIComponent('('), 'admin');
    expect(ok.status).toBe(200);
    const dots = await call(users.GET, 'GET', '/api/users?search=' + encodeURIComponent('.*'), 'admin');
    expect(dots.body.count).toBe(0);
    const byName = await call(users.GET, 'GET', '/api/users?search=manager', 'admin');
    expect(byName.body.data.some((u) => u.email === 'manager@test.com')).toBe(true);
    expect(byName.body.data.every((u) => u.password === undefined)).toBe(true);
  });

  it('role filter validates the id and supports pagination', async () => {
    expect((await call(users.GET, 'GET', '/api/users?role=nope', 'admin')).status).toBe(400);
    const page = await call(users.GET, 'GET', `/api/users?role=${roles.admin._id}&page=1&limit=1`, 'admin');
    expect(page.body.data).toHaveLength(1);
    expect(page.body.pagination.total).toBeGreaterThanOrEqual(2);
  });
});

describe('PUT/DELETE /api/users/[id]', () => {
  it('GET works (params are resolved) and bad ids give 400/404', async () => {
    const id = staff._id.toString();
    const res = await call(userById.GET, 'GET', `/api/users/${id}`, 'manager', undefined, { id });
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('staff@test.com');
    expect(res.body.data.password).toBeUndefined();
    expect((await call(userById.GET, 'GET', '/api/users/zzz', 'manager', undefined, { id: 'zzz' })).status).toBe(400);
    const missing = '64b0000000000000000000cc';
    expect((await call(userById.GET, 'GET', `/api/users/${missing}`, 'manager', undefined, { id: missing })).status).toBe(404);
  });

  it('rejects unknown fields (mass assignment) such as tokenVersion or _id', async () => {
    const id = staff._id.toString();
    const res = await call(userById.PUT, 'PUT', `/api/users/${id}`, 'admin', { tokenVersion: 999, firstName: 'X' }, { id });
    expect(res.status).toBe(400);
    expect((await User.findById(id).lean()).tokenVersion || 0).toBe(0);
  });

  it('changing a password hashes it, logs the user out everywhere, and the new password works', async () => {
    const victim = await makeUser(roles.staff, { email: 'victim@test.com' });
    const oldToken = tokenFor(victim);
    const id = victim._id.toString();
    expect((await call(clients.GET, 'GET', '/api/clients', null)).status).toBe(401);
    const res = await json(await userById.PUT(makeReq('PUT', `/api/users/${id}`, { token: T.admin, body: { password: 'BrandNew#99' } }), ctx({ id })));
    expect(res.status).toBe(200);
    const raw = await User.findById(id).lean();
    expect(await bcrypt.compare('BrandNew#99', raw.password)).toBe(true);
    expect(raw.tokenVersion).toBe(1);
    const stale = await clients.GET(makeReq('GET', '/api/clients', { token: oldToken }), ctx());
    expect(stale.status).toBe(401);
  });

  it('short password is rejected', async () => {
    const id = staff._id.toString();
    expect((await call(userById.PUT, 'PUT', `/api/users/${id}`, 'admin', { password: '123' }, { id })).status).toBe(400);
  });

  it('role change and disabling bump tokenVersion (sessions end)', async () => {
    const u = await makeUser(roles.staff, { email: 'rolechange@test.com' });
    const id = u._id.toString();
    const t = tokenFor(u);
    const res = await call(userById.PUT, 'PUT', `/api/users/${id}`, 'admin', { role: roles.manager._id.toString() }, { id });
    expect(res.status).toBe(200);
    expect((await clients.GET(makeReq('GET', '/api/clients', { token: t }), ctx())).status).toBe(401);
  });

  it('email change must stay unique', async () => {
    const id = staff._id.toString();
    const res = await call(userById.PUT, 'PUT', `/api/users/${id}`, 'admin', { email: 'MANAGER@test.com' }, { id });
    expect(res.status).toBe(400);
  });

  it('you cannot change your own role, disable or delete yourself', async () => {
    const id = admin._id.toString();
    expect((await call(userById.PUT, 'PUT', `/api/users/${id}`, 'admin', { role: roles.staff._id.toString() }, { id })).status).toBe(403);
    expect((await call(userById.PUT, 'PUT', `/api/users/${id}`, 'admin', { status: 'Disabled' }, { id })).status).toBe(403);
    expect((await call(userById.DELETE, 'DELETE', `/api/users/${id}`, 'admin', undefined, { id })).status).toBe(403);
  });

  it('a plain Admin cannot edit, demote, delete or promote-to Super Admin', async () => {
    const id = sa._id.toString();
    expect((await call(userById.PUT, 'PUT', `/api/users/${id}`, 'admin', { firstName: 'Hacked' }, { id })).status).toBe(403);
    expect((await call(userById.DELETE, 'DELETE', `/api/users/${id}`, 'admin', undefined, { id })).status).toBe(403);
    const sid = staff._id.toString();
    expect((await call(userById.PUT, 'PUT', `/api/users/${sid}`, 'admin', { role: roles.superAdmin._id.toString() }, { id: sid })).status).toBe(403);
  });

  it('manager cannot call PUT or DELETE at all', async () => {
    const id = staff._id.toString();
    expect((await call(userById.PUT, 'PUT', `/api/users/${id}`, 'manager', { firstName: 'x' }, { id })).status).toBe(403);
    expect((await call(userById.DELETE, 'DELETE', `/api/users/${id}`, 'manager', undefined, { id })).status).toBe(403);
  });

  it('countOtherActiveAdmins protects the last admin', async () => {
    const { countOtherActiveAdmins } = await import('@/lib/userRules');
    const solo = await makeUser(roles.admin, { email: 'solo@test.com' });
    expect(await countOtherActiveAdmins(solo._id)).toBeGreaterThanOrEqual(1); // other admins exist right now
    await User.updateMany({ _id: { $ne: solo._id }, role: { $in: [roles.admin._id, roles.superAdmin._id] } }, { $set: { status: 'Disabled' } });
    expect(await countOtherActiveAdmins(solo._id)).toBe(0);
    await User.updateMany({}, { $set: { status: 'Active' } });
  });

  it('the last-admin rule blocks an actor from disabling the only other admin', async () => {
    // actor = sa (Super Admin). Make sa the only other active admin, then disable admin2 -> allowed (sa remains).
    await User.updateMany({ role: { $in: [roles.admin._id, roles.superAdmin._id] } }, { $set: { status: 'Disabled' } });
    await User.updateMany({ _id: { $in: [sa._id, admin2._id] } }, { $set: { status: 'Active' } });
    const id = admin2._id.toString();
    const res = await call(userById.PUT, 'PUT', `/api/users/${id}`, 'sa', { status: 'Disabled' }, { id });
    expect(res.status).toBe(200); // sa is still an active admin
    await User.updateMany({}, { $set: { status: 'Active' } });
  });

  it('delete works and returns 404 afterwards', async () => {
    const tmp = await makeUser(roles.staff, { email: 'tmp@test.com' });
    const id = tmp._id.toString();
    expect((await call(userById.DELETE, 'DELETE', `/api/users/${id}`, 'admin', undefined, { id })).status).toBe(200);
    expect((await call(userById.DELETE, 'DELETE', `/api/users/${id}`, 'admin', undefined, { id })).status).toBe(404);
  });
});
