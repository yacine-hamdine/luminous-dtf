import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { DesignTransform } from "@/types";

export interface CartItem {
  id: string;
  type: "garment" | "dtf_roll";
  garmentColorVariantId?: string;
  garmentName?: string;
  colorName?: string;
  size?: string;
  quantity: number;
  unitPrice: number;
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

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      _hasHydrated: false,
      setHasHydrated: (value) => set({ _hasHydrated: value }),
      addItem: (item) => set((state) => ({ items: [...state.items, item] })),
      removeItem: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
      updateQuantity: (id, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id ? { ...i, quantity: Math.max(1, Math.floor(quantity)) } : i,
          ),
        })),
      updateMeters: (id, meters) => {
        const safe = typeof meters === "number" && Number.isFinite(meters) ? Math.max(0.5, meters) : 0.5;
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id && i.type === "dtf_roll" ? { ...i, meters: safe } : i,
          ),
        }));
      },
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

export function useCartCount(): number {
  return useCartStore((state) => state.items.reduce((sum, i) => sum + i.quantity, 0));
}