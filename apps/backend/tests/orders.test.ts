import 'dotenv/config';
import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../src/lib/prisma.js';
import { api, startServer, type TestContext } from './helpers.js';

const MEDIA = process.env.R2_PUBLIC_URL ?? 'https://cdn.example.com';

let ctx: TestContext;
let variantId: string;
let rollId: string;
let garmentId: string;

function orderPayload(items: unknown[]): Record<string, unknown> {
  return {
    customerName: 'Test Customer',
    phone: '0551234567',
    wilaya: 'Alger',
    commune: 'Bir Mourad Rais',
    address: '12 Rue des Tests',
    items,
  };
}

function garmentItem(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    type: 'garment',
    garmentColorVariantId: variantId,
    size: 'M',
    quantity: 1,
    designImageUrl: `${MEDIA}/uploads/design.png`,
    previewImageUrl: `${MEDIA}/uploads/preview.png`,
    designTransform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
    ...overrides,
  };
}

before(async () => {
  ctx = await startServer();
});

after(async () => {
  await ctx.close();
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.garmentColorVariant.deleteMany();
  await prisma.garment.deleteMany();
  await prisma.dTFRoll.deleteMany();

  const garment = await prisma.garment.create({
    data: {
      name: 'Test Tee',
      type: 't-shirt',
      basePrice: 2000,
      sizes: ['S', 'M', 'L'],
      variants: {
        create: {
          colorName: 'Black',
          colorHex: '#000000',
          mockupImageUrl: `${MEDIA}/uploads/mockup.png`,
          printArea: { x: 150, y: 200, width: 300, height: 350 },
          stock: 10,
        },
      },
    },
    include: { variants: true },
  });
  garmentId = garment.id;
  variantId = garment.variants[0].id;

  const roll = await prisma.dTFRoll.create({
    data: { name: 'Test Roll', widthCm: 30, pricePerMeter: 500, stockMeters: 20 },
  });
  rollId = roll.id;
});

describe('POST /orders — stock enforcement', () => {
  it('rejects an order exceeding available stock', async () => {
    const res = await api(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([garmentItem({ quantity: 11 })])),
    });

    assert.equal(res.status, 409);
    const variant = await prisma.garmentColorVariant.findUniqueOrThrow({ where: { id: variantId } });
    assert.equal(variant.stock, 10, 'stock must be untouched when the order is rejected');
  });

  it('decrements stock when an order succeeds', async () => {
    const res = await api(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([garmentItem({ quantity: 3 })])),
    });

    assert.equal(res.status, 201);
    const variant = await prisma.garmentColorVariant.findUniqueOrThrow({ where: { id: variantId } });
    assert.equal(variant.stock, 7);
  });

  it('sums quantities across duplicate lines for the same variant', async () => {
    // 6 + 6 = 12 > 10, even though neither line alone exceeds stock.
    const res = await api(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([garmentItem({ quantity: 6 }), garmentItem({ quantity: 6 })])),
    });

    assert.equal(res.status, 409);
    const variant = await prisma.garmentColorVariant.findUniqueOrThrow({ where: { id: variantId } });
    assert.equal(variant.stock, 10);
  });

  it('decrements roll stock in meters', async () => {
    const res = await api(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([{ type: 'dtf_roll', dtfRollId: rollId, meters: 2.5 }])),
    });

    assert.equal(res.status, 201);
    const roll = await prisma.dTFRoll.findUniqueOrThrow({ where: { id: rollId } });
    assert.equal(roll.stockMeters, 17.5);
  });

  it('does not oversell under concurrent orders', async () => {
    // 10 in stock, 10 simultaneous orders of 2 => at most 5 can succeed.
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        api(ctx.baseUrl, '/orders', {
          method: 'POST',
          body: JSON.stringify(orderPayload([garmentItem({ quantity: 2 })])),
        })
      )
    );

    const created = results.filter((r) => r.status === 201).length;
    const variant = await prisma.garmentColorVariant.findUniqueOrThrow({ where: { id: variantId } });

    assert.equal(created, 5, `expected exactly 5 successful orders, got ${created}`);
    assert.equal(variant.stock, 0);
    assert.ok(variant.stock >= 0, 'stock must never go negative');
  });
});

describe('POST /orders — input validation', () => {
  it('rejects a size the garment does not offer', async () => {
    const res = await api<{ error: string }>(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([garmentItem({ size: 'NOT-A-SIZE' })])),
    });

    assert.equal(res.status, 400);
    assert.match(res.body.error, /size/i);
  });

  it('rejects a javascript: design URL', async () => {
    const res = await api(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([garmentItem({ designImageUrl: 'javascript:alert(1)' })])),
    });

    assert.equal(res.status, 400);
  });

  it('rejects an off-origin image URL', async () => {
    const res = await api(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([garmentItem({ designImageUrl: 'https://evil.example/x.png' })])),
    });

    assert.equal(res.status, 400);
  });

  it('rejects a quantity that would overflow the price column', async () => {
    const res = await api(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([garmentItem({ quantity: 5_000_000 })])),
    });

    assert.equal(res.status, 400, 'must be a validation error, not a 500');
  });

  it('rejects an unknown wilaya-free payload with no items', async () => {
    const res = await api(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([])),
    });

    assert.equal(res.status, 400);
  });
});

