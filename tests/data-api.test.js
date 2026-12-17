import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startDb, stopDb, seedRoles, makeUser, tokenFor, makeReq, ctx, json } from './helpers/db';

let h, roles, staff, admin, T;
let Client, Lead, Task, Area, Project, Inventory, Booking, Payment, Town, User;
let clientsR, clientById, leadsR, tasksR, bookingsR, paymentsR, inventoryR, dashR;
let proj, unitA, unitB, clientAli, clientSara;

const call = async (handler, method, url, body, params, who = 'staff') =>
  json(await handler(makeReq(method, url, { token: T[who], body }), ctx(params || {})));

beforeAll(async () => {
  h = await startDb('crm_data_test');
  roles = await seedRoles();
  ({ default: Client } = await import('@/models/Client'));
  ({ default: Lead } = await import('@/models/Lead'));
  ({ default: Task } = await import('@/models/Task'));
  ({ default: Area } = await import('@/models/Area'));
  ({ default: Project } = await import('@/models/Project'));
  ({ default: Inventory } = await import('@/models/Inventory'));
  ({ default: Booking } = await import('@/models/Booking'));
  ({ default: Payment } = await import('@/models/Payment'));
  ({ default: Town } = await import('@/models/Town'));
  ({ default: User } = await import('@/models/User'));
  await Promise.all([Client, Lead, Task, Inventory, Booking, Payment].map((m) => m.syncIndexes()));

  staff = await makeUser(roles.staff, { email: 'staff@test.com' });
  admin = await makeUser(roles.admin, { email: 'admin@test.com' });
  T = { staff: tokenFor(staff), admin: tokenFor(admin) };

  clientsR = await import('@/app/api/clients/route');
  clientById = await import('@/app/api/clients/[id]/route');
  leadsR = await import('@/app/api/leads/route');
  tasksR = await import('@/app/api/tasks/route');
  bookingsR = await import('@/app/api/bookings/route');
  paymentsR = await import('@/app/api/payments/route');
  inventoryR = await import('@/app/api/inventory/route');
  dashR = await import('@/app/api/dashboard/stats/route');

  // 120 plain clients + 2 named ones used by search tests
  const docs = Array.from({ length: 120 }, (_, i) => ({
    name: `Client ${String(i).padStart(3, '0')}`,
    mobileNo: `92300${String(1000000 + i)}`
  }));
  await Client.insertMany(docs);
  clientAli = await Client.create({ name: 'Ali.Khan', mobileNo: '923111111111', email: 'ali@test.com', city: 'Karachi' });
  await Client.create({ name: 'AliXKhan', mobileNo: '923222222222' });
  clientSara = await Client.create({ name: 'Sara Ahmed', mobileNo: '923333333333', city: 'Lahore' });

  proj = await Project.create({ name: 'Skyrise', status: 'Active' });
  unitA = await Inventory.create({ project: proj._id, unitNo: 'A-101', salePrice: 1000 });
  unitB = await Inventory.create({ project: proj._id, unitNo: 'B-202', salePrice: 2000 });
});
afterAll(() => stopDb(h));

describe('[id] routes receive resolved params', () => {
  it('GET /api/clients/:id works and invalid id gives 400', async () => {
    const id = clientAli._id.toString();
    const res = await call(clientById.GET, 'GET', `/api/clients/${id}`, undefined, { id });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Ali.Khan');
    expect((await call(clientById.GET, 'GET', '/api/clients/zzz', undefined, { id: 'zzz' })).status).toBe(400);
  });
});

