import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { createDtfRollSchema, updateDtfRollSchema } from '../validation/dtfRollSchemas.js';

function isNotFound(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2025';
}

export async function listDtfRolls(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rolls = await prisma.dTFRoll.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
    });
    res.json(rolls);
  } catch (err) {
    next(err);
  }
}

export async function adminListDtfRolls(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rolls = await prisma.dTFRoll.findMany({
      orderBy: { name: 'asc' },
    });
    res.json(rolls);
  } catch (err) {
    next(err);
  }
}

export async function getDtfRollById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const roll = await prisma.dTFRoll.findUnique({ where: { id: req.params.id } });
    if (!roll) {
      res.status(404).json({ error: 'DTF roll not found' });
      return;
    }
    res.json(roll);
  } catch (err) {
    next(err);
  }
}

export async function createDtfRoll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createDtfRollSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }

    const { name, widthCm, pricePerMeter, stockMeters, active } = parsed.data;
    const roll = await prisma.dTFRoll.create({ data: { name, widthCm, pricePerMeter, stockMeters, active } });
    res.status(201).json(roll);
  } catch (err) {
    next(err);
  }
}

export async function updateDtfRoll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = updateDtfRollSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }

    const roll = await prisma.dTFRoll.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(roll);
  } catch (err) {
    if (isNotFound(err)) {
      res.status(404).json({ error: 'DTF roll not found' });
      return;
    }
    next(err);
  }
}

/**
 * OrderItem.dtfRollId is ON DELETE SET NULL, so hard-deleting a roll erased the
 * product reference from every past order that included it. Rolls that have
 * been ordered are deactivated instead.
 */
export async function deleteDtfRoll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const roll = await prisma.dTFRoll.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });
    if (!roll) {
      res.status(404).json({ error: 'DTF roll not found' });
      return;
    }

    const orderedCount = await prisma.orderItem.count({ where: { dtfRollId: roll.id } });
    if (orderedCount > 0) {
      const updated = await prisma.dTFRoll.update({
        where: { id: roll.id },
        data: { active: false },
      });
      res.status(200).json({
        ...updated,
        retired: true,
        message: 'Roll appears in existing orders, so it was deactivated instead of deleted',
      });
      return;
    }

    await prisma.dTFRoll.delete({ where: { id: roll.id } });
    res.status(204).send();
  } catch (err) {
    if (isNotFound(err)) {
      res.status(404).json({ error: 'DTF roll not found' });
      return;
    }
    next(err);
  }
}