describe('Order status transitions', () => {
  async function adminToken(): Promise<string> {
    const email = `admin-${Date.now()}@test.local`;
    const bcrypt = await import('bcrypt');
    await prisma.admin.create({
      data: { email, passwordHash: await bcrypt.default.hash('correct-horse-battery', 10) },
    });
    const res = await api<{ token: string }>(ctx.baseUrl, '/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: 'correct-horse-battery' }),
    });
    assert.equal(res.status, 200);
    return res.body.token;
  }

  it('returns stock to inventory when an order is cancelled', async () => {
    const created = await api<{ id: string }>(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([garmentItem({ quantity: 4 })])),
    });
    assert.equal(created.status, 201);

    let variant = await prisma.garmentColorVariant.findUniqueOrThrow({ where: { id: variantId } });
    assert.equal(variant.stock, 6);

    const token = await adminToken();
    const res = await api(ctx.baseUrl, `/admin/orders/${created.body.id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'cancelled' }),
    });

    assert.equal(res.status, 200);
    variant = await prisma.garmentColorVariant.findUniqueOrThrow({ where: { id: variantId } });
    assert.equal(variant.stock, 10, 'cancelling must restock');
  });
});

describe('Error contract', () => {
  it('returns JSON for unknown API routes', async () => {
    const res = await api<{ error: string }>(ctx.baseUrl, '/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(typeof res.body.error, 'string');
  });

  it('does not leak internal paths in error messages', async () => {
    const res = await api<{ error: string }>(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([garmentItem({ quantity: 5_000_000 })])),
    });

    assert.ok(!/\/Users\/|prisma\.|invocation/i.test(res.body.error), `leaked internals: ${res.body.error}`);
  });
});

describe('Admin garment deletion preserves order history', () => {
  it('deactivates rather than deletes a garment that has been ordered', async () => {
    const created = await api(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([garmentItem({ quantity: 1 })])),
    });
    assert.equal(created.status, 201);

    const bcrypt = await import('bcrypt');
    const email = `admin-del-${Date.now()}@test.local`;
    await prisma.admin.create({
      data: { email, passwordHash: await bcrypt.default.hash('correct-horse-battery', 10) },
    });
    const login = await api<{ token: string }>(ctx.baseUrl, '/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: 'correct-horse-battery' }),
    });

    const res = await api(ctx.baseUrl, `/garments/${garmentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${login.body.token}` },
    });

    assert.equal(res.status, 200);
    const garment = await prisma.garment.findUnique({ where: { id: garmentId } });
    assert.ok(garment, 'garment must still exist');
    assert.equal(garment.active, false);

    const item = await prisma.orderItem.findFirst();
    assert.ok(item?.garmentColorVariantId, 'order item must keep its variant reference');
  });
});

describe('Variant ordering is deterministic', () => {
  it('keeps variant order stable after a stock-changing order', async () => {
    // Postgres relocates updated rows, so without an explicit ORDER BY the
    // storefront's default colour (variants[0]) changed after every order.
    await prisma.garmentColorVariant.createMany({
      data: [
        {
          garmentId,
          colorName: 'Aqua',
          colorHex: '#00ffff',
          mockupImageUrl: `${MEDIA}/uploads/aqua.png`,
          printArea: { x: 1, y: 1, width: 10, height: 10 },
          stock: 5,
        },
        {
          garmentId,
          colorName: 'Zinc',
          colorHex: '#71717a',
          mockupImageUrl: `${MEDIA}/uploads/zinc.png`,
          printArea: { x: 1, y: 1, width: 10, height: 10 },
          stock: 5,
        },
      ],
    });

    const before = await api<{ variants: { colorName: string }[] }>(
      ctx.baseUrl,
      `/garments/${garmentId}`
    );
    const orderBefore = before.body.variants.map((v) => v.colorName);
    assert.deepEqual(orderBefore, [...orderBefore].sort(), 'variants must come back sorted');

    const placed = await api(ctx.baseUrl, '/orders', {
      method: 'POST',
      body: JSON.stringify(orderPayload([garmentItem({ quantity: 1 })])),
    });
    assert.equal(placed.status, 201);

    const after = await api<{ variants: { colorName: string }[] }>(
      ctx.baseUrl,
      `/garments/${garmentId}`
    );
    assert.deepEqual(
      after.body.variants.map((v) => v.colorName),
      orderBefore,
      'variant order must not change when stock is decremented'
    );
  });
});