describe('pagination (opt-in) on clients', () => {
  it('without page/limit the old shape is kept', async () => {
    const res = await call(clientsR.GET, 'GET', '/api/clients');
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(123);
    expect(res.body.data).toHaveLength(123);
    expect(res.body.pagination).toBeUndefined();
  });

  it('page + limit returns the page and pagination meta', async () => {
    const res = await call(clientsR.GET, 'GET', '/api/clients?page=2&limit=25&sort=name');
    expect(res.body.count).toBe(25);
    expect(res.body.pagination).toEqual({ page: 2, limit: 25, total: 123, pages: 5 });
    const names = res.body.data.map((c) => c.name);
    expect(names).toEqual([...names].sort());
  });

  it('limit is capped at 200, bad numbers fall back, last page is partial', async () => {
    expect((await call(clientsR.GET, 'GET', '/api/clients?limit=99999')).body.pagination.limit).toBe(200);
    const bad = await call(clientsR.GET, 'GET', '/api/clients?page=-3&limit=abc');
    expect(bad.status).toBe(200);
    expect(bad.body.pagination.page).toBe(1);
    const last = await call(clientsR.GET, 'GET', '/api/clients?page=3&limit=50');
    expect(last.body.count).toBe(23);
  });

  it('unknown sort field is ignored instead of breaking', async () => {
    const res = await call(clientsR.GET, 'GET', '/api/clients?page=1&limit=5&sort=password');
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(5);
  });

  it('un-paginated lists are hard capped at 1000', async () => {
    await Client.insertMany(Array.from({ length: 1000 }, (_, i) => ({ name: `Bulk ${i}`, mobileNo: `9244${i}` })));
    const res = await call(clientsR.GET, 'GET', '/api/clients');
    expect(res.body.count).toBe(1000);
    await Client.deleteMany({ name: /^Bulk / });
  });
});

describe('search is injection safe', () => {
  it('"." is treated literally: Ali.Khan matches, AliXKhan does not', async () => {
    const res = await call(clientsR.GET, 'GET', '/api/clients?search=' + encodeURIComponent('Ali.Khan'));
    expect(res.body.data.map((c) => c.name)).toEqual(['Ali.Khan']);
  });
  it('regex metacharacters do not crash or match everything', async () => {
    for (const s of ['(', '[', '.*', '\\', '+++', '(?=x)']) {
      const res = await call(clientsR.GET, 'GET', '/api/clients?search=' + encodeURIComponent(s));
      expect(res.status, s).toBe(200);
      expect(res.body.count, s).toBe(0);
    }
  });
  it('tasks and inventory searches are safe too', async () => {
    expect((await call(tasksR.GET, 'GET', '/api/tasks?search=' + encodeURIComponent('(['))).status).toBe(200);
    expect((await call(inventoryR.GET, 'GET', '/api/inventory?search=' + encodeURIComponent('.*'))).body.count).toBe(0);
  });
});

