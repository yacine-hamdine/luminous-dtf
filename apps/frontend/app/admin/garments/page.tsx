"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiPatch } from "@/lib/adminApi";
import { formatGarmentType } from "@/lib/garmentTypes";
import { SkeletonTable } from "@/components/Skeleton";
import { EmptyState, ErrorBanner } from "@/components/StateUI";
import type { Garment } from "@/types";

export default function AdminGarmentsPage() {
  const [garments, setGarments] = useState<Garment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [togglingId, setTogglingId] = useState<string | null>(null);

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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-deepNavy">Garments</h1>
        <Link
          href="/admin/garments/new"
          className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28]"
        >
          Add Garment
        </Link>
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
          <SkeletonTable rows={6} />
        ) : garments.length === 0 ? (
          <EmptyState
            title="No garments yet"
            description="Add your first garment to start selling on the storefront."
            action={
              <Link
                href="/admin/garments/new"
                className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28]"
              >
                Add Garment
              </Link>
            }
          />
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Base price</th>
                <th className="px-4 py-3 font-semibold">Variants</th>
                <th className="px-4 py-3 font-semibold">Active</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {garments.map((garment) => (
                <tr key={garment.id} className="border-b border-neutral-100 last:border-b-0">
                  <td className="px-4 py-3 font-medium text-deepNavy">{garment.name}</td>
                  <td className="px-4 py-3 text-neutral-600">{formatGarmentType(garment.type)}</td>
                  <td className="px-4 py-3 text-neutral-600">{garment.basePrice} DZD</td>
                  <td className="px-4 py-3 text-neutral-600">{garment.variants?.length ?? 0}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={garment.active}
                      disabled={togglingId === garment.id}
                      onClick={() => toggleActive(garment)}
                      className={
                        garment.active
                          ? "relative h-6 w-11 rounded-full bg-emerald-500 transition-colors disabled:opacity-50"
                          : "relative h-6 w-11 rounded-full bg-neutral-300 transition-colors disabled:opacity-50"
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
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/garments/${garment.id}`}
                      className="font-semibold text-accent transition-colors hover:text-[#e55b28]"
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