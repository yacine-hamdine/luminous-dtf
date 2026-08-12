"use client";

import { useMemo, useState } from "react";
import type { Garment } from "@/types";
import GarmentCard from "@/components/GarmentCard";
import { EmptyState } from "@/components/StateUI";

const TYPE_LABELS: Record<string, string> = {
  "t-shirt": "T-Shirts",
  hoodie: "Hoodies",
  "tank-top": "Tank Tops",
  "long-sleeve": "Long Sleeves",
  polo: "Polos",
};

function formatTypeLabel(type: string): string {
  if (TYPE_LABELS[type]) return TYPE_LABELS[type];
  const words = type.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1));
  return `${words.join(" ")}s`;
}

export default function GarmentFilterBar({ garments }: { garments: Garment[] }) {
  const types = useMemo(
    () => ["all", ...[...new Set(garments.map((g) => g.type))].sort()],
    [garments],
  );
  const [active, setActive] = useState("all");

  const filtered = active === "all" ? garments : garments.filter((g) => g.type === active);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {types.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setActive(type)}
            className={
              type === active
                ? "rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white"
                : "rounded-full border border-neutral-300 px-4 py-2 text-sm font-medium text-deepNavy transition-colors hover:border-accent hover:text-accent"
            }
          >
            {type === "all" ? "All" : formatTypeLabel(type)}
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((garment) => (
            <GarmentCard key={garment.id} garment={garment} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={`No ${active === "all" ? "garments" : `${formatTypeLabel(active).toLowerCase()}`} here yet`}
          description="Try another category, or check back soon."
          className="py-12"
        />
      )}
    </div>
  );
}