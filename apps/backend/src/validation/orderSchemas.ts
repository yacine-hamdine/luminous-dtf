import { z } from 'zod';
import { imageUrlSchema } from './common.js';

const ORDER_STATUSES = ['pending', 'confirmed', 'printing', 'shipped', 'delivered', 'cancelled'] as const;

export const orderStatusSchema = z.enum(ORDER_STATUSES);

/**
 * Per-line caps. Without them a single request could request 2^31 units, which
 * both overflows the INTEGER totalPrice column and lets one order drain stock.
 */
export const MAX_ITEM_QUANTITY = 500;
export const MAX_ITEM_METERS = 500;
export const MAX_ITEMS_PER_ORDER = 50;
/** Postgres INTEGER ceiling for Order.totalPrice. */
export const MAX_ORDER_TOTAL = 2_000_000_000;

const garmentItemSchema = z.object({
  type: z.literal('garment'),
  garmentColorVariantId: z.string().min(1).max(64),
  size: z.string().min(1).max(32),
  quantity: z.number().int().positive().max(MAX_ITEM_QUANTITY),
  designImageUrl: imageUrlSchema,
  previewImageUrl: imageUrlSchema,
  designTransform: z.object({
    x: z.number().finite(),
    y: z.number().finite(),
    scaleX: z.number().finite(),
    scaleY: z.number().finite(),
    rotation: z.number().finite(),
  }),
});

const dtfRollItemSchema = z.object({
  type: z.literal('dtf_roll'),
  dtfRollId: z.string().min(1).max(64),
  meters: z.number().positive().max(MAX_ITEM_METERS).finite(),
});

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(1).max(120),
  phone: z.string().trim().regex(/^0[5-7][0-9]{8}$/, 'Invalid phone number'),
  wilaya: z.string().trim().min(1).max(60),
  commune: z.string().trim().min(1).max(80),
  address: z.string().trim().min(1).max(300),
  notes: z.string().trim().max(1000).optional(),
  items: z
    .array(z.discriminatedUnion('type', [garmentItemSchema, dtfRollItemSchema]))
    .min(1)
    .max(MAX_ITEMS_PER_ORDER),
});

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
