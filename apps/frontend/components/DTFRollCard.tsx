"use client";

import { useState } from "react";
import type { DTFRoll } from "@/types";
import { useCartStore } from "@/store/cart";

export default function DTFRollCard({ roll }: { roll: DTFRoll }) {
  const [meters, setMeters] = useState(1);
  const addItem = useCartStore((state) => state.addItem);

  function handleMetersChange(value: string) {
    const parsed = parseFloat(value);
    if (Number.isNaN(parsed)) {
      setMeters(0.5);
      return;
    }
    setMeters(Math.min(Math.max(parsed, 0.5), roll.stockMeters));
  }

  return (
    <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_4px_20px_rgba(26,32,44,0.05)]">
      <p className="text-base font-semibold text-deepNavy">{roll.name}</p>
      <p className="mt-1 text-sm text-neutral-600">Width: {roll.widthCm} cm</p>
      <p className="mt-1 text-sm text-neutral-500">{roll.stockMeters} m in stock</p>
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
          min={0.5}
          max={roll.stockMeters}
          step={0.5}
          value={meters}
          onChange={(e) => handleMetersChange(e.target.value)}
          className="w-24 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-deepNavy focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        />
      </div>

      <button
        type="button"
        onClick={() =>
          addItem({
            id: roll.id,
            type: "dtf_roll",
            dtfRollId: roll.id,
            rollName: roll.name,
            meters,
            unitPrice: roll.pricePerMeter,
            quantity: 1,
          })
        }
        className="mt-4 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28]"
      >
        Add to Cart
      </button>
    </div>
  );
}