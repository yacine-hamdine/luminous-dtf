"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { formatAmount, formatMeters } from "@/lib/format";
import type { DTFRoll } from "@/types";
import { MIN_METERS, useCartStore } from "@/store/cart";

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-container rounded-lg px-3 py-2">
      <dt className="text-label-sm text-on-surface-variant uppercase tracking-wide">{label}</dt>
      <dd className="text-body-md text-on-surface mt-0.5 font-semibold">{value}</dd>
    </div>
  );
}

export default function DTFRollCard({ roll }: { roll: DTFRoll }) {
  const outOfStock = roll.stockMeters < MIN_METERS;
  const [meters, setMeters] = useState(Math.min(1, Math.max(MIN_METERS, roll.stockMeters)));
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((state) => state.addItem);

  function handleMetersChange(value: string) {
    const parsed = parseFloat(value);
    if (!Number.isFinite(parsed)) {
      setMeters(MIN_METERS);
      return;
    }
    setMeters(Math.min(Math.max(parsed, MIN_METERS), roll.stockMeters));
  }

  function handleAdd() {
    addItem({
      id: `roll-${roll.id}`,
      type: "dtf_roll",
      dtfRollId: roll.id,
      rollName: roll.name,
      meters,
      maxMeters: roll.stockMeters,
      unitPrice: roll.pricePerMeter,
      quantity: 1,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="bg-surface-container-low flex flex-col overflow-hidden rounded-xl">
      <div className="bg-surface-container-high relative flex aspect-[16/9] items-center justify-center">
        <Icon name="layers" size={56} className="text-on-surface-variant/40" />
        {outOfStock ? (
          <span className="bg-inverse-surface text-on-secondary text-label-sm absolute top-4 right-4 rounded-full px-3 py-1 font-semibold uppercase">
            Out of stock
          </span>
        ) : (
          <span className="bg-primary text-on-primary text-label-sm absolute top-4 right-4 rounded-full px-3 py-1 font-semibold uppercase">
            In stock
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-headline-sm text-on-surface">{roll.name}</h3>
          <p className="text-on-surface shrink-0 text-right">
            <span className="text-label-sm text-on-surface-variant block uppercase">DZD</span>
            <span className="text-headline-sm">{formatAmount(roll.pricePerMeter)}</span>
          </p>
        </div>
        <p className="text-body-md text-on-surface-variant mt-2">
          Premium transfer film sold by the meter, cut to the length you order.
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-3">
          <Spec label="Width" value={`${roll.widthCm} cm`} />
          <Spec label="Price" value={`${formatAmount(roll.pricePerMeter)} / m`} />
          <Spec label="In stock" value={`${formatMeters(roll.stockMeters)} m`} />
          <Spec label="Peel type" value="Hot / Warm" />
        </dl>

        <div className="mt-5 flex items-center gap-3">
          <label className="text-label-bold text-on-surface" htmlFor={`meters-${roll.id}`}>
            Meters
          </label>
          <input
            id={`meters-${roll.id}`}
            type="number"
            inputMode="decimal"
            min={MIN_METERS}
            max={roll.stockMeters}
            step={0.5}
            value={meters}
            disabled={outOfStock}
            onChange={(e) => handleMetersChange(e.target.value)}
            className="border-outline-variant bg-surface text-body-md text-on-surface focus:border-primary focus:ring-primary/20 w-24 rounded-lg border px-3 py-2 font-medium focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
          <span className="text-body-md text-on-surface-variant ml-auto" aria-live="polite">
            <span className="text-on-surface font-semibold">
              {formatAmount(Math.round(meters * roll.pricePerMeter))}
            </span>{" "}
            DZD
          </span>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={outOfStock}
          className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold disabled:bg-surface-container disabled:text-on-surface-variant mt-5 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3.5 transition-colors disabled:cursor-not-allowed"
        >
          <Icon name={added ? "check" : "cart"} size={18} />
          {outOfStock ? "Out of Stock" : added ? "Added to Cart" : "Add to Cart"}
        </button>
      </div>
    </div>
  );
}
