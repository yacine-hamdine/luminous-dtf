import 'dotenv/config';
import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { prisma } from '../src/lib/prisma.js';
import { api, startServer, type TestContext } from './helpers.js';

let ctx: TestContext;
const PASSWORD = 'correct-horse-battery';

before(async () => {
  ctx = await startServer();
});

after(async () => {
  await ctx.close();
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.admin.deleteMany();
});

describe('Admin authentication', () => {
  it('throttles repeated failed logins', async () => {
    const email = 'brute@test.local';
    await prisma.admin.create({
      data: { email, passwordHash: await bcrypt.hash(PASSWORD, 10) },
    });

    const statuses: number[] = [];
    for (let i = 0; i < 14; i++) {
      const res = await api(ctx.baseUrl, '/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password: `wrong-${i}` }),
      });
      statuses.push(res.status);
    }

    assert.ok(
      statuses.includes(429),
      `expected a 429 once the limit is hit, got: ${statuses.join(',')}`
    );
  });

  it('rejects a token signed with a different secret', async () => {
    const jwt = await import('jsonwebtoken');
    const forged = jwt.default.sign({ id: 'x', email: 'x@test.local' }, 'not-the-real-secret', {
      algorithm: 'HS256',
      issuer: 'luminous-dtf',
    });

    const res = await api(ctx.baseUrl, '/admin/orders', {
      headers: { Authorization: `Bearer ${forged}` },
    });

    assert.equal(res.status, 401);
  });

  it('rejects an unsigned (alg: none) token', async () => {
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({ id: 'x', email: 'x@test.local', iss: 'luminous-dtf' })
    ).toString('base64url');

    const res = await api(ctx.baseUrl, '/admin/orders', {
      headers: { Authorization: `Bearer ${header}.${payload}.` },
    });

    assert.equal(res.status, 401);
  });

  it('requires authentication on every admin route', async () => {
    for (const path of ['/admin/orders', '/admin/garments', '/admin/dtf-rolls']) {
      const res = await api(ctx.baseUrl, path);
      assert.equal(res.status, 401, `${path} must require auth`);
    }
  });

  it('does not reveal whether an email exists', async () => {
    await prisma.admin.create({
      data: { email: 'known@test.local', passwordHash: await bcrypt.hash(PASSWORD, 10) },
    });

    const known = await api<{ error: string }>(ctx.baseUrl, '/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'known@test.local', password: 'wrong' }),
    });
    const unknown = await api<{ error: string }>(ctx.baseUrl, '/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'unknown@test.local', password: 'wrong' }),
    });

    assert.equal(known.status, unknown.status);
    assert.equal(known.body.error, unknown.body.error);
  });
});

describe('Write routes are protected', () => {
  it('rejects unauthenticated mutations', async () => {
    const cases: [string, string][] = [
      ['POST', '/garments'],
      ['PATCH', '/garments/some-id'],
      ['DELETE', '/garments/some-id'],
      ['POST', '/dtf-rolls'],
      ['PATCH', '/dtf-rolls/some-id'],
      ['DELETE', '/dtf-rolls/some-id'],
      ['PATCH', '/garment-variants/some-id'],
      ['DELETE', '/garment-variants/some-id'],
    ];

    for (const [method, path] of cases) {
      const res = await api(ctx.baseUrl, path, { method, body: JSON.stringify({}) });
      assert.equal(res.status, 401, `${method} ${path} must require auth`);
    }
  });
});
