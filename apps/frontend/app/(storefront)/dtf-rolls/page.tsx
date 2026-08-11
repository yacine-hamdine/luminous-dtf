import { apiGet } from "@/lib/api";
import type { DTFRoll } from "@/types";
import DTFRollGrid from "@/components/DTFRollGrid";

async function getDtfRolls(): Promise<DTFRoll[]> {
  try {
    const rolls = await apiGet<DTFRoll[]>("/dtf-rolls");
    return Array.isArray(rolls) ? rolls : [];
  } catch {
    return [];
  }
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
          <p className="text-neutral-500">Couldn&apos;t load DTF rolls right now. Please try again later.</p>
        )}
      </div>
    </div>
  );
}