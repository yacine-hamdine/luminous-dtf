"use client";

import { useState } from "react";
import type { DTFRoll } from "@/types";
import { MIN_METERS, useCartStore } from "@/store/cart";

function formatMeters(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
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
    <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_4px_20px_rgba(26,32,44,0.05)]">
      <p className="text-base font-semibold text-deepNavy">{roll.name}</p>
      <p className="mt-1 text-sm text-neutral-600">Width: {roll.widthCm} cm</p>
      {outOfStock ? (
        <p className="mt-1 text-sm font-medium text-red-600">Out of stock</p>
      ) : (
        <p className="mt-1 text-sm text-neutral-500">{formatMeters(roll.stockMeters)} m in stock</p>
      )}
      <p className="mt-2 text-2xl font-bold text-deepNavy">
        {roll.pricePerMeter} <span className="text-sm font-semibold text-neutral-500">DZD / m</span>
      </p>

      <div className="mt-4 flex items-center gap-3">
        <label className="text-sm font-medium text-deepNavy" htmlFor={`meters-${roll.id}`}>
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
          className="w-24 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-deepNavy focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:bg-neutral-100"
        />
      </div>

      <p className="mt-2 text-sm text-neutral-500" aria-live="polite">
        Subtotal: <span className="font-semibold text-deepNavy">{Math.round(meters * roll.pricePerMeter)} DZD</span>
      </p>

      <button
        type="button"
        onClick={handleAdd}
        disabled={outOfStock}
        className="mt-4 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {outOfStock ? "Out of Stock" : added ? "Added ✓" : "Add to Cart"}
      </button>
    </div>
  );
}
