import type { Metadata } from "next";
import { apiGet } from "@/lib/api";
import type { Garment } from "@/types";
import GarmentFilterBar from "@/components/GarmentFilterBar";
import { EmptyState } from "@/components/StateUI";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Custom Garments",
  description:
    "Premium blanks curated for exceptional DTF adhesion and colour vibrancy. Pick a base and start customizing.",
};

async function getGarments(): Promise<Garment[]> {
  const garments = await apiGet<Garment[]>("/garments");
  return Array.isArray(garments) ? garments : [];
}

export default async function ShopPage() {
  const garments = await getGarments();

  return (
    <div>
      <section className="bg-surface-container-high relative overflow-hidden">
        <div
          aria-hidden="true"
          className="from-surface-container-highest absolute inset-0 bg-gradient-to-br to-transparent"
        />
        <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop relative mx-auto py-20 lg:py-28">
          <h1 className="text-display-lg-mobile lg:text-display-lg text-on-surface max-w-3xl">
            Blank Canvas Collection
          </h1>
          <p className="text-body-lg text-on-surface-variant mt-4 max-w-2xl">
            Premium garments curated for exceptional DTF adhesion and colour vibrancy. Select your
            base and start customizing.
          </p>
        </div>
      </section>

      <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-12 lg:py-16">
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
