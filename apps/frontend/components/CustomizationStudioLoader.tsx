"use client";

import dynamic from "next/dynamic";
import type { Garment, GarmentColorVariant } from "@/types";

const CustomizationStudio = dynamic(
  () => import("@/components/CustomizationStudio"),
  { ssr: false, loading: () => <StudioSkeleton /> },
);

function StudioSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="aspect-[4/5] w-full animate-pulse rounded-2xl bg-neutral-200" />
      <div className="space-y-4">
        <div className="h-6 w-2/3 animate-pulse rounded bg-neutral-200" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-neutral-200" />
        <div className="h-48 w-full animate-pulse rounded-2xl border border-dashed border-neutral-300" />
      </div>
    </div>
  );
}

export default function CustomizationStudioLoader({
  garment,
  variant,
  size,
  qty,
}: {
  garment: Garment;
  variant: GarmentColorVariant;
  size: string;
  qty: number;
}) {
  return (
    <CustomizationStudio garment={garment} variant={variant} size={size} qty={qty} />
  );
}