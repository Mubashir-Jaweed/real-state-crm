import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(root, p));

function walk(dir, out = []) {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return out;
  for (const name of fs.readdirSync(full)) {
    if (['node_modules', '.next', '.git'].includes(name)) continue;
    const rel = path.join(dir, name);
    const st = fs.statSync(path.join(root, rel));
    if (st.isDirectory()) walk(rel, out);
    else if (/\.(js|jsx)$/.test(name)) out.push(rel);
  }
  return out;
}

describe('Task 1: config', () => {
  const pkg = JSON.parse(read('package.json'));

  it('next/react/react-dom are pinned (no latest, no ranges)', () => {
    for (const k of ['next', 'react', 'react-dom']) {
      expect(pkg.dependencies[k], `${k} version`).toMatch(/^\d+\.\d+\.\d+/);
    }
  });

  it('pinned versions match package-lock', () => {
    if (!exists('package-lock.json')) return;
    const lock = JSON.parse(read('package-lock.json'));
    if (!lock.packages) return;
    for (const k of ['next', 'react', 'react-dom']) {
      const locked = lock.packages[`node_modules/${k}`]?.version;
      expect(locked, `${k} in lock`).toBeTruthy();
      expect(pkg.dependencies[k], `${k} pkg vs lock`).toBe(locked);
    }
  });

  it('zod is a dependency; vitest and mongodb-memory-server are devDependencies', () => {
    expect(pkg.dependencies.zod).toBeTruthy();
    expect(pkg.devDependencies.vitest).toBeTruthy();
    expect(pkg.devDependencies['mongodb-memory-server']).toBeTruthy();
  });

  it('test scripts and engines exist', () => {
    expect(pkg.scripts.test).toMatch(/vitest/);
    expect(pkg.scripts['test:watch']).toMatch(/vitest/);
    expect(pkg.engines?.node).toBeTruthy();
  });

  it('.gitignore ignores node_modules, .env and .next', () => {
    const g = read('.gitignore');
    expect(g).toMatch(/node_modules/);
    expect(g).toMatch(/\.env/);
    expect(g).toMatch(/\.next/);
  });

  it('.env.example documents every process.env variable used in the code', () => {
    const example = read('.env.example');
    const files = [
      ...walk('app'), ...walk('lib'), ...walk('integrations'),
      ...walk('models'), ...walk('components'), ...walk('context'),
      ...(exists('middleware.js') ? ['middleware.js'] : [])
    ];
    const ignore = new Set(['NODE_ENV', 'NEXT_RUNTIME']);
    const used = new Set();
    for (const f of files) {
      for (const m of read(f).matchAll(/process\.env\.([A-Z0-9_]+)/g)) {
        if (!ignore.has(m[1])) used.add(m[1]);
      }
    }
    const missing = [...used].filter((v) => !new RegExp(`^\\s*#?\\s*${v}\\s*=`, 'm').test(example));
    expect(missing, `missing in .env.example: ${missing.join(', ')}`).toEqual([]);
    expect(example).toMatch(/BASE_DOMAIN/);
    expect(example).toMatch(/ROOT_ADMIN_HOST/);
  });

  it('vitest config + setup exist', () => {
    expect(exists('vitest.config.js')).toBe(true);
    expect(exists('tests/setup.js')).toBe(true);
    expect(read('vitest.config.js')).toMatch(/tests\/\*\*\/\*\.test\.js/);
  });
});

describe('Task 2: cleanup', () => {
  it('duplicate files are deleted', () => {
    expect(exists('middleware/auth.js')).toBe(false);
    expect(exists('app/api/seed/route.js')).toBe(false);
    expect(exists('app/api/auth/seed/route.js')).toBe(true);
  });

  it("middleware.js no longer lists '/api/seed' as public", () => {
    expect(read('middleware.js')).not.toMatch(/['"]\/api\/seed['"]/);
  });

  it('nothing imports the deleted middleware/auth or calls /api/seed', () => {
    const files = [...walk('app'), ...walk('lib'), ...walk('components'), ...walk('context'), ...walk('integrations')];
    const imp = files.filter((f) => /from\s+['"](@\/)?middleware\/auth['"]/.test(read(f)));
    const call = files.filter((f) => /['"`]\/api\/seed['"`]/.test(read(f)));
    expect(imp).toEqual([]);
    expect(call).toEqual([]);
  });
});

describe('Task 3: files', () => {
  it('User model has tokenVersion', () => {
    expect(read('models/User.js')).toMatch(/tokenVersion/);
  });
  it('login route puts tokenVersion in the JWT', () => {
    expect(read('app/api/auth/login/route.js')).toMatch(/tokenVersion/);
  });
  it('lib/guard.js exports withAuth and hasRole', () => {
    const g = read('lib/guard.js');
    expect(g).toMatch(/export\s+(async\s+)?function\s+withAuth|export\s+const\s+withAuth|export\s*\{[^}]*withAuth/);
    expect(g).toMatch(/hasRole/);
  });
});
