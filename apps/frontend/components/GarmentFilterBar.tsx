"use client";

import { useMemo, useState } from "react";
import Icon from "@/components/Icon";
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
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return garments.filter((g) => {
      const matchesType = active === "all" || g.type === active;
      const matchesQuery = term === "" || g.name.toLowerCase().includes(term);
      return matchesType && matchesQuery;
    });
  }, [garments, active, query]);

  return (
    <div className="gap-gutter grid lg:grid-cols-[240px_1fr]">
      {/* Sidebar filters, per the shop mockup. */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div>
          <label
            htmlFor="garment-search"
            className="text-label-bold text-on-surface block uppercase tracking-wide"
          >
            Search
          </label>
          <div className="relative mt-3">
            <Icon
              name="search"
              size={18}
              className="text-on-surface-variant absolute top-1/2 left-3 -translate-y-1/2"
            />
            <input
              id="garment-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find garments..."
              className="border-outline-variant bg-surface text-body-md text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-primary/20 w-full rounded-lg border py-2.5 pr-3 pl-10 focus:ring-2 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-8">
          <p className="text-label-bold text-on-surface uppercase tracking-wide">Categories</p>
          <ul className="mt-3 space-y-1">
            {types.map((type) => (
              <li key={type}>
                <button
                  type="button"
                  aria-pressed={type === active}
                  onClick={() => setActive(type)}
                  className={
                    type === active
                      ? "text-body-md text-on-surface flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left font-semibold"
                      : "text-body-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors"
                  }
                >
                  <span
                    className={
                      type === active
                        ? "bg-primary text-on-primary flex h-5 w-5 shrink-0 items-center justify-center rounded"
                        : "border-outline-variant bg-surface-container-high h-5 w-5 shrink-0 rounded border"
                    }
                  >
                    {type === active && <Icon name="check" size={14} />}
                  </span>
                  {type === "all" ? "All Garments" : formatTypeLabel(type)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div>
        <div className="border-outline-variant/40 mb-8 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
          <p className="text-body-md text-on-surface-variant" aria-live="polite">
            Showing {filtered.length} {filtered.length === 1 ? "product" : "products"}
          </p>
        </div>

        {filtered.length > 0 ? (
          <div className="gap-gutter grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((garment) => (
              <GarmentCard key={garment.id} garment={garment} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Nothing matches those filters"
            description="Try another category or clear your search."
            className="py-12"
          />
        )}
      </div>
    </div>
  );
}
