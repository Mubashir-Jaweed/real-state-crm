import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { POLICY, PUBLIC } from '@/lib/policy';
import { makeReq, ctx } from './helpers/db';

const apiRoot = path.join(process.cwd(), 'app', 'api');
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

function routeFiles(dir = apiRoot, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) routeFiles(full, out);
    else if (name === 'route.js') out.push(full);
  }
  return out;
}

const routes = routeFiles().map((file) => {
  const key = path.relative(apiRoot, path.dirname(file)).split(path.sep).join('/');
  const urlPath = '/api' + (key ? '/' + key : '');
  return { file, key, url: urlPath.replace('[id]', '64b000000000000000000001') };
});

describe('policy table covers every API route', () => {
  it('finds the routes', () => {
    expect(routes.length).toBeGreaterThanOrEqual(30);
  });

  for (const r of routes) {
    it(`/api/${r.key} - every exported method has a policy and unknown policies do not exist`, async () => {
      const mod = await import(/* @vite-ignore */ r.file);
      const exported = METHODS.filter((m) => typeof mod[m] === 'function');
      expect(exported.length, 'route exports no handler').toBeGreaterThan(0);
      const policy = POLICY[r.key] || {};
      expect(Object.keys(policy).sort(), `policy methods for ${r.key}`).toEqual(exported.sort());
    });
  }

  it('policy table has no stale entries', () => {
    const keys = new Set(routes.map((r) => r.key));
    const stale = Object.keys(POLICY).filter((k) => !keys.has(k));
    expect(stale).toEqual([]);
  });
});

describe('no token => 401 on every protected handler', () => {
  for (const r of routes) {
    for (const method of METHODS) {
      const rule = POLICY[r.key]?.[method];
      if (!rule || rule === PUBLIC) continue;
      it(`${method} /api/${r.key}`, async () => {
        const mod = await import(/* @vite-ignore */ r.file);
        const body = method === 'GET' || method === 'DELETE' ? undefined : {};
        const res = await mod[method](makeReq(method, r.url, { body }), ctx({ id: '64b000000000000000000001' }));
        expect(res.status).toBe(401);
        expect((await res.json()).success).toBe(false);
      });
    }
  }
});

describe('public routes stay public', () => {
  it('only the expected endpoints are public', () => {
    const publicOnes = [];
    for (const [key, methods] of Object.entries(POLICY)) {
      for (const [m, rule] of Object.entries(methods)) if (rule === PUBLIC) publicOnes.push(`${m} ${key}`);
    }
    expect(publicOnes.sort()).toEqual(
      ['GET ', 'GET auth/seed', 'GET config/public', 'POST auth/login', 'POST auth/logout', 'POST auth/seed'].sort()
    );
  });
});
