import { z } from 'zod';

const ORDER_STATUSES = ['pending', 'confirmed', 'printing', 'shipped', 'delivered', 'cancelled'] as const;

export const orderStatusSchema = z.enum(ORDER_STATUSES);

const garmentItemSchema = z.object({
  type: z.literal('garment'),
  garmentColorVariantId: z.string().min(1),
  size: z.string().min(1),
  quantity: z.number().int().positive(),
  designImageUrl: z.string().min(1),
  previewImageUrl: z.string().min(1),
  designTransform: z.record(z.unknown()),
});

const dtfRollItemSchema = z.object({
  type: z.literal('dtf_roll'),
  dtfRollId: z.string().min(1),
  meters: z.number().positive(),
});

export const createOrderSchema = z.object({
  customerName: z.string().min(1),
  phone: z.string().regex(/^0[5-7][0-9]{8}$/, 'Invalid phone number'),
  wilaya: z.string().min(1),
  commune: z.string().min(1),
  address: z.string().min(1),
  notes: z.string().optional(),
  items: z.array(z.discriminatedUnion('type', [garmentItemSchema, dtfRollItemSchema])).min(1),
});

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;