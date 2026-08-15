import { z } from 'zod';
import { imageUrlSchema, requireNonEmpty } from './common.js';

/** Guards against absurd values that overflow the INTEGER price columns. */
const MAX_PRICE = 100_000_000;
const MAX_STOCK = 1_000_000;

const garmentFields = {
  name: z.string().trim().min(1).max(120),
  type: z.string().trim().min(1).max(60),
  basePrice: z.number().int().nonnegative().max(MAX_PRICE),
  sizes: z.array(z.string().trim().min(1).max(32)).min(1).max(20),
};

export const createGarmentSchema = z.object({
  ...garmentFields,
  // Previously absent, so the admin "Active" checkbox was silently dropped and
  // every new garment went live immediately.
  active: z.boolean().optional().default(true),
});

export const updateGarmentSchema = requireNonEmpty(
  z.object({ ...garmentFields, active: z.boolean() }).partial()
);

export const createVariantSchema = z.object({
  colorName: z.string().trim().min(1).max(60),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a hex value like #1f2937'),
  mockupImageUrl: imageUrlSchema,
  printArea: z.object({
    x: z.number().nonnegative().finite(),
    y: z.number().nonnegative().finite(),
    width: z.number().positive().finite(),
    height: z.number().positive().finite(),
  }),
  stock: z.number().int().nonnegative().max(MAX_STOCK),
});

export const updateVariantSchema = requireNonEmpty(createVariantSchema.partial());

export type CreateGarmentInput = z.infer<typeof createGarmentSchema>;
export type UpdateGarmentInput = z.infer<typeof updateGarmentSchema>;
export type CreateVariantInput = z.infer<typeof createVariantSchema>;
export type UpdateVariantInput = z.infer<typeof updateVariantSchema>;
