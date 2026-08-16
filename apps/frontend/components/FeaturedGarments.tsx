"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/api";
import type { Garment } from "@/types";
import GarmentCard from "@/components/GarmentCard";
import { SkeletonGrid } from "@/components/Skeleton";
import { EmptyState, ErrorBanner } from "@/components/StateUI";

export default function FeaturedGarments() {
  const [garments, setGarments] = useState<Garment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiGet<Garment[]>("/garments")
      .then((data) => {
        if (!cancelled) setGarments(Array.isArray(data) ? data : []);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load garments");
      });
    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  if (error) {
    return (
      <div>
        <ErrorBanner
          message="Couldn't load featured garments."
          onRetry={() => {
            setError(null);
            setGarments(null);
            setRetryKey((k) => k + 1);
          }}
        />
      </div>
    );
  }

  if (!garments) {
    return <SkeletonGrid count={4} />;
  }

  const featured = garments.slice(0, 4);

  if (featured.length === 0) {
    return (
      <EmptyState
        title="No garments yet"
        description="Featured garments will appear here as soon as they're ready."
        action={
          <Link
            href="/shop"
            className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold rounded-lg px-6 py-3 transition-colors"
          >
            Browse the shop
          </Link>
        }
      />
    );
  }

  return (
    <div className="gap-gutter grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      {featured.map((garment) => (
        <GarmentCard key={garment.id} garment={garment} />
      ))}
    </div>
  );
}