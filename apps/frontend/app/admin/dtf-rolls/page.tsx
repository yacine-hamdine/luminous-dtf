"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/adminApi";
import { SkeletonTable } from "@/components/Skeleton";
import { EmptyState, ErrorBanner } from "@/components/StateUI";
import { AdminPageHeader, AdminStat } from "@/components/admin/AdminUI";
import Icon from "@/components/Icon";
import { formatAmount, formatMeters } from "@/lib/format";
import type { DTFRoll } from "@/types";

const rollSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  widthCm: z.coerce.number().int().positive("Width must be a positive integer"),
  pricePerMeter: z.coerce.number().int().nonnegative("Price per meter cannot be negative"),
  stockMeters: z.coerce.number().nonnegative("Stock cannot be negative"),
  active: z.boolean(),
});

type RollFormValues = z.infer<typeof rollSchema>;

const inputClass =
  "w-full rounded-lg border border-outline-variant bg-surface-container/60 px-4 py-3 text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const errorClass = "border-error focus:border-error focus:ring-error/20";

function RollForm({
  roll,
  onSaved,
  onCancel,
  onError,
}: {
  roll: DTFRoll | null;
  onSaved: (roll: DTFRoll) => void;
  onCancel: () => void;
  onError: (message: string) => void;
}) {
  const isEditing = roll !== null;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RollFormValues>({
    resolver: zodResolver(rollSchema),
    defaultValues: {
      name: roll?.name ?? "",
      widthCm: roll?.widthCm ?? 0,
      pricePerMeter: roll?.pricePerMeter ?? 0,
      stockMeters: roll?.stockMeters ?? 0,
      active: roll?.active ?? true,
    },
  });

  async function onSubmit(values: RollFormValues) {
    try {
      const data = isEditing
        ? await apiPatch<DTFRoll>(`/dtf-rolls/${roll!.id}`, values)
        : await apiPost<DTFRoll>("/dtf-rolls", values);
      onSaved(data);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to save roll");
    }
  }

  const fieldClass = (hasError: boolean) => (hasError ? `${inputClass} ${errorClass}` : inputClass);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-headline-sm text-on-surface">{roll ? "Edit roll" : "New roll"}</h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-body-md text-on-surface-variant hover:text-primary transition-colors"
        >
          Cancel
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="f-name" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
            Name
          </label>
          <input id="f-name" type="text" className={fieldClass(Boolean(errors.name))} {...register("name")} />
          {errors.name && <p className="mt-1.5 text-label-sm font-medium text-error">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="f-width" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
            Width (cm)
          </label>
          <input id="f-width" type="number" min={1} step={1} className={fieldClass(Boolean(errors.widthCm))} {...register("widthCm")} />
          {errors.widthCm && <p className="mt-1.5 text-label-sm font-medium text-error">{errors.widthCm.message}</p>}
        </div>

        <div>
          <label htmlFor="f-price" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
            Price per meter (DZD)
          </label>
          <input id="f-price" type="number" min={0} step={1} className={fieldClass(Boolean(errors.pricePerMeter))} {...register("pricePerMeter")} />
          {errors.pricePerMeter && (
            <p className="mt-1.5 text-label-sm font-medium text-error">{errors.pricePerMeter.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="f-stock" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
            Stock (meters)
          </label>
          <input id="f-stock" type="number" min={0} step={0.5} className={fieldClass(Boolean(errors.stockMeters))} {...register("stockMeters")} />
          {errors.stockMeters && (
            <p className="mt-1.5 text-label-sm font-medium text-error">{errors.stockMeters.message}</p>
          )}
        </div>
      </div>

      <label htmlFor="f-active" className="flex items-center gap-2.5 text-sm font-semibold text-on-surface">
        <input
          id="f-active"
          type="checkbox"
          className="h-4 w-4 rounded border-outline-variant accent-[#ab3500]"
          {...register("active")}
        />
        Active (available in the shop)
      </label>

      <div className="mt-6 flex gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold rounded-lg px-5 py-3 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving..." : "Save Roll"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="border-outline-variant text-on-surface hover:bg-surface-container text-label-bold rounded-lg border-2 px-5 py-3 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function AdminDtfRollsPage() {
  const [rolls, setRolls] = useState<DTFRoll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [editingRoll, setEditingRoll] = useState<DTFRoll | null>(null);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeCount = rolls.filter((r) => r.active).length;
  const totalMeters = rolls.reduce((sum, r) => sum + r.stockMeters, 0);
  const lowStockCount = rolls.filter((r) => r.stockMeters < 5).length;

  useEffect(() => {
    let cancelled = false;
    apiGet<DTFRoll[]>("/admin/dtf-rolls")
      .then((data) => {
        if (!cancelled) {
          setRolls(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load rolls");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  const refresh = useCallback(async () => {
    const data = await apiGet<DTFRoll[]>("/admin/dtf-rolls");
    setRolls(Array.isArray(data) ? data : []);
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  async function toggleActive(roll: DTFRoll) {
    setTogglingId(roll.id);
    setError(null);
    try {
      const updated = await apiPatch<DTFRoll>(`/dtf-rolls/${roll.id}`, { active: !roll.active });
      setRolls((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      showToast(`Roll ${updated.active ? "activated" : "deactivated"}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update roll");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(roll: DTFRoll) {
    if (!window.confirm(`Delete roll "${roll.name}"? This cannot be undone.`)) return;
    setError(null);
    try {
      const result = await apiDelete<{ retired?: boolean; message?: string } | void>(
        `/dtf-rolls/${roll.id}`,
      );
      await refresh();
      // The API deactivates rather than deletes rolls that appear in orders.
      showToast(result && result.retired ? "Roll deactivated (used in orders)" : "Roll deleted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete roll");
    }
  }

  async function handleSaved() {
    // `editingRoll` was an object even when adding a roll, so this always said
    // "updated". Use the explicit creating flag instead.
    const wasCreating = creating;
    setEditingRoll(null);
    setCreating(false);
    showToast(wasCreating ? "Roll created" : "Roll updated");
    try {
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh rolls");
    }
  }

  function handleError(message: string) {
    setError(message);
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Inventory"
        title="DTF Rolls"
        description="Transfer film sold by the meter."
        action={
          <button
            type="button"
            onClick={() => {
              setEditingRoll(null);
              setCreating(true);
            }}
            className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold inline-flex items-center gap-2 rounded-lg px-5 py-3 shadow-sm transition-colors"
          >
            <Icon name="plus" size={18} />
            Add Roll
          </button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <AdminStat label="Rolls active" value={activeCount} icon="layers" />
        <AdminStat label="Total stock" value={`${formatMeters(totalMeters)} m`} icon="inventory" />
        <AdminStat
          label="Low stock alerts"
          value={lowStockCount}
          icon="warning"
          tone={lowStockCount > 0 ? "alert" : "default"}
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

      {(creating || editingRoll) && (
        <div className="mt-6">
          <RollForm
            // Keyed so switching between rows remounts the form; without it the
            // previous roll's defaultValues stayed on screen.
            key={editingRoll?.id ?? "new"}
            roll={editingRoll}
            onSaved={handleSaved}
            onCancel={() => {
              setEditingRoll(null);
              setCreating(false);
            }}
            onError={handleError}
          />
        </div>
      )}

      <div className="bg-surface-container-lowest mt-6 overflow-x-auto rounded-xl shadow-sm">
        {loading ? (
          <SkeletonTable rows={6} />
        ) : rolls.length === 0 ? (
          <EmptyState
            title="No DTF rolls yet"
            description="Add film rolls by the meter to sell on the storefront."
          />
        ) : (
          <table className="min-w-full text-left">
            <thead>
              <tr className="bg-surface-container text-label-sm text-on-surface-variant uppercase tracking-wide">
                <th className="px-5 py-4 font-semibold">Name</th>
                <th className="px-5 py-4 font-semibold">Width (cm)</th>
                <th className="px-5 py-4 font-semibold">Price/m (DZD)</th>
                <th className="px-5 py-4 font-semibold">Stock (m)</th>
                <th className="px-5 py-4 font-semibold">Active</th>
                <th className="px-5 py-4 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {rolls.map((roll) => (
                <tr key={roll.id} className="hover:bg-surface-container/50 transition-colors">
                  <td className="text-body-md text-on-surface px-5 py-4 font-medium">{roll.name}</td>
                  <td className="text-body-md text-on-surface-variant px-5 py-4">{roll.widthCm} cm</td>
                  <td className="text-body-md text-on-surface-variant px-5 py-4">{formatAmount(roll.pricePerMeter)} DZD/m</td>
                  <td className="text-body-md text-on-surface-variant px-5 py-4">{formatMeters(roll.stockMeters)} m</td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={roll.active}
                      disabled={togglingId === roll.id}
                      onClick={() => toggleActive(roll)}
                      className={
                        roll.active
                          ? "relative h-6 w-11 rounded-full bg-primary transition-colors disabled:opacity-50"
                          : "relative h-6 w-11 rounded-full bg-surface-container-highest transition-colors disabled:opacity-50"
                      }
                    >
                      <span
                        className={
                          roll.active
                            ? "absolute top-0.5 left-[22px] h-5 w-5 rounded-full bg-white shadow"
                            : "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow"
                        }
                      />
                    </button>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setCreating(false);
                        setEditingRoll(roll);
                      }}
                      className="text-label-bold text-primary hover:text-surface-tint transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(roll)}
                      className="text-label-bold text-on-surface-variant hover:text-error ml-3 transition-colors"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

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