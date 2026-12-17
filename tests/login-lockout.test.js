import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import { startDb, stopDb, seedRoles, makeUser, makeReq, PASSWORD } from './helpers/db';

let h, roles, POST, LoginAttempt, ipCounter = 0;

const login = (email, password, ip) =>
  POST(makeReq('POST', '/api/auth/login', { body: { email, password }, headers: { 'x-forwarded-for': ip } }));
const freshIp = () => `10.0.0.${++ipCounter}`;

beforeAll(async () => {
  h = await startDb('crm_login_test');
  roles = await seedRoles();
  ({ POST } = await import('@/app/api/auth/login/route'));
  LoginAttempt = (await import('@/models/LoginAttempt')).default;
  await makeUser(roles.staff, { email: 'lock@test.com' });
  await makeUser(roles.staff, { email: 'other@test.com' });
  await makeUser(roles.staff, { email: 'off@test.com', status: 'Disabled' });
});
afterAll(() => stopDb(h));

describe('login basics', () => {
  it('rejects invalid JSON with 400', async () => {
    const res = await POST(makeReq('POST', '/api/auth/login', { body: '{not json', headers: { 'x-forwarded-for': freshIp() } }));
    expect(res.status).toBe(400);
  });

  it('requires email and password', async () => {
    expect((await login('', '', freshIp())).status).toBe(400);
  });

  it('non-string email/password do not crash (NoSQL injection attempt)', async () => {
    const res = await POST(makeReq('POST', '/api/auth/login', {
      body: { email: { $ne: null }, password: { $ne: null } },
      headers: { 'x-forwarded-for': freshIp() }
    }));
    expect(res.status).toBe(400);
  });

  it('good login works and sets an httpOnly cookie', async () => {
    const res = await login('lock@test.com', PASSWORD, freshIp());
    expect(res.status).toBe(200);
    expect(res.cookies.get('token')?.httpOnly).toBe(true);
  });

  it('disabled account with correct password gets 403', async () => {
    expect((await login('off@test.com', PASSWORD, freshIp())).status).toBe(403);
  });

  it('wrong password and unknown email return the same message', async () => {
    const a = await (await login('lock@test.com', 'wrong', freshIp())).json();
    const b = await (await login('nobody@test.com', 'wrong', freshIp())).json();
    expect(a.message).toBe(b.message);
  });

  it('runs bcrypt compare even when the email does not exist', async () => {
    const spy = vi.spyOn(bcrypt, 'compare');
    await login('ghost@test.com', 'whatever', freshIp());
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});

describe('lockout after 5 failures', () => {
  it('locks on the 6th attempt even with the CORRECT password, with Retry-After', async () => {
    const ip = freshIp();
    for (let i = 0; i < 5; i++) {
      expect((await login('lock@test.com', 'bad-' + i, ip)).status).toBe(401);
    }
    const res = await login('lock@test.com', PASSWORD, ip);
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
    expect((await res.json()).message).toMatch(/too many/i);
  });

  it('an unknown email is locked the same way (no account enumeration)', async () => {
    const ip = freshIp();
    for (let i = 0; i < 5; i++) await login('phantom@test.com', 'x' + i, ip);
    expect((await login('phantom@test.com', 'x', ip)).status).toBe(429);
  });

  it('other emails and other IPs are not affected', async () => {
    const ip = freshIp();
    for (let i = 0; i < 5; i++) await login('other@test.com', 'bad' + i, ip);
    expect((await login('other@test.com', PASSWORD, ip)).status).toBe(429);
    expect((await login('other@test.com', PASSWORD, freshIp())).status).toBe(200);
    expect((await login('lock@test.com', PASSWORD, freshIp())).status).toBe(200);
  });

  it('a successful login resets the counter', async () => {
    const ip = freshIp();
    for (let i = 0; i < 3; i++) await login('lock@test.com', 'bad' + i, ip);
    expect((await login('lock@test.com', PASSWORD, ip)).status).toBe(200);
    for (let i = 0; i < 4; i++) expect((await login('lock@test.com', 'bad' + i, ip)).status).toBe(401);
    expect((await login('lock@test.com', PASSWORD, ip)).status).toBe(200);
  });

  it('the lock ends once lockUntil has passed', async () => {
    const ip = freshIp();
    for (let i = 0; i < 5; i++) await login('lock@test.com', 'bad' + i, ip);
    expect((await login('lock@test.com', PASSWORD, ip)).status).toBe(429);
    await LoginAttempt.updateMany({ lockUntil: { $ne: null } }, { $set: { lockUntil: new Date(Date.now() - 1000) } });
    expect((await login('lock@test.com', PASSWORD, ip)).status).toBe(200);
    expect(await LoginAttempt.countDocuments({ lockUntil: { $ne: null } })).toBeLessThan(10);
  });

  it('attempt documents carry a TTL so they clean themselves up', async () => {
    const indexes = await LoginAttempt.collection.indexes();
    const ttl = indexes.find((i) => i.key.expiresAt === 1);
    expect(ttl?.expireAfterSeconds).toBe(0);
  });
});
