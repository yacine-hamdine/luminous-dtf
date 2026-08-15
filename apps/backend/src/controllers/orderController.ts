import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { Prisma } from '../generated/prisma/client.js';
import {
  createOrderSchema,
  updateOrderStatusSchema,
  orderStatusSchema,
  MAX_ORDER_TOTAL,
} from '../validation/orderSchemas.js';
import { orderNotificationInclude, sendOrderNotification } from '../lib/sendOrderNotification.js';
import { badRequest, conflict, HttpError } from '../lib/httpError.js';

function isNotFound(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2025';
}

/** Meters are stored as Float; round to avoid 0.1+0.2 style drift accumulating into stock. */
function roundMeters(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }

    const { customerName, phone, wilaya, commune, address, notes, items } = parsed.data;

    // Aggregate per product first: the same variant may appear on several lines,
    // and stock must be checked against the combined quantity, not each line.
    const quantityByVariant = new Map<string, number>();
    const metersByRoll = new Map<string, number>();
    for (const item of items) {
      if (item.type === 'garment') {
        quantityByVariant.set(
          item.garmentColorVariantId,
          (quantityByVariant.get(item.garmentColorVariantId) ?? 0) + item.quantity
        );
      } else {
        metersByRoll.set(item.dtfRollId, roundMeters((metersByRoll.get(item.dtfRollId) ?? 0) + item.meters));
      }
    }

    const [variants, rolls] = await Promise.all([
      prisma.garmentColorVariant.findMany({
        where: { id: { in: [...quantityByVariant.keys()] }, garment: { is: { active: true } } },
        include: { garment: true },
      }),
      prisma.dTFRoll.findMany({
        where: { id: { in: [...metersByRoll.keys()] }, active: true },
      }),
    ]);

    const variantMap = new Map(variants.map((v) => [v.id, v]));
    const rollMap = new Map(rolls.map((r) => [r.id, r]));

    for (const item of items) {
      const available =
        item.type === 'garment'
          ? variantMap.has(item.garmentColorVariantId)
          : rollMap.has(item.dtfRollId);
      if (!available) {
        throw badRequest('Some items are no longer available');
      }
    }

    // Sizes come from the client; without this check any string was persisted
    // onto the order and shipped to the workshop as-is.
    for (const item of items) {
      if (item.type !== 'garment') continue;
      const variant = variantMap.get(item.garmentColorVariantId)!;
      if (!variant.garment.sizes.includes(item.size)) {
        throw badRequest(`Size "${item.size}" is not available for ${variant.garment.name}`);
      }
    }

    // Pre-flight stock check so the common case returns a helpful message.
    // The authoritative check is the guarded updateMany inside the transaction.
    for (const [variantId, quantity] of quantityByVariant) {
      const variant = variantMap.get(variantId)!;
      if (variant.stock < quantity) {
        throw conflict(
          `Only ${variant.stock} left of ${variant.garment.name} (${variant.colorName})`
        );
      }
    }
    for (const [rollId, meters] of metersByRoll) {
      const roll = rollMap.get(rollId)!;
      if (roll.stockMeters < meters) {
        throw conflict(`Only ${roll.stockMeters} m left of ${roll.name}`);
      }
    }

    let totalPrice = 0;
    const itemData: Prisma.OrderItemCreateWithoutOrderInput[] = items.map((item) => {
      if (item.type === 'garment') {
        const variant = variantMap.get(item.garmentColorVariantId)!;
        const unitPrice = variant.garment.basePrice;
        totalPrice += unitPrice * item.quantity;
        return {
          type: 'garment',
          garmentColorVariantId: item.garmentColorVariantId,
          size: item.size,
          quantity: item.quantity,
          unitPrice,
          designImageUrl: item.designImageUrl,
          previewImageUrl: item.previewImageUrl,
          designTransform: item.designTransform as Prisma.InputJsonValue,
        };
      }

      const roll = rollMap.get(item.dtfRollId)!;
      const unitPrice = roll.pricePerMeter;
      totalPrice += Math.round(unitPrice * item.meters);
      return {
        type: 'dtf_roll',
        dtfRollId: item.dtfRollId,
        meters: item.meters,
        quantity: 1,
        unitPrice,
      };
    });

    // Order.totalPrice is a Postgres INTEGER; exceeding it used to surface as an
    // unhandled Prisma error and a 500 that leaked the query and source path.
    if (!Number.isSafeInteger(totalPrice) || totalPrice > MAX_ORDER_TOTAL) {
      throw badRequest('Order total is too large. Please split it into smaller orders.');
    }

    const order = await prisma.$transaction(async (tx) => {
      // Decrement under a `where` guard: if another order consumed the stock
      // between the read above and here, count comes back 0 and we abort. This
      // is what makes the check-then-write sequence race-free without locking.
      for (const [variantId, quantity] of quantityByVariant) {
        const { count } = await tx.garmentColorVariant.updateMany({
          where: { id: variantId, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (count === 0) {
          throw conflict('Some items sold out while you were checking out');
        }
      }

      for (const [rollId, meters] of metersByRoll) {
        const { count } = await tx.dTFRoll.updateMany({
          where: { id: rollId, stockMeters: { gte: meters } },
          data: { stockMeters: { decrement: meters } },
        });
        if (count === 0) {
          throw conflict('Some items sold out while you were checking out');
        }
      }

      return tx.order.create({
        data: {
          customerName,
          phone,
          wilaya,
          commune,
          address,
          notes,
          totalPrice,
          items: { create: itemData },
        },
        include: orderNotificationInclude,
      });
    });

    try {
      await sendOrderNotification(order);
    } catch (err) {
      console.error('Failed to send order notification:', err);
    }

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
}

/**
 * Returns stock to inventory when an order is cancelled, and takes it back if a
 * cancelled order is reinstated. Without this, cancelling an order left the
 * stock permanently consumed.
 */
async function applyStockForStatusChange(
  tx: Prisma.TransactionClient,
  items: { type: string; garmentColorVariantId: string | null; quantity: number; dtfRollId: string | null; meters: number | null }[],
  direction: 'restock' | 'consume'
): Promise<void> {
  for (const item of items) {
    if (item.type === 'garment' && item.garmentColorVariantId) {
      await tx.garmentColorVariant.updateMany({
        where: { id: item.garmentColorVariantId },
        data:
          direction === 'restock'
            ? { stock: { increment: item.quantity } }
            : { stock: { decrement: item.quantity } },
      });
    } else if (item.type === 'dtf_roll' && item.dtfRollId && item.meters != null) {
      await tx.dTFRoll.updateMany({
        where: { id: item.dtfRollId },
        data:
          direction === 'restock'
            ? { stockMeters: { increment: item.meters } }
            : { stockMeters: { decrement: item.meters } },
      });
    }
  }
}

export async function listOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawStatus = req.query.status;
    let status: string | undefined;
    if (rawStatus !== undefined) {
      const parsed = orderStatusSchema.safeParse(rawStatus);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid status filter' });
        return;
      }
      status = parsed.data;
    }

    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(String(req.query.pageSize ?? '20'), 10) || 20));

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: status ? { status } : {},
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { items: true },
      }),
      prisma.order.count({ where: status ? { status } : {} }),
    ]);

    res.json({ orders, total, page, pageSize });
  } catch (err) {
    next(err);
  }
}

const orderDetailsInclude = {
  items: {
    include: {
      garmentColorVariant: { include: { garment: true } },
      dtfRoll: true,
    },
  },
} as const;

export async function getOrderById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: orderDetailsInclude,
    });
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    res.json(order);
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateOrderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }

    const nextStatus = parsed.data.status;

    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: req.params.id },
        include: { items: true },
      });
      if (!existing) {
        throw new HttpError(404, 'Order not found');
      }

      if (existing.status !== nextStatus) {
        const wasCancelled = existing.status === 'cancelled';
        const willCancel = nextStatus === 'cancelled';
        if (willCancel && !wasCancelled) {
          await applyStockForStatusChange(tx, existing.items, 'restock');
        } else if (wasCancelled && !willCancel) {
          await applyStockForStatusChange(tx, existing.items, 'consume');
        }
      }

      return tx.order.update({
        where: { id: req.params.id },
        data: { status: nextStatus },
        include: orderDetailsInclude,
      });
    });

    res.json(order);
  } catch (err) {
    if (isNotFound(err)) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    next(err);
  }
}
