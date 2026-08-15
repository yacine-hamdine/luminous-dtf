import type { OrderStatus } from "@/types";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "printing",
  "shipped",
  "delivered",
  "cancelled",
];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  printing: "Printing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const STATUS_PILL_CLASSES: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  printing: "bg-violet-100 text-violet-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-700",
};

const FALLBACK_PILL = "bg-neutral-100 text-neutral-700";

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as string[]).includes(value);
}

/**
 * Order.status is a plain string column, so a value written outside the app
 * would render as a pill with `undefined` classes and no label. These helpers
 * degrade to a neutral pill showing the raw value instead.
 */
export function statusLabel(value: string): string {
  return isOrderStatus(value) ? STATUS_LABELS[value] : value;
}

export function statusPillClass(value: string): string {
  return isOrderStatus(value) ? STATUS_PILL_CLASSES[value] : FALLBACK_PILL;
}