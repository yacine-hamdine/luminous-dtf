"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getItemCount, getTotalPrice, MIN_METERS, useCartStore } from "@/store/cart";
import { SkeletonBar, SkeletonList } from "@/components/Skeleton";
import { EmptyState } from "@/components/StateUI";

function MetersInput({
  item,
  onCommit,
}: {
  item: { id: string; meters?: number; maxMeters?: number };
  onCommit: (id: string, meters: number) => void;
}) {
  // Held locally while typing: committing on every keystroke clamped partial
  // input (e.g. "1." became 1) and made the field impossible to edit.
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? String(item.meters ?? MIN_METERS);

  function commit() {
    const parsed = parseFloat(value);
    onCommit(item.id, Number.isFinite(parsed) ? parsed : MIN_METERS);
    setDraft(null);
  }

  return (
    <input
      type="number"
      inputMode="decimal"
      min={MIN_METERS}
      max={item.maxMeters}
      step={0.5}
      value={value}
      aria-label="Meters"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        }
      }}
      className="w-24 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-deepNavy focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
    />
  );
}

export default function CartPage() {
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const updateMeters = useCartStore((state) => state.updateMeters);
  const hasHydrated = useCartStore((state) => state._hasHydrated);

  const total = useMemo(() => getTotalPrice(items), [items]);
  const itemCount = useMemo(() => getItemCount(items), [items]);

  if (!hasHydrated) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:py-14">
        <SkeletonBar className="h-9 w-48" />
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
          <SkeletonList count={2} />
          <SkeletonBar className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-20">
        <h1 className="text-center text-3xl font-bold tracking-tight text-deepNavy">Your Cart</h1>
        <EmptyState
          title="Your cart is empty"
          description="Browse the shop and add a garment or DTF roll to get started."
          action={
            <Link
              href="/shop"
              className="rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#e55b28]"
            >
              Continue Shopping
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:py-14">
      <h1 className="text-3xl font-bold tracking-tight text-deepNavy">Your Cart</h1>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-6">
          {items.map((item) => {
            if (item.type === "garment") {
              return (
                <li
                  key={item.id}
                  className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-4"
                >
                  <div className="h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                    {item.previewImageUrl ? (
                      <Image
                        src={item.previewImageUrl}
                        alt={item.garmentName ?? "Customized garment"}
                        width={160}
                        height={192}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                        No preview
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-deepNavy">{item.garmentName}</p>
                    <p className="mt-0.5 text-sm text-neutral-600">
                      {item.colorName} · Size {item.size}
                    </p>
                    {item.maxQuantity !== undefined && item.quantity >= item.maxQuantity && (
                      <p className="mt-0.5 text-xs font-medium text-amber-700">
                        Only {item.maxQuantity} available
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-3">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={item.quantity <= 1}
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="px-2 py-1 text-base font-semibold text-deepNavy transition-colors hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={item.maxQuantity !== undefined && item.quantity >= item.maxQuantity}
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="px-2 py-1 text-base font-semibold text-deepNavy transition-colors hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold text-deepNavy">
                      {item.quantity * item.unitPrice} DZD
                    </p>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="mt-2 text-sm font-medium text-neutral-500 transition-colors hover:text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            }

            return (
              <li
                key={item.id}
                className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-4"
              >
                <div className="h-24 w-20 shrink-0 rounded-lg bg-accent/10" />

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-deepNavy">{item.rollName}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-sm text-neutral-600">Meters</span>
                    <MetersInput item={item} onCommit={updateMeters} />
                  </div>
                </div>

                <div className="text-right">
                  <p className="font-semibold text-deepNavy">
                    {Math.round((item.meters ?? 0) * item.unitPrice)} DZD
                  </p>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="mt-2 text-sm font-medium text-neutral-500 transition-colors hover:text-red-600"
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="rounded-2xl border border-neutral-200 bg-white p-6">
          <h2 className="text-lg font-bold text-deepNavy">Order Summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-neutral-600">
              <dt>Items</dt>
              <dd>{itemCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-medium text-deepNavy">Total</dt>
              <dd className="text-xl font-bold text-deepNavy">{total} DZD</dd>
            </div>
          </dl>
          <Link
            href="/checkout"
            aria-disabled={items.length === 0}
            className={
              items.length === 0
                ? "pointer-events-none mt-6 block rounded-lg bg-accent px-8 py-3.5 text-center text-base font-semibold text-white opacity-50"
                : "mt-6 block rounded-lg bg-accent px-8 py-3.5 text-center text-base font-semibold text-white transition-colors hover:bg-[#e55b28]"
            }
          >
            Proceed to Checkout
          </Link>
        </aside>
      </div>
    </div>
  );
}