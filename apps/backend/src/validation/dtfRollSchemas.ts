import { z } from 'zod';
import { requireNonEmpty } from './common.js';

const MAX_PRICE = 100_000_000;
const MAX_STOCK_METERS = 1_000_000;

const dtfRollFields = {
  name: z.string().trim().min(1).max(120),
  widthCm: z.number().int().positive().max(10_000),
  pricePerMeter: z.number().int().nonnegative().max(MAX_PRICE),
  stockMeters: z.number().nonnegative().max(MAX_STOCK_METERS).finite(),
};

export const createDtfRollSchema = z.object({
  ...dtfRollFields,
  active: z.boolean().optional().default(true),
});

export const updateDtfRollSchema = requireNonEmpty(
  z.object({ ...dtfRollFields, active: z.boolean() }).partial()
);

export type CreateDtfRollInput = z.infer<typeof createDtfRollSchema>;
export type UpdateDtfRollInput = z.infer<typeof updateDtfRollSchema>;
