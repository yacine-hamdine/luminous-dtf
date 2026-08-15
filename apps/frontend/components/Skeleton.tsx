export function SkeletonBar({ className = "" }: { className?: string }) {
  return <div className={`bg-surface-container-high animate-pulse rounded ${className}`} />;
}

export function SkeletonCard() {
  return (
    <div>
      <div className="bg-surface-container-high aspect-[4/5] w-full animate-pulse rounded-[24px]" />
      <div className="mt-4 space-y-2">
        <SkeletonBar className="h-4 w-3/4" />
        <SkeletonBar className="h-5 w-1/2" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="gap-gutter grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonRollCard() {
  return (
    <div className="bg-surface border-outline-variant/40 space-y-3 rounded-xl border p-5">
      <SkeletonBar className="h-5 w-2/3" />
      <SkeletonBar className="h-4 w-1/3" />
      <SkeletonBar className="h-8 w-1/2" />
      <SkeletonBar className="h-10 w-full" />
    </div>
  );
}

export function SkeletonRollGrid({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <SkeletonRollCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 6 }: { rows?: number }) {
  return (
    <div className="divide-outline-variant/30 divide-y">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-6 px-4 py-4">
          <SkeletonBar className="h-4 w-1/4" />
          <SkeletonBar className="h-4 w-1/5" />
          <SkeletonBar className="h-4 w-16" />
          <SkeletonBar className="hidden h-4 w-20 sm:block" />
          <SkeletonBar className="hidden h-4 w-16 md:block" />
          <SkeletonBar className="ml-auto hidden w-16 lg:block" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonList({ count = 2 }: { count?: number }) {
  return (
    <div className="space-y-6">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="bg-surface border-outline-variant/40 flex items-center gap-4 rounded-xl border p-4">
          <SkeletonBar className="h-24 w-20 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2">
            <SkeletonBar className="h-4 w-1/2" />
            <SkeletonBar className="h-4 w-1/3" />
          </div>
          <SkeletonBar className="h-5 w-16" />
        </div>
      ))}
    </div>
  );
}