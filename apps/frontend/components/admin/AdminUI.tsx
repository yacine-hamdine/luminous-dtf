"use client";

import type { ReactNode } from "react";
import Icon, { type IconName } from "@/components/Icon";

/** Page heading with the mockup's coloured eyebrow and optional action slot. */
export function AdminPageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="text-label-bold text-primary mb-2 flex items-center gap-2 uppercase tracking-widest">
          <span className="bg-primary h-1.5 w-1.5 rounded-full" />
          {eyebrow}
        </p>
        <h2 className="text-headline-md text-on-surface">{title}</h2>
        {description && (
          <p className="text-body-md text-on-surface-variant mt-2">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function AdminStat({
  label,
  value,
  icon,
  tone = "default",
  footer,
}: {
  label: string;
  value: ReactNode;
  icon: IconName;
  tone?: "default" | "alert";
  footer?: ReactNode;
}) {
  return (
    <div
      className={
        tone === "alert"
          ? "bg-surface-container border-outline-variant/40 rounded-xl border p-6"
          : "bg-surface-container-lowest rounded-xl p-6 shadow-sm"
      }
    >
      <div className="flex items-start justify-between gap-4">
        <p className="text-label-bold text-on-surface-variant uppercase tracking-wide">{label}</p>
        <span
          className={
            tone === "alert"
              ? "bg-error-container text-error flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              : "bg-primary-container/20 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          }
        >
          <Icon name={icon} size={18} />
        </span>
      </div>
      <p
        className={
          tone === "alert"
            ? "text-display-lg-mobile text-error mt-3"
            : "text-display-lg-mobile text-on-surface mt-3"
        }
      >
        {value}
      </p>
      {footer && <div className="mt-3">{footer}</div>}
    </div>
  );
}

/** Filter chip row, as used for the order status tabs in the mockups. */
export function FilterChip({
  active,
  count,
  onClick,
  children,
}: {
  active: boolean;
  count?: number;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "bg-surface-container-highest text-on-surface text-body-md inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold"
          : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high text-body-md inline-flex items-center gap-2 rounded-full px-4 py-2 transition-colors"
      }
    >
      {children}
      {count !== undefined && (
        <span
          className={
            active
              ? "text-label-sm text-on-surface-variant"
              : "text-label-sm text-on-surface-variant/70"
          }
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function AdminCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-surface-container-lowest rounded-xl shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function PrimaryButton({
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold inline-flex items-center gap-2 rounded-lg px-5 py-3 shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  );
}

/** Bottom-right toast, announced politely for screen readers. */
export function Toast({ message }: { message: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-inverse-surface text-inverse-on-surface text-body-md fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-lg px-5 py-3 font-semibold shadow-xl"
    >
      <Icon name="check_circle" size={18} />
      {message}
    </div>
  );
}
