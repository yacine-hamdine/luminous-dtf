import { SkeletonBar, SkeletonRollGrid } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:py-14">
      <SkeletonBar className="h-9 w-44" />
      <SkeletonBar className="mt-2 h-4 w-80" />
      <div className="mt-8">
        <SkeletonRollGrid count={3} />
      </div>
    </div>
  );
}