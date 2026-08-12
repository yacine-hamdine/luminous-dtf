import { SkeletonBar, SkeletonGrid } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:py-14">
      <SkeletonBar className="h-9 w-32" />
      <SkeletonBar className="mt-2 h-4 w-72" />
      <div className="mt-8">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }, (_, i) => (
            <SkeletonBar key={i} className="h-9 w-24 rounded-full" />
          ))}
        </div>
        <div className="mt-6">
          <SkeletonGrid count={8} />
        </div>
      </div>
    </div>
  );
}