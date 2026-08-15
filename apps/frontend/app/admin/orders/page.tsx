"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { apiGet } from "@/lib/adminApi";
import { formatAmount } from "@/lib/format";
import { STATUS_LABELS, statusLabel, statusPillClass } from "@/lib/orderStatus";
import { SkeletonTable } from "@/components/Skeleton";
import { EmptyState, ErrorBanner } from "@/components/StateUI";
import { AdminCard, AdminPageHeader, FilterChip } from "@/components/admin/AdminUI";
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

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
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
      <AdminPageHeader
        eyebrow="Order management"
        title="Orders"
        description="Manage and track your DTF print orders."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((s) => (
          <FilterChip key={s} active={s === status} onClick={() => changeStatus(s)}>
            {FILTER_LABELS[s]}
          </FilterChip>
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

      <AdminCard className="mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <SkeletonTable rows={8} />
          ) : orders.length === 0 ? (
            <EmptyState
              title="No orders found"
              description="Orders placed by customers will appear here."
            />
          ) : (
            <table className="min-w-full text-left">
              <thead>
                <tr className="bg-surface-container text-label-sm text-on-surface-variant uppercase tracking-wide">
                  <th className="px-5 py-4 font-semibold">Order ID</th>
                  <th className="px-5 py-4 font-semibold">Customer</th>
                  <th className="px-5 py-4 font-semibold">Phone</th>
                  <th className="px-5 py-4 font-semibold">Wilaya</th>
                  <th className="px-5 py-4 font-semibold">Total</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-outline-variant/30 divide-y">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-surface-container/50 transition-colors">
                    <td className="text-body-md text-on-surface px-5 py-4 font-mono text-sm">
                      #{order.id.slice(-6).toUpperCase()}
                    </td>
                    <td className="px-5 py-4">
                      <span className="flex items-center gap-3">
                        <span className="bg-surface-container-highest text-on-surface-variant text-label-sm flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-semibold">
                          {initials(order.customerName)}
                        </span>
                        <span className="text-body-md text-on-surface font-medium">
                          {order.customerName}
                        </span>
                      </span>
                    </td>
                    <td className="text-body-md text-on-surface-variant px-5 py-4" dir="ltr">
                      {order.phone}
                    </td>
                    <td className="text-body-md text-on-surface-variant px-5 py-4">
                      {order.wilaya}
                    </td>
                    <td className="text-body-md text-on-surface px-5 py-4 font-semibold">
                      {formatAmount(order.totalPrice)} DZD
                    </td>
                    <td className="text-body-md text-on-surface-variant px-5 py-4">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`text-label-sm inline-block rounded-full px-3 py-1 font-semibold ${statusPillClass(order.status)}`}
                      >
                        {statusLabel(order.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-label-bold text-primary hover:text-surface-tint inline-flex items-center gap-1 transition-colors"
                      >
                        View
                        <Icon name="chevron_right" size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="border-outline-variant/30 flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4">
          <p className="text-body-md text-on-surface-variant">
            Page {page} of {totalPages} · {total} order{total === 1 ? "" : "s"}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={prevPage}
              aria-label="Previous page"
              className="border-outline-variant text-on-surface hover:border-primary hover:text-primary flex h-9 w-9 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="chevron_left" size={18} />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={nextPage}
              aria-label="Next page"
              className="border-outline-variant text-on-surface hover:border-primary hover:text-primary flex h-9 w-9 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="chevron_right" size={18} />
            </button>
          </div>
        </div>
      </AdminCard>
    </div>
  );
}
