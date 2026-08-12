"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/adminApi";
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
  "w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm font-medium text-deepNavy placeholder:text-neutral-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";
const errorClass = "border-red-400 focus:border-red-400 focus:ring-red-300";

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
    <form onSubmit={handleSubmit(onSubmit)} className="rounded-2xl border border-neutral-200 bg-white p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-deepNavy">{roll ? "Edit roll" : "New roll"}</h2>
        <button
          type="button"
          onClick={onCancel}
          className="text-sm font-medium text-neutral-500 transition-colors hover:text-accent"
        >
          Cancel
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="f-name" className="mb-1.5 block text-sm font-semibold text-deepNavy">
            Name
          </label>
          <input
            id="f-name"
            type="text"
            className={errors.name ? `${inputClass} ${errorClass}` : inputClass}
            {...register("name")}
          />
          {errors.name && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="f-width" className="mb-1.5 block text-sm font-semibold text-deepNavy">
            Width (cm)
          </label>
          <input
            id="f-width"
            type="number"
            min={1}
            step={1}
            className={errors.widthCm ? `${inputClass} ${errorClass}` : inputClass}
            {...register("widthCm")}
          />
          {errors.widthCm && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.widthCm.message}</p>}
        </div>

        <div>
          <label htmlFor="f-price" className="mb-1.5 block text-sm font-semibold text-deepNavy">
            Price per meter (DZD)
          </label>
          <input
            id="f-price"
            type="number"
            min={0}
            step={1}
            className={errors.pricePerMeter ? `${inputClass} ${errorClass}` : inputClass}
            {...register("pricePerMeter")}
          />
          {errors.pricePerMeter && (
            <p className="mt-1.5 text-xs font-medium text-red-600">{errors.pricePerMeter.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="f-stock" className="mb-1.5 block text-sm font-semibold text-deepNavy">
            Stock (meters)
          </label>
          <input
            id="f-stock"
            type="number"
            min={0}
            step={0.5}
            className={errors.stockMeters ? `${inputClass} ${errorClass}` : inputClass}
            {...register("stockMeters")}
          />
          {errors.stockMeters && (
            <p className="mt-1.5 text-xs font-medium text-red-600">{errors.stockMeters.message}</p>
          )}
        </div>
      </div>

      <label htmlFor="f-active" className="flex items-center gap-2.5 text-sm font-semibold text-deepNavy">
        <input
          id="f-active"
          type="checkbox"
          className="h-4 w-4 rounded border-neutral-300 accent-accent"
          {...register("active")}
        />
        Active (available in the shop)
      </label>

      <div className="mt-6 flex gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Saving..." : "Save Roll"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border-2 border-deepNavy px-5 py-2.5 text-sm font-semibold text-deepNavy transition-colors hover:bg-deepNavy hover:text-white"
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
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [editingRoll, setEditingRoll] = useState<DTFRoll | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiGet<DTFRoll[]>("/admin/dtf-rolls")
      .then((data) => {
        if (!cancelled) {
          setRolls(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load rolls");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function refresh() {
    const data = await apiGet<DTFRoll[]>("/admin/dtf-rolls");
    setRolls(data);
  }

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  }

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
      await apiDelete(`/dtf-rolls/${roll.id}`);
      await refresh();
      showToast("Roll deleted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete roll");
    }
  }

  function handleSaved() {
    setEditingRoll(null);
    showToast(editingRoll ? "Roll updated" : "Roll created");
    refresh();
  }

  function handleError(message: string) {
    setError(message);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-deepNavy">DTF Rolls</h1>
        <button
          type="button"
          onClick={() => setEditingRoll({ id: "", name: "", widthCm: 0, pricePerMeter: 0, stockMeters: 0, active: true })}
          className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28]"
        >
          Add Roll
        </button>
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {editingRoll && (
        <div className="mt-6">
          <RollForm
            roll={editingRoll.id ? editingRoll : null}
            onSaved={handleSaved}
            onCancel={() => setEditingRoll(null)}
            onError={handleError}
          />
        </div>
      )}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
        {loading ? (
          <p className="p-8 text-center text-neutral-500">Loading rolls...</p>
        ) : rolls.length === 0 ? (
          <p className="p-8 text-center text-neutral-500">No rolls found.</p>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Width (cm)</th>
                <th className="px-4 py-3 font-semibold">Price/m (DZD)</th>
                <th className="px-4 py-3 font-semibold">Stock (m)</th>
                <th className="px-4 py-3 font-semibold">Active</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rolls.map((roll) => (
                <tr key={roll.id} className="border-b border-neutral-100 last:border-b-0">
                  <td className="px-4 py-3 font-medium text-deepNavy">{roll.name}</td>
                  <td className="px-4 py-3 text-neutral-600">{roll.widthCm} cm</td>
                  <td className="px-4 py-3 text-neutral-600">{roll.pricePerMeter} DZD/m</td>
                  <td className="px-4 py-3 text-neutral-600">{roll.stockMeters % 1 === 0 ? roll.stockMeters : roll.stockMeters.toFixed(1)} m</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={roll.active}
                      disabled={togglingId === roll.id}
                      onClick={() => toggleActive(roll)}
                      className={
                        roll.active
                          ? "relative h-6 w-11 rounded-full bg-emerald-500 transition-colors disabled:opacity-50"
                          : "relative h-6 w-11 rounded-full bg-neutral-300 transition-colors disabled:opacity-50"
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
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setEditingRoll(roll)}
                      className="text-sm font-semibold text-accent transition-colors hover:text-[#e55b28]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(roll)}
                      className="ml-3 text-sm font-medium text-neutral-500 transition-colors hover:text-red-600"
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
        <div className="fixed bottom-6 right-6 z-50 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(16,185,129,0.35)]">
          {toast}
        </div>
      )}
    </div>
  );
}