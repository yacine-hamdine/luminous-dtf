import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Icon";
import { formatDzd } from "@/lib/format";
import type { Garment } from "@/types";

export default function GarmentCard({ garment }: { garment: Garment }) {
  const variants = garment.variants ?? [];
  const imageUrl = variants[0]?.mockupImageUrl;
  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
  const soldOut = variants.length > 0 && totalStock === 0;

  return (
    <Link href={`/shop/${garment.id}`} className="group block">
      <div className="bg-surface-container-low relative mb-4 aspect-[4/5] overflow-hidden rounded-[24px] shadow-sm transition-all duration-500 hover:shadow-xl">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={garment.name}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="text-on-surface-variant/60 flex h-full w-full items-center justify-center">
            <Icon name="image" size={40} />
          </div>
        )}

        {soldOut && (
          <span className="bg-inverse-surface text-on-secondary text-label-sm absolute top-4 left-4 rounded-full px-3 py-1 font-semibold uppercase">
            Sold out
          </span>
        )}

        <div className="bg-surface/90 absolute right-4 bottom-4 left-4 flex translate-y-4 items-center justify-between rounded-lg p-3 opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <span className="text-label-bold text-on-surface">Customize</span>
          <Icon name="edit" size={18} className="text-primary" />
        </div>
      </div>

      <p className="text-body-md text-on-surface font-semibold">{garment.name}</p>

      {variants.length > 0 && (
        <div className="mt-2 flex items-center gap-1.5">
          {variants.slice(0, 4).map((variant) => (
            <span
              key={variant.id}
              title={variant.colorName}
              className="ring-outline-variant h-3 w-3 rounded-full ring-1 ring-inset"
              style={{ backgroundColor: variant.colorHex }}
            />
          ))}
          {variants.length > 4 && (
            <span className="text-label-sm text-on-surface-variant">
              +{variants.length - 4} Colors
            </span>
          )}
        </div>
      )}

      <p className="text-headline-sm text-on-surface mt-1.5">{formatDzd(garment.basePrice)}</p>
    </Link>
  );
}