describe('leads', () => {
  let town, areaDha, leadAli, leadSara, other;

  beforeAll(async () => {
    town = await Town.create({ townName: 'DHA' });
    areaDha = await Area.create({ state: 'Sindh', city: 'Karachi', town: town._id, areaName: 'Phase 8' });
    leadAli = await Lead.create({ client: clientAli._id, project: proj._id, source: 'Facebook Ads', priority: 'High', assignTo: staff._id, areaOfInterest: areaDha._id, status: 'Open' });
    leadSara = await Lead.create({ client: clientSara._id, project: proj._id, source: 'Phone', priority: 'Low', assignTo: admin._id, status: 'In Progress' });
    other = await Lead.create({ client: clientSara._id, source: 'Phone', priority: 'Low', status: 'Close Won', createdAt: new Date('2024-01-05') });
  });

  it('several leads without a leadNo can be saved (sparse unique index)', async () => {
    const indexes = await Lead.collection.indexes();
    const idx = indexes.find((i) => i.key.leadNo === 1);
    expect(idx.unique).toBe(true);
    expect(idx.sparse).toBe(true);
    expect(await Lead.countDocuments()).toBe(3);
  });

  it('lists leads with the same response shape', async () => {
    const res = await call(leadsR.GET, 'GET', '/api/leads');
    expect(res.body.count).toBe(3);
    const row = res.body.data.find((l) => l.name === 'Ali.Khan');
    expect(row).toMatchObject({ phone: '923111111111', status: 'Open', priority: 'High' });
    expect(row.areaName).toBe('Phase 8');
  });

  it('search finds by client name, phone, email, city and area (done in the database)', async () => {
    const q = async (s) => (await call(leadsR.GET, 'GET', '/api/leads?search=' + encodeURIComponent(s))).body.data.map((l) => l.name);
    expect(await q('sara')).toEqual(['Sara Ahmed', 'Sara Ahmed']);
    expect(await q('923111')).toEqual(['Ali.Khan']);
    expect(await q('ali@test')).toEqual(['Ali.Khan']);
    expect(await q('lahore')).toHaveLength(2);
    expect(await q('phase 8')).toEqual(['Ali.Khan']);
    expect(await q('.*')).toEqual([]);
    expect(await q('(')).toEqual([]);
  });

  it('filters: status, priority, source, assignTo, project, date range', async () => {
    const n = async (qs) => (await call(leadsR.GET, 'GET', '/api/leads?' + qs)).body.count;
    expect(await n('status=Open')).toBe(1);
    expect(await n('priority=Low')).toBe(2);
    expect(await n('source=Phone')).toBe(2);
    expect(await n(`assignTo=${staff._id}`)).toBe(1);
    expect(await n(`project=${proj._id}`)).toBe(2);
    expect(await n('from=2024-01-01&to=2024-01-31')).toBe(1);
  });

  it('bad filter ids give 400', async () => {
    expect((await call(leadsR.GET, 'GET', '/api/leads?assignTo=nope')).status).toBe(400);
    expect((await call(leadsR.GET, 'GET', '/api/leads?project=nope')).status).toBe(400);
    expect((await call(leadsR.GET, 'GET', '/api/leads?status=Whatever')).status).toBe(400);
  });

  it('pagination works on leads', async () => {
    const res = await call(leadsR.GET, 'GET', '/api/leads?page=1&limit=2');
    expect(res.body.count).toBe(2);
    expect(res.body.pagination).toEqual({ page: 1, limit: 2, total: 3, pages: 2 });
  });
});

describe('tasks pagination', () => {
  it('works and keeps the normalized shape', async () => {
    await Task.insertMany(Array.from({ length: 30 }, (_, i) => ({
      client: clientAli._id, dateTime: new Date(Date.now() + i * 3600000), taskStatus: i % 2 ? 'Completed' : 'In Progress', taskDescription: `Call ${i}`
    })));
    const res = await call(tasksR.GET, 'GET', '/api/tasks?page=2&limit=10');
    expect(res.body.count).toBe(10);
    expect(res.body.pagination.total).toBe(30);
    expect(res.body.data[0]).toHaveProperty('taskDescription');
    expect(res.body.data[0]).toHaveProperty('status');
    const done = await call(tasksR.GET, 'GET', '/api/tasks?status=Completed&page=1&limit=100');
    expect(done.body.pagination.total).toBe(15);
  });
});

describe('inventory', () => {
  it('a unit number is unique inside a project and block', async () => {
    await expect(Inventory.create({ project: proj._id, unitNo: 'A-101', salePrice: 5 })).rejects.toMatchObject({ code: 11000 });
    const otherProject = await Project.create({ name: 'Other' });
    await expect(Inventory.create({ project: otherProject._id, unitNo: 'A-101', salePrice: 5 })).resolves.toBeTruthy();
  });
  it('lists with pagination', async () => {
    const res = await call(inventoryR.GET, 'GET', '/api/inventory?page=1&limit=1');
    expect(res.body.count).toBe(1);
    expect(res.body.pagination.total).toBe(3);
  });
});

