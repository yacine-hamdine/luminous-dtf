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
    <article className="rounded-2xl border border-neutral-200 bg-white p-5">
      <div className="flex gap-4">
        {item.previewImageUrl ? (
          <div className="relative h-44 w-36 shrink-0 overflow-hidden rounded-xl bg-neutral-100">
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
          <div className="flex h-44 w-36 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-xs text-neutral-400">
            No preview
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-deepNavy">{garmentName}</p>
          <p className="mt-0.5 text-sm text-neutral-600">
            {color ?? "–"} · Size {size ?? "–"}
          </p>
          <p className="mt-1 text-sm text-neutral-600">× {item.quantity}</p>
          <p className="mt-3 font-semibold text-deepNavy">{item.quantity * item.unitPrice} DZD</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        {isSafeHref(item.designImageUrl) && (
          <a
            href={item.designImageUrl as string}
            download
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border-2 border-deepNavy px-4 py-2 font-semibold text-deepNavy transition-colors hover:bg-deepNavy hover:text-white"
          >
            Download Original
          </a>
        )}
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-neutral-600 transition-colors hover:text-accent">
            Design transform
          </summary>
          <dl className="mt-2 rounded-lg bg-neutral-50 px-3 py-2">
            {transformRows(item.designTransform).map((row) => (
              <div key={row.label} className="flex justify-between gap-6 py-0.5">
                <dt className="text-neutral-500">{row.label}</dt>
                <dd className="font-mono text-xs text-deepNavy">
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
    <article className="rounded-2xl border border-neutral-200 bg-white p-5">
      <p className="truncate font-semibold text-deepNavy">{item.dtfRoll?.name ?? "DTF roll"}</p>
      <p className="mt-0.5 text-sm text-neutral-600">{meters} m</p>
      <div className="mt-3 space-y-1 text-sm">
        <div className="flex justify-between text-neutral-600">
          <span>Price per meter</span>
          <span className="font-medium text-deepNavy">{item.unitPrice} DZD</span>
        </div>
        <div className="flex justify-between">
          <span className="text-neutral-600">Total</span>
          <span className="font-semibold text-deepNavy">{total} DZD</span>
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
      <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-16 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-deepNavy">Order not found</h1>
        <p className="mt-3 text-neutral-600">{error ?? "This order could not be loaded."}</p>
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
            className="rounded-lg border-2 border-deepNavy px-6 py-2.5 text-sm font-semibold text-deepNavy transition-colors hover:bg-deepNavy hover:text-white"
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
          className="text-sm font-medium text-neutral-500 transition-colors hover:text-accent"
        >
          ← Back to Orders
        </Link>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-deepNavy">Order #{order.id.slice(-6)}</h1>
        <span
          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusPillClass(order.status)}`}
        >
          {statusLabel(order.status)}
        </span>
      </div>
      <p className="mt-1 text-sm text-neutral-500">
        Placed on {formatDate(order.createdAt)} at {formatClock(order.createdAt)}
      </p>

      {updateError && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {updateError}
        </div>
      )}

      <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="text-lg font-bold text-deepNavy">Customer</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-neutral-500">Name</dt>
            <dd className="font-medium text-deepNavy">{order.customerName}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-neutral-500">Phone</dt>
            <dd className="font-medium text-deepNavy" dir="ltr">
              {order.phone}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-neutral-500">Wilaya</dt>
            <dd className="font-medium text-deepNavy">{order.wilaya}</dd>
          </div>
          {order.commune && (
            <div className="flex justify-between gap-3">
              <dt className="text-neutral-500">Commune</dt>
              <dd className="font-medium text-deepNavy">{order.commune}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <dt className="text-neutral-500">Address</dt>
            <dd className="max-w-[60%] text-right font-medium text-deepNavy">{order.address}</dd>
          </div>
          {order.notes && (
            <div className="flex justify-between gap-3">
              <dt className="text-neutral-500">Notes</dt>
              <dd className="max-w-[60%] text-right text-neutral-700">{order.notes}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-lg font-bold text-deepNavy">Items</h2>
          <div className="flex items-center gap-3">
            <label htmlFor="status" className="text-sm font-semibold text-deepNavy">
              Status
            </label>
            <select
              id="status"
              value={order.status}
              disabled={updating}
              onChange={(e) => updateStatus(e.target.value as OrderStatus)}
              className="rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm font-medium text-deepNavy focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-60"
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
          <p className="mt-4 text-sm text-neutral-500">No items recorded for this order.</p>
        )}

        <div className="mt-6 flex justify-between border-t border-neutral-200 pt-4">
          <span className="font-medium text-deepNavy">Total</span>
          <span className="text-xl font-bold text-deepNavy">{order.totalPrice} DZD</span>
        </div>
      </section>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(16,185,129,0.35)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}