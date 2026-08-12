import Link from "next/link";
import { notFound } from "next/navigation";
import { apiGet } from "@/lib/api";
import type { Garment } from "@/types";
import GarmentVariantSelector from "@/components/GarmentVariantSelector";
import RetryButton from "@/components/RetryButton";

export default async function GarmentPage({
  params,
}: {
  params: Promise<{ garmentId: string }>;
}) {
  const { garmentId } = await params;

  let garment: Garment;
  try {
    garment = await apiGet<Garment>(`/garments/${encodeURIComponent(garmentId)}`);
    if (!garment?.id) throw new Error("Unexpected response");
  } catch (err) {
    if ((err as Error & { status?: number }).status === 404) {
      notFound();
    }
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-20 text-center">
        <h1 className="text-2xl font-bold text-deepNavy">Couldn&apos;t load this garment</h1>
        <p className="mt-2 text-neutral-600">Please try again later.</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <RetryButton />
          <Link
            href="/shop"
            className="rounded-lg border-2 border-deepNavy px-6 py-3 text-sm font-semibold text-deepNavy transition-colors hover:bg-deepNavy hover:text-white"
          >
            Back to shop
          </Link>
        </div>
      </div>
    );
  }

  if ((garment.variants ?? []).length === 0) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-20 text-center">
        <h1 className="text-2xl font-bold text-deepNavy">{garment.name}</h1>
        <p className="mt-3 text-lg text-neutral-600">Currently unavailable — check back soon.</p>
        <Link
          href="/shop"
          className="mt-6 inline-block rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28]"
        >
          Back to shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:py-14">
      <GarmentVariantSelector garment={garment} />
    </div>
  );
}