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
      className={`rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28] ${className}`}
    >
      {label}
    </button>
  );
}