describe('bookings, payments and dashboard (aggregation)', () => {
  let b1, b2, bPending;

  beforeAll(async () => {
    b1 = await Booking.create({ client: clientAli._id, project: proj._id, inventory: unitA._id, actualPrice: 100, netSaleAmount: 100, status: 'Approved' });
    b2 = await Booking.create({ client: clientSara._id, project: proj._id, inventory: unitB._id, actualPrice: 260, netSaleAmount: 250, status: 'Approved' });
    bPending = await Booking.create({ client: clientSara._id, project: proj._id, inventory: unitB._id, actualPrice: 999, netSaleAmount: 999, status: 'Pending Approval' });
    await Payment.create({ receiptNumber: 'REC-1', booking: b1._id, client: clientAli._id, amount: 40, status: 'Confirmed' });
    await Payment.create({ receiptNumber: 'REC-2', booking: bPending._id, client: clientSara._id, amount: 10, status: 'Confirmed' });
    await Payment.create({ receiptNumber: 'REC-3', booking: b2._id, client: clientSara._id, amount: 5, status: 'Pending' });
  });

  it('dashboard totals are computed in the database and are correct', async () => {
    const res = await call(dashR.GET, 'GET', '/api/dashboard/stats');
    expect(res.status).toBe(200);
    const c = res.body.data.counts;
    expect(c.revenue).toBe(350);          // 100 + 250 (approved only)
    expect(c.bookingsCount).toBe(2);
    expect(c.receivedAmount).toBe(40);    // confirmed AND on an approved booking
    expect(c.clients).toBe(123);
    expect(c.leads).toBe(3);
    expect(c.inventory).toBe(3);
    expect(res.body.data.recentBookings.length).toBeLessThanOrEqual(5);
    expect(res.body.data.recentLeads[0]).toHaveProperty('name');
  });

  it('dashboard on an empty approved set returns zeros, not NaN', async () => {
    await Booking.updateMany({}, { $set: { status: 'Cancelled' } });
    const c = (await call(dashR.GET, 'GET', '/api/dashboard/stats')).body.data.counts;
    expect([c.revenue, c.bookingsCount, c.receivedAmount]).toEqual([0, 0, 0]);
    await Booking.updateMany({ _id: { $in: [b1._id, b2._id] } }, { $set: { status: 'Approved' } });
    await Booking.updateOne({ _id: bPending._id }, { $set: { status: 'Pending Approval' } });
  });

  it('bookings: search by client name / unit runs in the database, with pagination', async () => {
    const byClient = await call(bookingsR.GET, 'GET', '/api/bookings?search=sara');
    expect(byClient.body.count).toBe(2);
    const byUnit = await call(bookingsR.GET, 'GET', '/api/bookings?search=' + encodeURIComponent('A-101'));
    expect(byUnit.body.count).toBe(1);
    const page = await call(bookingsR.GET, 'GET', '/api/bookings?page=1&limit=2');
    expect(page.body.count).toBe(2);
    expect(page.body.pagination.total).toBe(3);
    expect((await call(bookingsR.GET, 'GET', '/api/bookings?search=' + encodeURIComponent('(['))).status).toBe(200);
  });

  it('bookings: status filter still works', async () => {
    expect((await call(bookingsR.GET, 'GET', '/api/bookings?status=Approved')).body.count).toBe(2);
    expect((await call(bookingsR.GET, 'GET', '/api/bookings?status=Pending Approval')).body.count).toBe(1);
  });

  it('payments: search by receipt number or client, with pagination', async () => {
    expect((await call(paymentsR.GET, 'GET', '/api/payments?search=REC-2')).body.count).toBe(1);
    expect((await call(paymentsR.GET, 'GET', '/api/payments?search=sara')).body.count).toBe(2);
    const page = await call(paymentsR.GET, 'GET', '/api/payments?page=1&limit=2');
    expect(page.body.pagination).toEqual({ page: 1, limit: 2, total: 3, pages: 2 });
    expect((await call(paymentsR.GET, 'GET', '/api/payments?booking=nope')).status).toBe(400);
  });
});
