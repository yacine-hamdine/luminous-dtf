import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
  className = "",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center px-6 py-16 text-center ${className}`}>
      <div className="bg-surface-container text-on-surface-variant/70 flex h-12 w-12 items-center justify-center rounded-full">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-6 w-6"
        >
          <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6" />
          <path d="M12 3v12" />
          <path d="m8 7 4-4 4 4" />
        </svg>
      </div>
      <h3 className="text-headline-sm text-on-surface mt-4">{title}</h3>
      {description && <p className="text-body-md text-on-surface-variant mt-1.5 max-w-sm">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="border-error-container bg-error-container/40 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3">
      <p className="text-body-md text-on-error-container font-medium">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="border-error/40 text-on-error-container hover:bg-error-container text-label-bold rounded-lg border px-3.5 py-1.5 transition-colors"
        >
          Try again
        </button>
      )}
    </div>
  );
}