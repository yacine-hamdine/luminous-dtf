"use client";

import dynamic from "next/dynamic";
import type { Garment, GarmentColorVariant } from "@/types";

const CustomizationStudio = dynamic(
  () => import("@/components/CustomizationStudio"),
  { ssr: false, loading: () => <StudioSkeleton /> },
);

function StudioSkeleton() {
  return (
    <div className="gap-gutter grid lg:grid-cols-[1fr_340px]">
      <div className="bg-surface-container-high aspect-[4/5] w-full animate-pulse rounded-2xl" />
      <div className="space-y-4">
        <div className="bg-surface-container-high h-6 w-2/3 animate-pulse rounded" />
        <div className="bg-surface-container-high h-4 w-1/2 animate-pulse rounded" />
        <div className="border-outline-variant h-52 w-full animate-pulse rounded-2xl border-2 border-dashed" />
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