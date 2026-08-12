import { z } from 'zod';

const dtfRollFields = {
  name: z.string().min(1),
  widthCm: z.number().int().positive(),
  pricePerMeter: z.number().int().nonnegative(),
  stockMeters: z.number().nonnegative(),
};

export const createDtfRollSchema = z.object({
  ...dtfRollFields,
  active: z.boolean().optional().default(true),
});

export const updateDtfRollSchema = z.object({ ...dtfRollFields, active: z.boolean() }).partial();

export type CreateDtfRollInput = z.infer<typeof createDtfRollSchema>;
export type UpdateDtfRollInput = z.infer<typeof updateDtfRollSchema>;