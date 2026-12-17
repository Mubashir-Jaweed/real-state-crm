import mongoose from 'mongoose';
import { NextResponse } from 'next/server';

export const ok = (body = {}, status = 200) =>
  NextResponse.json({ success: true, ...body }, { status });

export const fail = (message, status = 400, extra = {}) =>
  NextResponse.json({ success: false, message, ...extra }, { status });

export function escapeRegex(value) {
  return String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isValidObjectId(value) {
  if (value instanceof mongoose.Types.ObjectId) return true;
  return typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value);
}

export function toNumber(value, fallback = 0) {
  if (value === '' || value === null || value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function pick(obj, keys) {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  for (const k of keys) {
    if (Object.prototype.hasOwnProperty.call(obj, k) && obj[k] !== undefined) out[k] = obj[k];
  }
  return out;
}

// Returns { ok:true, body } or { ok:false, response } so callers can early-return a 400.
export async function parseJsonBody(req) {
  try {
    const body = await req.json();
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      return { ok: false, response: fail('Request body must be a JSON object.', 400) };
    }
    return { ok: true, body };
  } catch {
    return { ok: false, response: fail('Invalid or missing JSON body.', 400) };
  }
}

/**
 * Pagination is opt-in: when neither "page" nor "limit" is sent the list behaves
 * as before but is hard capped (default 1000) so a huge collection cannot be dumped.
 */
export function parsePagination(searchParams, opts = {}) {
  const { defaultLimit = 50, maxLimit = 200, hardCap = 1000 } = opts;
  const hasPage = searchParams.has('page');
  const hasLimit = searchParams.has('limit');
  const paginated = hasPage || hasLimit;

  if (!paginated) {
    return { paginated: false, page: 1, limit: hardCap, skip: 0 };
  }

  let page = parseInt(searchParams.get('page') || '1', 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  let limit = parseInt(searchParams.get('limit') || String(defaultLimit), 10);
  if (!Number.isFinite(limit) || limit < 1) limit = defaultLimit;
  if (limit > maxLimit) limit = maxLimit;

  return { paginated: true, page, limit, skip: (page - 1) * limit };
}

export function paginationBody(pg, total) {
  if (!pg.paginated) return {};
  return {
    pagination: {
      page: pg.page,
      limit: pg.limit,
      total,
      pages: Math.max(1, Math.ceil(total / pg.limit))
    }
  };
}

/**
 * sort=-createdAt or sort=name . Only whitelisted fields are accepted.
 */
export function parseSort(searchParams, allowed, fallback = { createdAt: -1 }) {
  const raw = searchParams.get('sort');
  if (!raw) return fallback;
  const desc = raw.startsWith('-');
  const field = desc ? raw.slice(1) : raw;
  if (!allowed.includes(field)) return fallback;
  return { [field]: desc ? -1 : 1 };
}

export function parseDateParam(value, endOfDay = false) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(String(value))) d.setUTCHours(23, 59, 59, 999);
  return d;
}
