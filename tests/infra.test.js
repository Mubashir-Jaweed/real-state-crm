import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  escapeRegex, parsePagination, paginationBody, parseSort, isValidObjectId,
  pick, toNumber, parseDateParam, parseJsonBody
} from '@/lib/api-utils';
import { makeReq } from './helpers/db';

const sp = (qs) => new URLSearchParams(qs);

describe('api-utils', () => {
  it('escapeRegex escapes every metacharacter', () => {
    const raw = '.*+?^${}()|[]\\';
    expect(new RegExp('^' + escapeRegex(raw) + '$').test(raw)).toBe(true);
    expect(escapeRegex(null)).toBe('');
  });

  it('parsePagination: opt-in, defaults, caps', () => {
    expect(parsePagination(sp(''))).toEqual({ paginated: false, page: 1, limit: 1000, skip: 0 });
    expect(parsePagination(sp('page=3&limit=20'))).toEqual({ paginated: true, page: 3, limit: 20, skip: 40 });
    expect(parsePagination(sp('page=2'))).toMatchObject({ paginated: true, limit: 50, skip: 50 });
    expect(parsePagination(sp('limit=100000')).limit).toBe(200);
    expect(parsePagination(sp('page=0&limit=0'))).toMatchObject({ page: 1, limit: 50 });
    expect(parsePagination(sp('page=x&limit=y'))).toMatchObject({ page: 1, limit: 50 });
    expect(parsePagination(sp(''), { hardCap: 500 }).limit).toBe(500);
  });

  it('paginationBody', () => {
    expect(paginationBody({ paginated: false }, null)).toEqual({});
    expect(paginationBody({ paginated: true, page: 2, limit: 10 }, 25)).toEqual({ pagination: { page: 2, limit: 10, total: 25, pages: 3 } });
    expect(paginationBody({ paginated: true, page: 1, limit: 10 }, 0).pagination.pages).toBe(1);
  });

  it('parseSort only accepts whitelisted fields', () => {
    expect(parseSort(sp('sort=name'), ['name'])).toEqual({ name: 1 });
    expect(parseSort(sp('sort=-name'), ['name'])).toEqual({ name: -1 });
    expect(parseSort(sp('sort=password'), ['name'], { x: 1 })).toEqual({ x: 1 });
    expect(parseSort(sp(''), ['name'])).toEqual({ createdAt: -1 });
  });

  it('isValidObjectId / pick / toNumber / parseDateParam', () => {
    expect(isValidObjectId('64b000000000000000000001')).toBe(true);
    for (const bad of ['xyz', '', null, undefined, 123, '64b00000000000000000000', { a: 1 }, ['64b000000000000000000001']]) {
      expect(isValidObjectId(bad)).toBe(false);
    }
    expect(pick({ a: 1, b: 2, c: undefined }, ['a', 'c', 'z'])).toEqual({ a: 1 });
    expect(pick(null, ['a'])).toEqual({});
    expect(toNumber('12')).toBe(12);
    expect(toNumber('x', 7)).toBe(7);
    expect(toNumber('', 3)).toBe(3);
    expect(parseDateParam('nope')).toBeNull();
    expect(parseDateParam('2024-01-31', true).toISOString()).toBe('2024-01-31T23:59:59.999Z');
  });

  it('parseJsonBody', async () => {
    expect((await parseJsonBody(makeReq('POST', '/x', { body: { a: 1 } }))).ok).toBe(true);
    const bad = await parseJsonBody(makeReq('POST', '/x', { body: '{bad' }));
    expect(bad.ok).toBe(false);
    expect(bad.response.status).toBe(400);
    expect((await parseJsonBody(makeReq('POST', '/x', { body: '[1,2]' }))).ok).toBe(false);
  });
});

describe('next.config.js', () => {
  it('hides x-powered-by and sets security headers on every path', async () => {
    const mod = await import('../next.config.js');
    const cfg = mod.default || mod;
    expect(cfg.poweredByHeader).toBe(false);
    const rules = await cfg.headers();
    const all = rules.find((r) => r.source === '/:path*');
    const map = Object.fromEntries(all.headers.map((h) => [h.key, h.value]));
    expect(map['X-Content-Type-Options']).toBe('nosniff');
    expect(map['X-Frame-Options']).toBe('DENY');
    expect(map['Referrer-Policy']).toBeTruthy();
    expect(map['Permissions-Policy']).toMatch(/camera=\(\)/);
  });
});

const send = vi.fn(async () => ({}));
vi.mock('@aws-sdk/client-s3', () => ({
  S3Client: class { send(cmd) { return send(cmd); } },
  PutObjectCommand: class { constructor(input) { this.input = input; } }
}));

describe('S3 upload validation', () => {
  beforeEach(() => {
    send.mockClear();
    process.env.S3_ENDPOINT = 'https://files.example.com';
    process.env.S3_BUCKET_NAME = 'bucket';
  });

  it('rejects dangerous or unknown mime types without calling S3', async () => {
    const { uploadFileToS3 } = await import('@/integrations/s3Service');
    for (const type of ['text/html', 'application/x-msdownload', 'image/svg+xml', 'application/javascript', '', undefined]) {
      const r = await uploadFileToS3(Buffer.from('x'), 'a.bin', type);
      expect(r.success, String(type)).toBe(false);
    }
    expect(send).not.toHaveBeenCalled();
  });

  it('rejects empty and oversized files', async () => {
    const { uploadFileToS3, MAX_UPLOAD_BYTES } = await import('@/integrations/s3Service');
    expect((await uploadFileToS3(Buffer.alloc(0), 'a.png', 'image/png')).success).toBe(false);
    const big = await uploadFileToS3(Buffer.alloc(MAX_UPLOAD_BYTES + 1), 'a.png', 'image/png');
    expect(big.success).toBe(false);
    expect(big.error).toMatch(/large/i);
    expect(send).not.toHaveBeenCalled();
  });

  it('stores a valid file under a random, sanitized key with the extension taken from the mime type', async () => {
    const { uploadFileToS3 } = await import('@/integrations/s3Service');
    const a = await uploadFileToS3(Buffer.from('png'), '../../etc/passwd evil.html', 'image/png');
    const b = await uploadFileToS3(Buffer.from('png'), '../../etc/passwd evil.html', 'image/png');
    expect(a.success).toBe(true);
    const keyA = send.mock.calls[0][0].input.Key;
    const keyB = send.mock.calls[1][0].input.Key;
    expect(keyA).toMatch(/^crm-uploads\/[0-9a-f-]{36}-[a-zA-Z0-9_-]+\.png$/);
    expect(keyA).not.toContain('..');
    expect(keyA).not.toContain(' ');
    expect(keyA).not.toBe(keyB);
    expect(send.mock.calls[0][0].input.ContentType).toBe('image/png');
    expect(a.fileUrl).toBe(`https://files.example.com/bucket/${keyA}`);
    expect(b.success).toBe(true);
  });

  it('accepts pdf and audio recordings', async () => {
    const { uploadFileToS3 } = await import('@/integrations/s3Service');
    expect((await uploadFileToS3(Buffer.from('p'), 'r.pdf', 'application/pdf')).success).toBe(true);
    expect((await uploadFileToS3(Buffer.from('a'), 'call.mp3', 'audio/mpeg')).success).toBe(true);
  });
});
