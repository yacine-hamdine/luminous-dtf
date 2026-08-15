"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Garment } from "@/types";

export default function GarmentVariantSelector({ garment }: { garment: Garment }) {
  const variants = garment.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState(variants[0]?.id ?? "");
  const [size, setSize] = useState(garment.sizes[0] ?? "");
  const [qty, setQty] = useState(1);

  if (variants.length === 0) {
    return null;
  }

  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) ?? variants[0];
  // Stock 0 previously still yielded a max of 1, so an out-of-stock colour
  // could be carried all the way to checkout.
  const outOfStock = selectedVariant.stock <= 0;
  const maxQty = Math.max(1, selectedVariant.stock);

  function handleSelectVariant(id: string) {
    const variant = variants.find((v) => v.id === id);
    setSelectedVariantId(id);
    if (variant) {
      setQty((q) => Math.min(Math.max(q, 1), Math.max(1, variant.stock)));
    }
  }

  function handleQtyChange(value: string) {
    const parsed = parseInt(value, 10);
    if (!Number.isFinite(parsed)) {
      setQty(1);
      return;
    }
    setQty(Math.min(Math.max(parsed, 1), maxQty));
  }

  const customizeHref = `/shop/${garment.id}/customize?variant=${selectedVariant.id}&size=${encodeURIComponent(size)}&qty=${qty}`;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="aspect-[4/5] w-full bg-neutral-100">
          <Image
            src={selectedVariant.mockupImageUrl}
            alt={`${garment.name} in ${selectedVariant.colorName}`}
            width={800}
            height={1000}
            className="h-full w-full object-cover"
            priority
          />
        </div>
      </div>

      <div>
        <h1 className="text-3xl font-bold tracking-tight text-deepNavy">{garment.name}</h1>
        <p className="mt-2 text-2xl font-bold text-deepNavy">
          {garment.basePrice} <span className="text-sm font-semibold text-neutral-500">DZD</span>
        </p>

        <p className="mt-6 text-sm font-medium text-deepNavy">Color: {selectedVariant.colorName}</p>
        <div className="mt-2 flex items-center gap-2.5">
          {variants.map((variant) => (
            <button
              key={variant.id}
              type="button"
              title={variant.colorName}
              onClick={() => handleSelectVariant(variant.id)}
              aria-label={`Select color ${variant.colorName}`}
              className={
                variant.id === selectedVariant.id
                  ? "h-8 w-8 rounded-full ring-2 ring-accent ring-offset-2 transition-all"
                  : "h-8 w-8 rounded-full ring-1 ring-inset ring-neutral-300 transition-all hover:ring-accent"
              }
              style={{ backgroundColor: variant.colorHex }}
            />
          ))}
        </div>

        <p className="mt-6 text-sm font-medium text-deepNavy">Size</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {garment.sizes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={
                s === size
                  ? "rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
                  : "rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-deepNavy transition-colors hover:border-accent hover:text-accent"
              }
            >
              {s}
            </button>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-3">
          <span className="text-sm font-medium text-deepNavy">Quantity</span>
          <div className="flex items-center rounded-lg border border-neutral-300">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="px-3 py-2 text-base font-semibold text-deepNavy transition-colors hover:text-accent"
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={maxQty}
              value={qty}
              disabled={outOfStock}
              onChange={(e) => handleQtyChange(e.target.value)}
              className="w-14 border-x border-neutral-300 py-2 text-center text-sm font-medium text-deepNavy focus:outline-none"
            />
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
              className="px-3 py-2 text-base font-semibold text-deepNavy transition-colors hover:text-accent"
            >
              +
            </button>
          </div>
          <span
            className={outOfStock ? "text-xs font-medium text-red-600" : "text-xs text-neutral-500"}
            aria-live="polite"
          >
            {outOfStock ? "Out of stock" : `${selectedVariant.stock} in stock`}
          </span>
        </div>

        {outOfStock ? (
          <p className="mt-8 inline-block cursor-not-allowed rounded-lg bg-neutral-300 px-8 py-3.5 text-base font-semibold text-white">
            Out of Stock
          </p>
        ) : (
          <Link
            href={customizeHref}
            className="mt-8 inline-block rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#e55b28]"
          >
            Customize This Design
          </Link>
        )}
      </div>
    </div>
  );
}