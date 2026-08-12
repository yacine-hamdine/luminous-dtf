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

  const customization = resolveCustomization(garment, query);

  if (!customization) {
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
    <div className="mx-auto w-full max-w-7xl px-5 pb-32 pt-8 sm:pt-12">
      <CustomizationStudioLoader
        garment={garment}
        variant={customization.variant}
        size={customization.size}
        qty={customization.qty}
      />
    </div>
  );
}