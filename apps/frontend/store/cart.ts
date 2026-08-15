import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { DesignTransform } from "@/types";

export const MIN_METERS = 0.5;
export const MAX_QUANTITY = 500;
export const MAX_METERS = 500;

export interface CartItem {
  id: string;
  type: "garment" | "dtf_roll";
  garmentColorVariantId?: string;
  garmentName?: string;
  colorName?: string;
  size?: string;
  quantity: number;
  unitPrice: number;
  /** Stock at the time the item was added; used to cap edits in the cart. */
  maxQuantity?: number;
  maxMeters?: number;
  designImageUrl?: string;
  previewImageUrl?: string;
  designTransform?: DesignTransform;
  dtfRollId?: string;
  rollName?: string;
  meters?: number;
}

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  updateMeters: (id: string, meters: number) => void;
  clear: () => void;
  _hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
}

export function getTotalPrice(items: CartItem[]): number {
  return items.reduce((total, item) => {
    if (item.type === "garment") {
      return total + item.quantity * item.unitPrice;
    }
    return total + Math.round((item.meters ?? 0) * item.unitPrice);
  }, 0);
}

/** Total units across the cart, counting a roll line as one entry. */
export function getItemCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + (item.type === "garment" ? item.quantity : 1), 0);
}

function clampQuantity(value: number, max: number | undefined): number {
  // parseInt("") and parseInt("abc") both yield NaN, which used to flow through
  // Math.max unchanged and poison the quantity and the cart total.
  if (!Number.isFinite(value)) return 1;
  const ceiling = Math.min(MAX_QUANTITY, max && max > 0 ? max : MAX_QUANTITY);
  return Math.min(Math.max(Math.floor(value), 1), ceiling);
}

function clampMeters(value: number, max: number | undefined): number {
  if (!Number.isFinite(value)) return MIN_METERS;
  const ceiling = Math.min(MAX_METERS, max && max > 0 ? max : MAX_METERS);
  const clamped = Math.min(Math.max(value, MIN_METERS), Math.max(MIN_METERS, ceiling));
  // Avoid float drift accumulating into the price shown to the customer.
  return Math.round(clamped * 100) / 100;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      _hasHydrated: false,
      setHasHydrated: (value) => set({ _hasHydrated: value }),
      addItem: (item) =>
        set((state) => {
          // Roll lines used to reuse the roll id, so adding the same roll twice
          // produced duplicate React keys and made remove/update hit both rows.
          // Merge into the existing line instead.
          if (item.type === "dtf_roll") {
            const existing = state.items.find(
              (i) => i.type === "dtf_roll" && i.dtfRollId === item.dtfRollId,
            );
            if (existing) {
              return {
                items: state.items.map((i) =>
                  i.id === existing.id
                    ? {
                        ...i,
                        meters: clampMeters((i.meters ?? 0) + (item.meters ?? 0), item.maxMeters),
                        maxMeters: item.maxMeters ?? i.maxMeters,
                      }
                    : i,
                ),
              };
            }
          }
          return { items: [...state.items, item] };
        }),
      removeItem: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
      updateQuantity: (id, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id ? { ...i, quantity: clampQuantity(quantity, i.maxQuantity) } : i,
          ),
        })),
      updateMeters: (id, meters) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id && i.type === "dtf_roll"
              ? { ...i, meters: clampMeters(meters, i.maxMeters) }
              : i,
          ),
        })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "cart-storage",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);

/**
 * Returns 0 until the persisted cart has rehydrated. The count is read during
 * SSR too, where localStorage does not exist, so returning the real value
 * immediately produced a server/client hydration mismatch in the header badge.
 */
export function useCartCount(): number {
  return useCartStore((state) => (state._hasHydrated ? getItemCount(state.items) : 0));
}
