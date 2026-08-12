"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiGet, apiPatch } from "@/lib/adminApi";
import { ORDER_STATUSES, STATUS_LABELS, STATUS_PILL_CLASSES } from "@/lib/orderStatus";
import type { Order, OrderItem, OrderStatus } from "@/types";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
}

function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function itemDescription(item: OrderItem): string {
  if (item.type === "garment") {
    const variant = item.garmentColorVariant;
    const color = item.garmentColorVariant?.colorName;
    const garment = variant?.garment as { name?: string } | undefined;
    return `${garment?.name ?? "Customized garment"} · ${color ?? "–"} · Size ${item.size ?? "–"}`;
  }
  return `${item.dtfRoll?.name ?? "DTF roll"} (${item.meters ?? 0} m)`;
}

export default function AdminOrderDetailPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = params.orderId;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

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
  }, [orderId]);

  async function updateStatus(status: OrderStatus) {
    if (!order) return;
    setUpdateError(null);
    setUpdating(true);
    try {
      const updated = await apiPatch<Order>(`/admin/orders/${orderId}/status`, { status });
      setOrder(updated);
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return <p className="p-8 text-center text-neutral-500">Loading order...</p>;
  }

  if (error || !order) {
    return (
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-deepNavy">Order not found</h1>
        <p className="mt-3 text-neutral-600">{error ?? "This order could not be loaded."}</p>
        <Link
          href="/admin/orders"
          className="mt-6 inline-block rounded-lg border-2 border-deepNavy px-6 py-2.5 text-sm font-semibold text-deepNavy transition-colors hover:bg-deepNavy hover:text-white"
        >
          Back to Orders
        </Link>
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
          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${STATUS_PILL_CLASSES[order.status]}`}
        >
          {STATUS_LABELS[order.status]}
        </span>
      </div>
      <p className="mt-1 text-sm text-neutral-500">
        Placed on {formatDate(order.createdAt)} at {formatClock(order.createdAt)}
      </p>

      {updateError && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {updateError}
        </div>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-lg font-bold text-deepNavy">Items</h2>
            <ul className="mt-4 divide-y divide-neutral-100">
              {order.items?.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-deepNavy">{itemDescription(item)}</p>
                    <p className="text-neutral-500">
                      {item.type === "garment" ? `× ${item.quantity}` : `${item.meters} m total`}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold text-deepNavy">
                    {item.type === "garment"
                      ? `${item.quantity * item.unitPrice} DZD`
                      : `${Math.round((item.meters ?? 0) * item.unitPrice)} DZD`}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-between border-t border-neutral-200 pt-4">
              <span className="font-medium text-deepNavy">Total</span>
              <span className="text-xl font-bold text-deepNavy">{order.totalPrice} DZD</span>
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-lg font-bold text-deepNavy">Delivery details</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-neutral-500">Customer</dt>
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
        </div>

        <aside className="rounded-2xl border border-neutral-200 bg-white p-6">
          <h2 className="text-lg font-bold text-deepNavy">Update status</h2>
          <label htmlFor="status" className="mt-4 mb-1.5 block text-sm font-semibold text-deepNavy">
            Status
          </label>
          <select
            id="status"
            value={order.status}
            disabled={updating}
            onChange={(e) => updateStatus(e.target.value as OrderStatus)}
            className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm font-medium text-deepNavy focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <p className="mt-3 text-xs text-neutral-500">
            {updating ? "Saving..." : "Changing the status saves immediately."}
          </p>
        </aside>
      </div>
    </div>
  );
}