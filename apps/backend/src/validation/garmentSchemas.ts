import { z } from 'zod';

const garmentFields = {
  name: z.string().min(1),
  type: z.string().min(1),
  basePrice: z.number().int().nonnegative(),
  sizes: z.array(z.string().min(1)).min(1),
};

export const createGarmentSchema = z.object(garmentFields);

export const updateGarmentSchema = z.object({ ...garmentFields, active: z.boolean() }).partial();

export const createVariantSchema = z.object({
  colorName: z.string().min(1),
  colorHex: z.string().min(1),
  mockupImageUrl: z.string().min(1),
  printArea: z.object({
    x: z.number(),
    y: z.number(),
    width: z.number().positive(),
    height: z.number().positive(),
  }),
  stock: z.number().int().nonnegative(),
});

export const updateVariantSchema = createVariantSchema.partial();

export type CreateGarmentInput = z.infer<typeof createGarmentSchema>;
export type UpdateGarmentInput = z.infer<typeof updateGarmentSchema>;
export type CreateVariantInput = z.infer<typeof createVariantSchema>;
export type UpdateVariantInput = z.infer<typeof updateVariantSchema>;