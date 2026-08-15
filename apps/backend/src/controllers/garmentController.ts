import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { Prisma } from '../generated/prisma/client.js';
import {
  createGarmentSchema,
  updateGarmentSchema,
  createVariantSchema,
  updateVariantSchema,
} from '../validation/garmentSchemas.js';

/**
 * Postgres returns rows in heap order when no ORDER BY is given, so updating a
 * variant (a stock decrement, for instance) moves it and reshuffles the array.
 * The storefront keys its default colour and catalogue thumbnail off
 * `variants[0]`, so the displayed default silently changed after every order.
 * Pin a deterministic order wherever variants are included.
 */
const VARIANT_INCLUDE = {
  orderBy: [{ colorName: 'asc' }, { id: 'asc' }],
} satisfies Prisma.Garment$variantsArgs;

function isNotFound(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2025';
}

export async function listGarments(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const garments = await prisma.garment.findMany({
      where: { active: true },
      include: { variants: VARIANT_INCLUDE },
      orderBy: { name: 'asc' },
    });
    res.json(garments);
  } catch (err) {
    next(err);
  }
}

export async function adminListGarments(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const garments = await prisma.garment.findMany({
      include: { variants: VARIANT_INCLUDE },
      orderBy: { name: 'asc' },
    });
    res.json(garments);
  } catch (err) {
    next(err);
  }
}

export async function getGarmentById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const garment = await prisma.garment.findUnique({
      where: { id: req.params.id },
      include: { variants: VARIANT_INCLUDE },
    });
    if (!garment) {
      res.status(404).json({ error: 'Garment not found' });
      return;
    }
    res.json(garment);
  } catch (err) {
    next(err);
  }
}

export async function createGarment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createGarmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }

    const { name, type, basePrice, sizes, active } = parsed.data;
    const garment = await prisma.garment.create({
      data: { name, type, basePrice, sizes, active },
      include: { variants: VARIANT_INCLUDE },
    });
    res.status(201).json(garment);
  } catch (err) {
    next(err);
  }
}

export async function updateGarment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateGarmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }

    const garment = await prisma.garment.update({
      where: { id: req.params.id },
      data: parsed.data,
      include: { variants: VARIANT_INCLUDE },
    });
    res.json(garment);
  } catch (err) {
    if (isNotFound(err)) {
      res.status(404).json({ error: 'Garment not found' });
      return;
    }
    next(err);
  }
}

/**
 * Deleting a garment cascades to its variants, and OrderItem's foreign key is
 * ON DELETE SET NULL — so a hard delete silently stripped the product reference
 * off every historical order that contained it. Once a garment has been ordered
 * it is retired (active = false) instead, which hides it from the storefront
 * while keeping order history intact.
 */
export async function deleteGarment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const garment = await prisma.garment.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });
    if (!garment) {
      res.status(404).json({ error: 'Garment not found' });
      return;
    }

    const orderedCount = await prisma.orderItem.count({
      where: { garmentColorVariant: { is: { garmentId: garment.id } } },
    });

    if (orderedCount > 0) {
      const updated = await prisma.garment.update({
        where: { id: garment.id },
        data: { active: false },
        include: { variants: VARIANT_INCLUDE },
      });
      res.status(200).json({
        ...updated,
        retired: true,
        message: 'Garment appears in existing orders, so it was deactivated instead of deleted',
      });
      return;
    }

    await prisma.garment.delete({ where: { id: garment.id } });
    res.status(204).send();
  } catch (err) {
    if (isNotFound(err)) {
      res.status(404).json({ error: 'Garment not found' });
      return;
    }
    next(err);
  }
}

export async function createVariant(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createVariantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }

    const garment = await prisma.garment.findUnique({ where: { id: req.params.id } });
    if (!garment) {
      res.status(404).json({ error: 'Garment not found' });
      return;
    }

    const { colorName, colorHex, mockupImageUrl, printArea, stock } = parsed.data;
    const variant = await prisma.garmentColorVariant.create({
      data: { garmentId: garment.id, colorName, colorHex, mockupImageUrl, printArea, stock },
    });
    res.status(201).json(variant);
  } catch (err) {
    next(err);
  }
}

export async function updateVariant(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateVariantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }

    const variant = await prisma.garmentColorVariant.update({
      where: { id: req.params.variantId },
      data: parsed.data,
    });
    res.json(variant);
  } catch (err) {
    if (isNotFound(err)) {
      res.status(404).json({ error: 'Variant not found' });
      return;
    }
    next(err);
  }
}

/** Variants referenced by an order are kept; see deleteGarment for the rationale. */
export async function deleteVariant(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const variant = await prisma.garmentColorVariant.findUnique({
      where: { id: req.params.variantId },
      select: { id: true },
    });
    if (!variant) {
      res.status(404).json({ error: 'Variant not found' });
      return;
    }

    const orderedCount = await prisma.orderItem.count({
      where: { garmentColorVariantId: variant.id },
    });
    if (orderedCount > 0) {
      res.status(409).json({
        error: 'This color appears in existing orders and cannot be deleted. Set its stock to 0 instead.',
      });
      return;
    }

    await prisma.garmentColorVariant.delete({ where: { id: variant.id } });
    res.status(204).send();
  } catch (err) {
    if (isNotFound(err)) {
      res.status(404).json({ error: 'Variant not found' });
      return;
    }
    next(err);
  }
}
