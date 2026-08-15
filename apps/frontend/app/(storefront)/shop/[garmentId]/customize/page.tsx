import Link from "next/link";
import { notFound } from "next/navigation";
import { apiGet } from "@/lib/api";
import { resolveCustomization } from "@/lib/customize";
import type { Garment } from "@/types";
import CustomizationStudioLoader from "@/components/CustomizationStudioLoader";
import RetryButton from "@/components/RetryButton";

export default async function CustomizePage({
  params,
  searchParams,
}: {
  params: Promise<{ garmentId: string }>;
  searchParams: Promise<{ variant?: string; size?: string; qty?: string }>;
}) {
  const { garmentId } = await params;
  const query = await searchParams;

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

  const customization = resolveCustomization(garment, query);

  if (!customization) {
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
    <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto pt-10 pb-36">
      <CustomizationStudioLoader
        garment={garment}
        variant={customization.variant}
        size={customization.size}
        qty={customization.qty}
      />
    </div>
  );
}