"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiGet, apiPatch } from "@/lib/adminApi";
import { ORDER_STATUSES, STATUS_LABELS, statusLabel, statusPillClass } from "@/lib/orderStatus";
import { SkeletonBar } from "@/components/Skeleton";
import type { DesignTransform, Order, OrderItem, OrderStatus } from "@/types";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
}

function formatClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/**
 * Defence in depth for rows created before URL validation existed: a stored
 * `javascript:` value would otherwise become a clickable script link here.
 */
function isSafeHref(url?: string | null): boolean {
  if (!url) return false;
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function transformRows(transform?: DesignTransform | null) {
  return [
    { label: "x", value: transform?.x },
    { label: "y", value: transform?.y },
    { label: "scaleX", value: transform?.scaleX },
    { label: "scaleY", value: transform?.scaleY },
    { label: "rotation", value: transform?.rotation },
  ] as const;
}

function GarmentItemCard({ item }: { item: OrderItem }) {
  const variant = item.garmentColorVariant;
  const garmentName = variant?.garment?.name ?? "Customized garment";
  const color = variant?.colorName;
  const size = item.size;

  return (
    <article className="rounded-2xl border border-outline-variant/40 bg-white p-5">
      <div className="flex gap-4">
        {item.previewImageUrl ? (
          <div className="relative h-44 w-36 shrink-0 overflow-hidden rounded-xl bg-surface-container">
            {/* design previews may come from R2/CDN hosts not in next/image remotePatterns */}
            <Image
              src={item.previewImageUrl}
              alt={`${garmentName} preview`}
              fill
              sizes="144px"
              unoptimized
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex h-44 w-36 shrink-0 items-center justify-center rounded-xl bg-surface-container text-xs text-neutral-400">
            No preview
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-on-surface">{garmentName}</p>
          <p className="mt-0.5 text-sm text-on-surface-variant">
            {color ?? "–"} · Size {size ?? "–"}
          </p>
          <p className="mt-1 text-sm text-on-surface-variant">× {item.quantity}</p>
          <p className="mt-3 font-semibold text-on-surface">{item.quantity * item.unitPrice} DZD</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        {isSafeHref(item.designImageUrl) && (
          <a
            href={item.designImageUrl as string}
            download
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border-2 border-deepNavy px-4 py-2 font-semibold text-on-surface transition-colors hover:bg-deepNavy hover:text-white"
          >
            Download Original
          </a>
        )}
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-on-surface-variant transition-colors hover:text-primary">
            Design transform
          </summary>
          <dl className="mt-2 rounded-lg bg-surface-container px-3 py-2">
            {transformRows(item.designTransform).map((row) => (
              <div key={row.label} className="flex justify-between gap-6 py-0.5">
                <dt className="text-on-surface-variant">{row.label}</dt>
                <dd className="font-mono text-xs text-on-surface">
                  {typeof row.value === "number" ? row.value : "–"}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
    </article>
  );
}

function RollItemCard({ item }: { item: OrderItem }) {
  const meters = item.meters ?? 0;
  const total = Math.round(meters * item.unitPrice);
  return (
    <article className="rounded-2xl border border-outline-variant/40 bg-white p-5">
      <p className="truncate font-semibold text-on-surface">{item.dtfRoll?.name ?? "DTF roll"}</p>
      <p className="mt-0.5 text-sm text-on-surface-variant">{meters} m</p>
      <div className="mt-3 space-y-1 text-sm">
        <div className="flex justify-between text-on-surface-variant">
          <span>Price per meter</span>
          <span className="font-medium text-on-surface">{item.unitPrice} DZD</span>
        </div>
        <div className="flex justify-between">
          <span className="text-on-surface-variant">Total</span>
          <span className="font-semibold text-on-surface">{total} DZD</span>
        </div>
      </div>
    </article>
  );
}

export default function AdminOrderDetailPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = params.orderId;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Without this the pending timer fired after navigation and set state on an
  // unmounted component.
  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiGet<Order>(`/admin/orders/${orderId}`)
      .then((data) => {
        if (!cancelled) {
          setOrder(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load order");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [orderId, retryKey]);

  async function updateStatus(status: OrderStatus) {
    if (!order) return;
    setUpdateError(null);
    setUpdating(true);
    try {
      const updated = await apiPatch<Order>(`/admin/orders/${orderId}/status`, { status });
      setOrder(updated);
      showToast(`Status updated to ${STATUS_LABELS[status]}`);
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <SkeletonBar className="h-6 w-40" />
          <SkeletonBar className="mt-2 h-4 w-64" />
        </div>
        <SkeletonBar className="h-48 w-full rounded-2xl" />
        <SkeletonBar className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="rounded-2xl border border-outline-variant/40 bg-white px-6 py-16 text-center">
        <h2 className="text-headline-md text-on-surface">Order not found</h2>
        <p className="mt-3 text-on-surface-variant">{error ?? "This order could not be loaded."}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              setRetryKey((k) => k + 1);
            }}
            className="rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28]"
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

  return (
    <div>
      <div>
        <Link
          href="/admin/orders"
          className="text-body-md text-on-surface-variant hover:text-primary transition-colors"
        >
          ← Back to Orders
        </Link>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h2 className="text-headline-md text-on-surface">Order #{order.id.slice(-6)}</h2>
        <span
          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusPillClass(order.status)}`}
        >
          {statusLabel(order.status)}
        </span>
      </div>
      <p className="mt-1 text-sm text-on-surface-variant">
        Placed on {formatDate(order.createdAt)} at {formatClock(order.createdAt)}
      </p>

      {updateError && (
        <div
          role="alert"
          className="border-error-container bg-error-container/40 text-on-error-container text-body-md mt-6 rounded-lg border px-4 py-3 font-medium"
        >
          {updateError}
        </div>
      )}

      <section className="bg-surface-container-lowest mt-6 rounded-xl p-6 shadow-sm">
        <h3 className="text-headline-sm text-on-surface">Customer</h3>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-on-surface-variant">Name</dt>
            <dd className="font-medium text-on-surface">{order.customerName}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-on-surface-variant">Phone</dt>
            <dd className="font-medium text-on-surface" dir="ltr">
              {order.phone}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-on-surface-variant">Wilaya</dt>
            <dd className="font-medium text-on-surface">{order.wilaya}</dd>
          </div>
          {order.commune && (
            <div className="flex justify-between gap-3">
              <dt className="text-on-surface-variant">Commune</dt>
              <dd className="font-medium text-on-surface">{order.commune}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <dt className="text-on-surface-variant">Address</dt>
            <dd className="max-w-[60%] text-right font-medium text-on-surface">{order.address}</dd>
          </div>
          {order.notes && (
            <div className="flex justify-between gap-3">
              <dt className="text-on-surface-variant">Notes</dt>
              <dd className="max-w-[60%] text-right text-neutral-700">{order.notes}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className="bg-surface-container-lowest mt-6 rounded-xl p-6 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h3 className="text-headline-sm text-on-surface">Items</h3>
          <div className="flex items-center gap-3">
            <label htmlFor="status" className="text-sm font-semibold text-on-surface">
              Status
            </label>
            <select
              id="status"
              value={order.status}
              disabled={updating}
              onChange={(e) => updateStatus(e.target.value as OrderStatus)}
              className="rounded-lg border border-outline-variant px-3.5 py-2.5 text-sm font-medium text-on-surface focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {order.items && order.items.length > 0 ? (
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {order.items.map((item) =>
              item.type === "garment" ? (
                <GarmentItemCard key={item.id} item={item} />
              ) : (
                <RollItemCard key={item.id} item={item} />
              ),
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm text-on-surface-variant">No items recorded for this order.</p>
        )}

        <div className="mt-6 flex justify-between border-t border-outline-variant/40 pt-4">
          <span className="font-medium text-on-surface">Total</span>
          <span className="text-xl font-bold text-on-surface">{order.totalPrice} DZD</span>
        </div>
      </section>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="bg-inverse-surface text-inverse-on-surface text-body-md fixed right-6 bottom-6 z-50 rounded-lg px-5 py-3 font-semibold shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}