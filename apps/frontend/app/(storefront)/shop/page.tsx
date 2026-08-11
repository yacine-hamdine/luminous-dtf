import { apiGet } from "@/lib/api";
import type { Garment } from "@/types";
import GarmentFilterBar from "@/components/GarmentFilterBar";

async function getGarments(): Promise<Garment[]> {
  try {
    const garments = await apiGet<Garment[]>("/garments");
    return Array.isArray(garments) ? garments : [];
  } catch {
    return [];
  }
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
          <p className="text-neutral-500">Couldn&apos;t load the shop right now. Please try again later.</p>
        )}
      </div>
    </div>
  );
}