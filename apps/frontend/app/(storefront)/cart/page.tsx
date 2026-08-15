"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import { formatAmount, formatMeters } from "@/lib/format";
import { getItemCount, getTotalPrice, MIN_METERS, useCartStore, type CartItem } from "@/store/cart";
import { SkeletonBar, SkeletonList } from "@/components/Skeleton";
import { EmptyState } from "@/components/StateUI";

function StepperButton({
  label,
  icon,
  onClick,
  disabled,
}: {
  label: string;
  icon: "plus" | "minus";
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="text-on-surface hover:text-primary flex h-8 w-8 items-center justify-center rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon name={icon} size={16} />
    </button>
  );
}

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
      className="border-outline-variant bg-surface text-body-md text-on-surface focus:border-primary focus:ring-primary/20 w-20 rounded-lg border px-3 py-1.5 text-center font-semibold focus:ring-2 focus:outline-none"
    />
  );
}

function CartRow({
  item,
  onRemove,
  onQuantity,
  onMeters,
}: {
  item: CartItem;
  onRemove: (id: string) => void;
  onQuantity: (id: string, q: number) => void;
  onMeters: (id: string, m: number) => void;
}) {
  const isGarment = item.type === "garment";
  const lineTotal = isGarment
    ? item.quantity * item.unitPrice
    : Math.round((item.meters ?? 0) * item.unitPrice);

  return (
    <li className="border-outline-variant/40 flex flex-col gap-4 border-b py-8 sm:flex-row sm:items-start">
      <div className="bg-surface-container-high relative h-28 w-24 shrink-0 overflow-hidden rounded-xl">
        {isGarment && item.previewImageUrl ? (
          <Image
            src={item.previewImageUrl}
            alt={item.garmentName ?? "Customized garment"}
            fill
            sizes="96px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <div className="text-on-surface-variant/40 flex h-full w-full items-center justify-center">
            <Icon name={isGarment ? "image" : "layers"} size={32} />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <span
          className={
            isGarment
              ? "bg-primary-container/20 text-primary text-label-sm inline-block rounded px-2 py-1 font-semibold uppercase tracking-wide"
              : "bg-secondary-container text-on-secondary-container text-label-sm inline-block rounded px-2 py-1 font-semibold uppercase tracking-wide"
          }
        >
          {isGarment ? "Custom print" : "Raw material"}
        </span>

        <p className="text-headline-sm text-on-surface mt-2 truncate">
          {isGarment ? item.garmentName : item.rollName}
        </p>

        <p className="text-body-md text-on-surface-variant mt-1">
          {isGarment ? (
            <>
              Color: {item.colorName} · Size: {item.size}
            </>
          ) : (
            <>Width sold by the meter · Hot / warm peel</>
          )}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          {isGarment ? (
            <div className="bg-surface-container inline-flex items-center gap-1 rounded-lg p-1">
              <StepperButton
                label="Decrease quantity"
                icon="minus"
                disabled={item.quantity <= 1}
                onClick={() => onQuantity(item.id, item.quantity - 1)}
              />
              <span className="text-body-md text-on-surface w-8 text-center font-semibold">
                {item.quantity}
              </span>
              <StepperButton
                label="Increase quantity"
                icon="plus"
                disabled={item.maxQuantity !== undefined && item.quantity >= item.maxQuantity}
                onClick={() => onQuantity(item.id, item.quantity + 1)}
              />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <MetersInput item={item} onCommit={onMeters} />
              <span className="text-body-md text-on-surface-variant">Meters</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => onRemove(item.id)}
            aria-label={`Remove ${isGarment ? item.garmentName : item.rollName} from cart`}
            className="text-on-surface-variant hover:text-error ml-auto flex h-9 w-9 items-center justify-center rounded-lg transition-colors"
          >
            <Icon name="delete" size={18} />
          </button>
        </div>

        {item.maxQuantity !== undefined && item.quantity >= item.maxQuantity && (
          <p className="text-label-sm text-on-primary-container mt-2 font-medium">
            Only {item.maxQuantity} available
          </p>
        )}
      </div>

      <div className="text-right sm:w-32">
        <p className="text-headline-sm text-on-surface">{formatAmount(lineTotal)} DA</p>
        {!isGarment && (
          <p className="text-label-sm text-on-surface-variant mt-1">
            {formatMeters(item.meters ?? 0)} m × {formatAmount(item.unitPrice)}
          </p>
        )}
      </div>
    </li>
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
      <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-16">
        <SkeletonBar className="h-12 w-64" />
        <div className="gap-gutter mt-10 grid items-start lg:grid-cols-[1fr_380px]">
          <SkeletonList count={2} />
          <SkeletonBar className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-20">
        <h1 className="text-display-lg-mobile text-on-surface text-center uppercase">Your Cart</h1>
        <EmptyState
          title="Your cart is empty"
          description="Browse the shop and add a garment or DTF roll to get started."
          action={
            <Link
              href="/shop"
              className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold rounded-lg px-8 py-3.5 transition-colors"
            >
              Continue Shopping
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-16">
      <div className="gap-gutter grid items-start lg:grid-cols-[1fr_380px]">
        <div>
          <div className="border-outline-variant/40 flex items-baseline justify-between border-b pb-4">
            <h1 className="text-display-lg-mobile text-on-surface uppercase">Your Cart</h1>
            <p className="text-body-md text-on-surface-variant">
              {itemCount} {itemCount === 1 ? "Item" : "Items"}
            </p>
          </div>

          <ul>
            {items.map((item) => (
              <CartRow
                key={item.id}
                item={item}
                onRemove={removeItem}
                onQuantity={updateQuantity}
                onMeters={updateMeters}
              />
            ))}
          </ul>
        </div>

        <aside className="bg-surface-container-lowest rounded-2xl p-8 shadow-lg lg:sticky lg:top-28">
          <h2 className="text-headline-sm text-on-surface">Order Summary</h2>

          <dl className="mt-6 space-y-3">
            <div className="flex justify-between">
              <dt className="text-body-md text-on-surface-variant">Subtotal</dt>
              <dd className="text-body-md text-on-surface font-semibold">
                {formatAmount(total)} DA
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-body-md text-on-surface-variant">Shipping</dt>
              <dd className="text-body-md text-on-surface-variant">Calculated on call</dd>
            </div>
          </dl>

          <div className="border-outline-variant/40 mt-6 flex items-baseline justify-between border-t pt-6">
            <span className="text-headline-sm text-on-surface">Total</span>
            <span className="text-headline-md text-primary">
              {formatAmount(total)} <span className="text-headline-sm">DA</span>
            </span>
          </div>

          <div className="bg-surface-container mt-6 flex gap-3 rounded-lg p-4">
            <Icon name="info" size={18} className="text-on-surface-variant mt-0.5 shrink-0" />
            <p className="text-body-md text-on-surface-variant">
              Production for custom garments typically takes 2–3 business days. We&apos;ll call you
              to confirm before printing.
            </p>
          </div>

          <Link
            href="/checkout"
            className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold mt-6 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-4 text-center uppercase shadow-lg transition-colors"
          >
            <Icon name="local_shipping" size={20} />
            <span className="whitespace-nowrap">Order — Cash on Delivery</span>
          </Link>

          <p className="text-label-sm text-on-surface-variant mt-4 flex items-center justify-center gap-2 uppercase tracking-wide">
            <Icon name="verified" size={16} />
            Secure checkout process
          </p>
        </aside>
      </div>
    </div>
  );
}
