import Link from "next/link";
import Image from "next/image";
import type { Garment } from "@/types";

export default function GarmentCard({ garment }: { garment: Garment }) {
  const imageUrl = garment.variants?.[0]?.mockupImageUrl;

  return (
    <Link
      href={`/shop/${garment.id}`}
      className="group overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_4px_20px_rgba(26,32,44,0.05)] transition-shadow duration-200 hover:shadow-[0_8px_28px_rgba(26,32,44,0.1)]"
    >
      <div className="aspect-[4/5] w-full overflow-hidden bg-neutral-100">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={garment.name}
            width={600}
            height={750}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-neutral-400">
            No image
          </div>
        )}
      </div>

      <div className="p-4">
        <p className="text-base font-semibold text-deepNavy">{garment.name}</p>
        {garment.variants && garment.variants.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5">
            {garment.variants.slice(0, 4).map((variant) => (
              <span
                key={variant.id}
                title={variant.colorName}
                className="h-3 w-3 rounded-full ring-1 ring-inset ring-neutral-300"
                style={{ backgroundColor: variant.colorHex }}
              />
            ))}
            {garment.variants.length > 4 && (
              <span className="text-xs text-neutral-500">+{garment.variants.length - 4}</span>
            )}
          </div>
        )}
        <p className="mt-1 text-lg font-semibold text-deepNavy">
          <span className="text-sm font-normal text-neutral-500">From </span>
          {garment.basePrice} DZD
        </p>
      </div>
    </Link>
  );
}