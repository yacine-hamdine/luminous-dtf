import { SkeletonBar } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:py-14">
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <div className="aspect-[4/5] w-full animate-pulse rounded-2xl bg-neutral-200" />
        <div className="space-y-4">
          <SkeletonBar className="h-9 w-2/3" />
          <SkeletonBar className="h-8 w-28" />
          <SkeletonBar className="h-4 w-40" />
          <div className="flex gap-2 pt-2">
            {Array.from({ length: 4 }, (_, i) => (
              <SkeletonBar key={i} className="h-8 w-8 rounded-full" />
            ))}
          </div>
          <SkeletonBar className="h-4 w-24" />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 4 }, (_, i) => (
              <SkeletonBar key={i} className="h-10 w-14 rounded-lg" />
            ))}
          </div>
          <SkeletonBar className="h-12 w-56" />
        </div>
      </div>
    </div>
  );
}