"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";
import { formatAmount } from "@/lib/format";
import type { Garment } from "@/types";

export default function GarmentVariantSelector({ garment }: { garment: Garment }) {
  const variants = garment.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState(variants[0]?.id ?? "");
  const [size, setSize] = useState(garment.sizes[0] ?? "");
  const [qty, setQty] = useState(1);

  if (variants.length === 0) {
    return null;
  }

  const selectedVariant = variants.find((v) => v.id === selectedVariantId) ?? variants[0];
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

  const customizeHref = `/shop/${garment.id}/customize?variant=${selectedVariant.id}&size=${encodeURIComponent(size)}&qty=${qty}`;

  return (
    <div className="gap-gutter grid items-start lg:grid-cols-2">
      <div className="bg-surface-container-high relative aspect-[4/5] overflow-hidden rounded-2xl">
        <Image
          src={selectedVariant.mockupImageUrl}
          alt={`${garment.name} in ${selectedVariant.colorName}`}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
          priority
        />
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="bg-primary-container/20 text-primary text-label-bold rounded-full px-3 py-1.5 uppercase tracking-wide">
            Premium blank
          </span>
          <span
            className={
              outOfStock
                ? "text-label-bold text-error uppercase tracking-wide"
                : "text-label-bold text-on-surface-variant uppercase tracking-wide"
            }
          >
            {outOfStock ? "Out of stock" : "In stock"}
          </span>
        </div>

        <h1 className="text-display-lg-mobile lg:text-display-lg text-on-surface mt-4">
          {garment.name}
        </h1>

        <p className="text-headline-sm text-on-surface mt-6">
          {formatAmount(garment.basePrice)} DZD{" "}
          <span className="text-body-md text-on-surface-variant font-normal">
            / unit (base price)
          </span>
        </p>

        <div className="mt-8">
          <div className="flex items-baseline justify-between">
            <p className="text-label-bold text-on-surface uppercase tracking-wide">
              1. Select colour
            </p>
            <span className="text-body-md text-on-surface-variant">
              {selectedVariant.colorName}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {variants.map((variant) => {
              const selected = variant.id === selectedVariant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  title={`${variant.colorName}${variant.stock <= 0 ? " (out of stock)" : ""}`}
                  onClick={() => handleSelectVariant(variant.id)}
                  aria-label={`Select colour ${variant.colorName}`}
                  aria-pressed={selected}
                  className={
                    selected
                      ? "ring-primary relative h-11 w-11 rounded-full ring-2 ring-offset-2 transition-all"
                      : "ring-outline-variant hover:ring-primary relative h-11 w-11 rounded-full ring-1 ring-inset transition-all"
                  }
                  style={{ backgroundColor: variant.colorHex }}
                >
                  {variant.stock <= 0 && (
                    <span className="bg-on-background/40 absolute inset-0 rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8">
          <p className="text-label-bold text-on-surface uppercase tracking-wide">2. Select size</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {garment.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                aria-pressed={s === size}
                className={
                  s === size
                    ? "bg-primary text-on-primary text-label-bold min-w-16 rounded-lg px-5 py-3"
                    : "bg-surface-container text-on-surface hover:bg-surface-container-high text-label-bold min-w-16 rounded-lg px-5 py-3 transition-colors"
                }
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="border-outline-variant/40 mt-8 flex items-center justify-between border-t pt-6">
          <span className="text-label-bold text-on-surface uppercase tracking-wide">Quantity</span>
          <div className="bg-surface-container inline-flex items-center gap-1 rounded-lg p-1">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={outOfStock || qty <= 1}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="text-on-surface hover:text-primary flex h-9 w-9 items-center justify-center rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="minus" size={16} />
            </button>
            <span className="text-body-md text-on-surface w-10 text-center font-semibold">
              {qty}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={outOfStock || qty >= maxQty}
              onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
              className="text-on-surface hover:text-primary flex h-9 w-9 items-center justify-center rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="plus" size={16} />
            </button>
          </div>
        </div>

        <div className="bg-surface-container mt-6 flex items-center justify-between rounded-lg px-5 py-4">
          <span className="text-body-md text-on-surface-variant">Estimated total</span>
          <span className="text-headline-sm text-on-surface">
            {formatAmount(garment.basePrice * qty)} DZD
          </span>
        </div>

        <p className="text-label-sm text-on-surface-variant mt-3" aria-live="polite">
          {outOfStock ? "This colour is out of stock" : `${selectedVariant.stock} in stock`}
        </p>

        {outOfStock ? (
          <p className="bg-surface-container text-on-surface-variant text-label-bold mt-6 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg px-8 py-4 uppercase">
            Out of Stock
          </p>
        ) : (
          <Link
            href={customizeHref}
            className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold mt-6 flex w-full items-center justify-center gap-2 rounded-lg px-8 py-4 uppercase shadow-lg transition-colors"
          >
            <Icon name="edit" size={20} />
            Customize this design
          </Link>
        )}

        <p className="text-label-sm text-on-surface-variant mt-4 flex items-center justify-center gap-2">
          <Icon name="local_shipping" size={16} />
          Ships within 3–5 business days across Algeria
        </p>
      </div>
    </div>
  );
}
