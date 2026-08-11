"use client";

import type { DTFRoll } from "@/types";
import DTFRollCard from "@/components/DTFRollCard";

export default function DTFRollGrid({ rolls }: { rolls: DTFRoll[] }) {
  if (rolls.length === 0) {
    return <p className="text-neutral-500">No DTF rolls available right now.</p>;
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {rolls.map((roll) => (
        <DTFRollCard key={roll.id} roll={roll} />
      ))}
    </div>
  );
}