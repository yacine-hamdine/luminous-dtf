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
      <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-20 text-center">
        <h1 className="text-headline-md text-on-surface">Couldn&apos;t load this garment</h1>
        <p className="text-body-md text-on-surface-variant mt-3">Please try again later.</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <RetryButton />
          <Link
            href="/shop"
            className="border-outline-variant text-on-surface hover:bg-surface-container text-label-bold rounded-lg border-2 px-6 py-3 transition-colors"
          >
            Back to shop
          </Link>
        </div>
      </div>
    );
  }

  if ((garment.variants ?? []).length === 0) {
    return (
      <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-20 text-center">
        <h1 className="text-headline-md text-on-surface">{garment.name}</h1>
        <p className="text-body-lg text-on-surface-variant mt-3">Currently unavailable — check back soon.</p>
        <Link
          href="/shop"
          className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold mt-6 inline-block rounded-lg px-6 py-3 transition-colors"
        >
          Back to shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-12 lg:py-16">
      <GarmentVariantSelector garment={garment} />
    </div>
  );
}