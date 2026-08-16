"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function AdminError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="bg-surface-container-lowest rounded-2xl px-6 py-16 text-center shadow-sm">
      <div className="bg-error-container text-error mx-auto flex h-14 w-14 items-center justify-center rounded-full">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-7 w-7"
        >
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </svg>
      </div>
      <h1 className="text-headline-md text-on-surface mt-5">Something went wrong</h1>
      <p className="text-body-md text-on-surface-variant mt-3">We hit an unexpected problem while loading this page. Please try again.</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={retry}
          className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold rounded-lg px-6 py-3 transition-colors"
        >
          Try again
        </button>
        <Link
          href="/admin/orders"
          className="border-outline-variant text-on-surface hover:bg-surface-container text-label-bold rounded-lg border-2 px-6 py-3 transition-colors"
        >
          Back to Orders
        </Link>
      </div>
    </div>
  );
}