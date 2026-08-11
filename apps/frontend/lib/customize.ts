import type { Garment, GarmentColorVariant } from "@/types";

export interface Customization {
  variant: GarmentColorVariant;
  size: string;
  qty: number;
}

export function resolveCustomization(
  garment: Garment,
  params: { variant?: string | string[]; size?: string | string[]; qty?: string | string[] },
): Customization | null {
  const variants = garment.variants ?? [];
  if (variants.length === 0) return null;

  const take = (v: string | string[] | undefined): string | undefined =>
    typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined;

  const requestedVariantId = take(params.variant);
  const variant =
    variants.find((v) => v.id === requestedVariantId) ?? variants[0];

  const requestedSize = take(params.size);
  const size = requestedSize && garment.sizes.includes(requestedSize)
    ? requestedSize
    : (garment.sizes[0] ?? "");

  const requestedQty = parseInt(take(params.qty) ?? "", 10);
  const qty = Number.isNaN(requestedQty)
    ? 1
    : Math.min(Math.max(requestedQty, 1), Math.max(1, variant.stock));

  return { variant, size, qty };
}