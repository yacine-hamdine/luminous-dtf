"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/adminApi";
import { STATUS_LABELS, statusLabel, statusPillClass } from "@/lib/orderStatus";
import { SkeletonTable } from "@/components/Skeleton";
import { EmptyState, ErrorBanner } from "@/components/StateUI";
import type { Order, OrderStatus } from "@/types";

const STATUS_FILTERS: ("all" | OrderStatus)[] = [
  "all",
  "pending",
  "confirmed",
  "printing",
  "shipped",
  "delivered",
  "cancelled",
];

const FILTER_LABELS: Record<"all" | OrderStatus, string> = {
  all: "All",
  ...STATUS_LABELS,
};

const PAGE_SIZE = 10;

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function AdminOrdersPage() {
  const [status, setStatus] = useState<"all" | OrderStatus>("all");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (status !== "all") params.set("status", status);

    apiGet<{ orders: Order[]; total: number }>(`/admin/orders?${params.toString()}`)
      .then((data) => {
        if (!cancelled) {
          setOrders(Array.isArray(data.orders) ? data.orders : []);
          setTotal(typeof data.total === "number" ? data.total : 0);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load orders");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, page, retryKey]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function changeStatus(next: "all" | OrderStatus) {
    // Guard on no-op transitions: previously clicking the already-active filter
    // set loading = true without changing any effect dependency, so the fetch
    // never re-ran and the table stayed on the skeleton forever.
    if (next === status) return;
    setStatus(next);
    setPage(1);
    setLoading(true);
    setError(null);
  }

  function prevPage() {
    if (page <= 1) return;
    setPage(page - 1);
    setLoading(true);
    setError(null);
  }

  function nextPage() {
    if (page >= totalPages) return;
    setPage(page + 1);
    setLoading(true);
    setError(null);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-deepNavy">Orders</h1>

      <div className="mt-5 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => changeStatus(s)}
            className={
              s === status
                ? "rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white"
                : "rounded-full border border-neutral-300 px-4 py-2 text-sm font-medium text-deepNavy transition-colors hover:border-accent hover:text-accent"
            }
          >
            {FILTER_LABELS[s]}
          </button>
        ))}
      </div>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => {
            setLoading(true);
            setError(null);
            setRetryKey((k) => k + 1);
          }}
        />
      )}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
        {loading ? (
          <SkeletonTable rows={8} />
        ) : orders.length === 0 ? (
          <EmptyState
            title="No orders found"
            description="Orders placed by customers will appear here."
          />
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 font-semibold">Wilaya</th>
                <th className="px-4 py-3 font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-neutral-100 last:border-b-0">
                  <td className="px-4 py-3 font-mono text-xs text-neutral-600">#{order.id.slice(-6)}</td>
                  <td className="px-4 py-3 font-medium text-deepNavy">{order.customerName}</td>
                  <td className="px-4 py-3 text-neutral-600">{order.phone}</td>
                  <td className="px-4 py-3 text-neutral-600">{order.wilaya}</td>
                  <td className="px-4 py-3 font-semibold text-deepNavy">{order.totalPrice} DZD</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusPillClass(order.status)}`}
                    >
                      {statusLabel(order.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-neutral-600">{formatDate(order.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="font-semibold text-accent transition-colors hover:text-[#e55b28]"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between">
        <p className="text-sm text-neutral-500">
          Page {page} of {totalPages} · {total} order{total === 1 ? "" : "s"}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={prevPage}
            className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-deepNavy transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={nextPage}
            className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-deepNavy transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}