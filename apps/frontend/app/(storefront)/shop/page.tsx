import { apiGet } from "@/lib/api";
import type { Garment } from "@/types";
import GarmentFilterBar from "@/components/GarmentFilterBar";
import { EmptyState } from "@/components/StateUI";

export const dynamic = "force-dynamic";

async function getGarments(): Promise<Garment[]> {
  const garments = await apiGet<Garment[]>("/garments");
  return Array.isArray(garments) ? garments : [];
}

export default async function ShopPage() {
  const garments = await getGarments();

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:py-14">
      <h1 className="text-3xl font-bold tracking-tight text-deepNavy">Shop</h1>
      <p className="mt-2 text-neutral-600">Pick a garment, choose your design, and we print it.</p>

      <div className="mt-8">
        {garments.length > 0 ? (
          <GarmentFilterBar garments={garments} />
        ) : (
          <EmptyState
            title="No garments yet"
            description="Products will appear here soon — check back later."
          />
        )}
      </div>
    </div>
  );
}