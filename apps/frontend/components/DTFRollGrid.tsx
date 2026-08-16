"use client";

import type { DTFRoll } from "@/types";
import DTFRollCard from "@/components/DTFRollCard";
import { EmptyState } from "@/components/StateUI";

export default function DTFRollGrid({ rolls }: { rolls: DTFRoll[] }) {
  if (rolls.length === 0) {
    return (
      <EmptyState
        title="No DTF rolls available right now"
        description="Film rolls will be back in stock soon."
        className="py-12"
      />
    );
  }

  return (
    <div className="gap-gutter grid sm:grid-cols-2 lg:grid-cols-3">
      {rolls.map((roll) => (
        <DTFRollCard key={roll.id} roll={roll} />
      ))}
    </div>
  );
}