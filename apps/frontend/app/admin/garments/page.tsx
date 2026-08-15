"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiPatch } from "@/lib/adminApi";
import { formatGarmentType } from "@/lib/garmentTypes";
import { SkeletonTable } from "@/components/Skeleton";
import { EmptyState, ErrorBanner } from "@/components/StateUI";
import { AdminPageHeader, AdminStat } from "@/components/admin/AdminUI";
import Icon from "@/components/Icon";
import { formatAmount } from "@/lib/format";
import type { Garment } from "@/types";

export default function AdminGarmentsPage() {
  const [garments, setGarments] = useState<Garment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const liveCount = garments.filter((g) => g.active).length;
  const variantCount = garments.reduce((sum, g) => sum + (g.variants?.length ?? 0), 0);
  const outOfStockCount = garments.reduce(
    (sum, g) => sum + (g.variants ?? []).filter((v) => v.stock <= 0).length,
    0,
  );

  useEffect(() => {
    let cancelled = false;
    apiGet<Garment[]>("/admin/garments")
      .then((data) => {
        if (!cancelled) {
          setGarments(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load garments");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  async function toggleActive(garment: Garment) {
    setTogglingId(garment.id);
    setError(null);
    try {
      const updated = await apiPatch<Garment>(`/garments/${garment.id}`, {
        active: !garment.active,
      });
      setGarments((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update garment");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Catalog management"
        title="Garments"
        description="Manage the blanks customers can print on."
        action={
          <Link
            href="/admin/garments/new"
            className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold inline-flex items-center gap-2 rounded-lg px-5 py-3 shadow-sm transition-colors"
          >
            <Icon name="plus" size={18} />
            Add Garment
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <AdminStat label="Garments live" value={liveCount} icon="inventory" />
        <AdminStat label="Colour variants" value={variantCount} icon="layers" />
        <AdminStat
          label="Out of stock"
          value={outOfStockCount}
          icon="warning"
          tone={outOfStockCount > 0 ? "alert" : "default"}
        />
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

      <div className="bg-surface-container-lowest mt-6 overflow-x-auto rounded-xl shadow-sm">
        {loading ? (
          <SkeletonTable rows={6} />
        ) : garments.length === 0 ? (
          <EmptyState
            title="No garments yet"
            description="Add your first garment to start selling on the storefront."
            action={
              <Link
                href="/admin/garments/new"
                className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold inline-flex items-center gap-2 rounded-lg px-5 py-3 shadow-sm transition-colors"
              >
                Add Garment
              </Link>
            }
          />
        ) : (
          <table className="min-w-full text-left">
            <thead>
              <tr className="bg-surface-container text-label-sm text-on-surface-variant uppercase tracking-wide">
                <th className="px-5 py-4 font-semibold">Name</th>
                <th className="px-5 py-4 font-semibold">Type</th>
                <th className="px-5 py-4 font-semibold">Base price</th>
                <th className="px-5 py-4 font-semibold">Variants</th>
                <th className="px-5 py-4 font-semibold">Active</th>
                <th className="px-5 py-4 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {garments.map((garment) => (
                <tr key={garment.id} className="hover:bg-surface-container/50 transition-colors">
                  <td className="text-body-md text-on-surface px-5 py-4 font-medium">{garment.name}</td>
                  <td className="text-body-md text-on-surface-variant px-5 py-4">{formatGarmentType(garment.type)}</td>
                  <td className="text-body-md text-on-surface-variant px-5 py-4">{formatAmount(garment.basePrice)} DZD</td>
                  <td className="text-body-md text-on-surface-variant px-5 py-4">{garment.variants?.length ?? 0}</td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={garment.active}
                      disabled={togglingId === garment.id}
                      onClick={() => toggleActive(garment)}
                      className={
                        garment.active
                          ? "relative h-6 w-11 rounded-full bg-primary transition-colors disabled:opacity-50"
                          : "relative h-6 w-11 rounded-full bg-surface-container-highest transition-colors disabled:opacity-50"
                      }
                    >
                      <span
                        className={
                          garment.active
                            ? "absolute top-0.5 left-[22px] h-5 w-5 rounded-full bg-white shadow"
                            : "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow"
                        }
                      />
                    </button>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/admin/garments/${garment.id}`}
                      className="text-label-bold text-primary hover:text-surface-tint transition-colors"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}