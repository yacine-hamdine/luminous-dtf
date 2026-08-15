"use client";

import { useRouter } from "next/navigation";

export default function RetryButton({
  label = "Try again",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className={`bg-primary hover:bg-surface-tint text-on-primary text-label-bold rounded-lg px-6 py-3 transition-colors ${className}`}
    >
      {label}
    </button>
  );
}