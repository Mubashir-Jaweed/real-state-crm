import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
});

afterAll(async () => {
  const mongoose = (await import('mongoose')).default;
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Task 2: lib/db.js', () => {
  it('importing does not throw when MONGODB_URI is missing', async () => {
    delete process.env.MONGODB_URI;
    delete global.mongoose;
    vi.resetModules();
    await expect(import('@/lib/db')).resolves.toBeTruthy();
  });

  it('connectDB rejects when MONGODB_URI is missing, then recovers on retry', async () => {
    delete process.env.MONGODB_URI;
    delete global.mongoose;
    vi.resetModules();
    const { default: connectDB } = await import('@/lib/db');

    await expect(connectDB()).rejects.toThrow(/MONGODB_URI/i);

    process.env.MONGODB_URI = mongod.getUri('db_retry_test');
    const conn = await connectDB();
    expect(conn).toBeTruthy();
  });

  it('connectDB reuses the same connection on repeated calls', async () => {
    process.env.MONGODB_URI = mongod.getUri('db_retry_test');
    const { default: connectDB } = await import('@/lib/db');
    const a = await connectDB();
    const b = await connectDB();
    expect(a).toBe(b);
  });
});
