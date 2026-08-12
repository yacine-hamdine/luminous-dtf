import { SkeletonBar, SkeletonGrid } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div>
      <section className="mx-auto flex w-full max-w-7xl flex-col items-center px-5 py-16 text-center sm:py-20">
        <SkeletonBar className="h-12 w-3/4 max-w-xl" />
        <SkeletonBar className="mt-4 h-5 w-2/3 max-w-sm" />
        <SkeletonBar className="mt-8 h-12 w-48" />
      </section>
      <section className="mx-auto w-full max-w-7xl px-5 pb-16">
        <SkeletonBar className="h-8 w-56" />
        <div className="mt-6">
          <SkeletonGrid count={4} />
        </div>
      </section>
    </div>
  );
}