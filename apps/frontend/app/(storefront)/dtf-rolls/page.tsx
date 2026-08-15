import type { Metadata } from "next";
import Icon from "@/components/Icon";
import { apiGet } from "@/lib/api";
import type { DTFRoll } from "@/types";
import DTFRollGrid from "@/components/DTFRollGrid";
import { EmptyState } from "@/components/StateUI";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "DTF Transfer Rolls",
  description:
    "High-performance PET film rolls for consistent, flawless transfers. Sold by the meter in standard widths.",
};

async function getDtfRolls(): Promise<DTFRoll[]> {
  const rolls = await apiGet<DTFRoll[]>("/dtf-rolls");
  return Array.isArray(rolls) ? rolls : [];
}

export default async function DtfRollsPage() {
  const rolls = await getDtfRolls();
  const anyInStock = rolls.some((r) => r.stockMeters > 0);

  return (
    <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-16 lg:py-20">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
        <div>
          <p className="text-label-bold text-primary mb-2 uppercase tracking-widest">
            Professional grade supplies
          </p>
          <h1 className="text-display-lg-mobile lg:text-display-lg text-on-surface">
            DTF Transfer Rolls
          </h1>
          <p className="text-body-lg text-on-surface-variant mt-4 max-w-2xl">
            High-performance PET film rolls designed for consistent, flawless transfers. Available
            in standard widths for commercial and industrial DTF setups.
          </p>
        </div>

        {anyInStock && (
          <span className="bg-surface-container text-on-surface-variant text-label-bold inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2">
            <Icon name="local_shipping" size={18} />
            In stock — ready to ship
          </span>
        )}
      </div>

      <div className="mt-12">
        {rolls.length > 0 ? (
          <DTFRollGrid rolls={rolls} />
        ) : (
          <EmptyState
            title="No DTF rolls yet"
            description="Film rolls will appear here as soon as they're in stock."
          />
        )}
      </div>
    </div>
  );
}
