import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import {
  createGarmentSchema,
  updateGarmentSchema,
  createVariantSchema,
  updateVariantSchema,
} from '../validation/garmentSchemas.js';

function isNotFound(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2025';
}

export async function listGarments(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const garments = await prisma.garment.findMany({
      where: { active: true },
      include: { variants: true },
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
      include: { variants: true },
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
      include: { variants: true },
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

    const { name, type, basePrice, sizes } = parsed.data;
    const garment = await prisma.garment.create({ data: { name, type, basePrice, sizes } });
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
      include: { variants: true },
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

export async function deleteGarment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await prisma.garment.delete({ where: { id: req.params.id } });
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

export async function deleteVariant(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await prisma.garmentColorVariant.delete({ where: { id: req.params.variantId } });
    res.status(204).send();
  } catch (err) {
    if (isNotFound(err)) {
      res.status(404).json({ error: 'Variant not found' });
      return;
    }
    next(err);
  }
}