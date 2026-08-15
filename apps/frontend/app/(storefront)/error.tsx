"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function StorefrontError({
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
    <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto flex flex-col items-center py-24 text-center">
      <div className="bg-error-container text-error flex h-16 w-16 items-center justify-center rounded-full">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-8 w-8"
        >
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </svg>
      </div>
      <h1 className="text-headline-md text-on-surface mt-6">Something went wrong</h1>
      <p className="text-body-md text-on-surface-variant mt-3 max-w-md">
        We hit an unexpected problem while loading this page. Please try again.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={retry}
          className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold rounded-lg px-8 py-3.5 transition-colors"
        >
          Try again
        </button>
        <Link
          href="/"
          className="border-outline-variant text-on-surface hover:bg-surface-container text-label-bold rounded-lg border-2 px-8 py-3.5 transition-colors"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}