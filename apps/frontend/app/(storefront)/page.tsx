import Link from "next/link";
import { apiGet } from "@/lib/api";
import type { Garment } from "@/types";
import GarmentCard from "@/components/GarmentCard";

async function getFeaturedGarments(): Promise<Garment[]> {
  try {
    const garments = await apiGet<Garment[]>("/garments");
    return Array.isArray(garments) ? garments : [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const garments = await getFeaturedGarments();
  const featured = garments.slice(0, 4);

  return (
    <div>
      <section className="mx-auto flex w-full max-w-7xl flex-col items-center px-5 py-16 text-center sm:py-20">
        <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight text-deepNavy sm:text-5xl">
          Custom DTF printing for your brand
        </h1>
        <p className="mt-4 max-w-xl text-lg leading-7 text-neutral-600">
          Design your own apparel and we print, press, and deliver it anywhere in Algeria.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/shop"
            className="rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#e55b28]"
          >
            Shop garments
          </Link>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-5 pb-16">
        <h2 className="text-3xl font-bold tracking-tight text-deepNavy">Featured Garments</h2>
        {featured.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {featured.map((garment) => (
              <GarmentCard key={garment.id} garment={garment} />
            ))}
          </div>
        ) : (
          <p className="mt-6 text-neutral-500">Featured garments coming soon.</p>
        )}
      </section>

      <section className="border-t border-neutral-200 bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-start gap-6 px-5 py-16 sm:items-center sm:text-center">
          <h2 className="text-3xl font-bold tracking-tight text-deepNavy">Print on your own products</h2>
          <p className="max-w-xl text-lg leading-7 text-neutral-600">
            Need DTF film rolls by the meter? Buy high-quality transfer film in A4, A3, and 50cm widths — ready
            to print at home or in your workshop.
          </p>
          <Link
            href="/dtf-rolls"
            className="rounded-lg border-2 border-deepNavy px-8 py-3.5 text-base font-semibold text-deepNavy transition-colors hover:bg-deepNavy hover:text-white"
          >
            Browse DTF rolls
          </Link>
        </div>
      </section>
    </div>
  );
}