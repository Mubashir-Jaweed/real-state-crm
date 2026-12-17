import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import LoginAttempt from '@/models/LoginAttempt';

export const MAX_ATTEMPTS = 5;
export const LOCK_MS = 15 * 60 * 1000;

let dummyHash = null;
// A real bcrypt hash used when the email does not exist, so response time looks the same.
export function getDummyHash() {
  if (!dummyHash) dummyHash = bcrypt.hashSync('not-a-real-password', 10);
  return dummyHash;
}

export function clientIp(req) {
  const fwd = req.headers?.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers?.get('x-real-ip') || 'unknown';
}

export function attemptKey(email, req) {
  return crypto.createHash('sha256').update(`${email}|${clientIp(req)}`).digest('hex');
}

/** Milliseconds left on a lock, or 0 when not locked. */
export async function getLockRemainingMs(key) {
  const doc = await LoginAttempt.findOne({ key }).lean();
  if (!doc || !doc.lockUntil) return 0;
  const remaining = new Date(doc.lockUntil).getTime() - Date.now();
  if (remaining > 0) return remaining;
  await LoginAttempt.deleteOne({ key }); // lock is over: start counting from zero
  return 0;
}

export async function registerFailure(key) {
  const doc = await LoginAttempt.findOneAndUpdate(
    { key },
    {
      $inc: { count: 1 },
      $set: { expiresAt: new Date(Date.now() + LOCK_MS) }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  if (doc.count >= MAX_ATTEMPTS && !doc.lockUntil) {
    await LoginAttempt.updateOne({ key }, { $set: { lockUntil: new Date(Date.now() + LOCK_MS) } });
  }
  return doc.count;
}

export async function clearAttempts(key) {
  await LoginAttempt.deleteOne({ key });
}
