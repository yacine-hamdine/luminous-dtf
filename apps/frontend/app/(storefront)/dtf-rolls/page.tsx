import { apiGet } from "@/lib/api";
import type { DTFRoll } from "@/types";
import DTFRollGrid from "@/components/DTFRollGrid";
import { EmptyState } from "@/components/StateUI";

export const dynamic = "force-dynamic";

async function getDtfRolls(): Promise<DTFRoll[]> {
  const rolls = await apiGet<DTFRoll[]>("/dtf-rolls");
  return Array.isArray(rolls) ? rolls : [];
}

export default async function DtfRollsPage() {
  const rolls = await getDtfRolls();

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:py-14">
      <h1 className="text-3xl font-bold tracking-tight text-deepNavy">DTF Rolls</h1>
      <p className="mt-2 text-neutral-600">Buy transfer film by the meter for your own DTF printer.</p>

      <div className="mt-8">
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