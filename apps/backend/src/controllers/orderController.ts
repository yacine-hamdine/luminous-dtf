import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { Prisma } from '../generated/prisma/client.js';
import { createOrderSchema, updateOrderStatusSchema, orderStatusSchema } from '../validation/orderSchemas.js';
import { orderNotificationInclude, sendOrderNotification } from '../lib/sendOrderNotification.js';

function isNotFound(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2025';
}

export async function createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }

    const { customerName, phone, wilaya, commune, address, notes, items } = parsed.data;

    const variantIds = items.filter((i) => i.type === 'garment').map((i) => i.garmentColorVariantId);
    const rollIds = items.filter((i) => i.type === 'dtf_roll').map((i) => i.dtfRollId);

    const [variants, rolls] = await Promise.all([
      prisma.garmentColorVariant.findMany({
        where: { id: { in: variantIds }, garment: { is: { active: true } } },
        include: { garment: true },
      }),
      prisma.dTFRoll.findMany({
        where: { id: { in: rollIds }, active: true },
      }),
    ]);

    const variantMap = new Map(variants.map((v) => [v.id, v]));
    const rollMap = new Map(rolls.map((r) => [r.id, r]));

    for (const item of items) {
      const ok =
        item.type === 'garment'
          ? variantMap.has(item.garmentColorVariantId)
          : rollMap.has(item.dtfRollId);
      if (!ok) {
        res.status(400).json({ error: 'Some items are no longer available' });
        return;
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

    const order = await prisma.order.create({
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

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: { status: parsed.data.status },
      include: orderDetailsInclude,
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