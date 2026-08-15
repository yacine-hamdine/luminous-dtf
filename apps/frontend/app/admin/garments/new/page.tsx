"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiPost } from "@/lib/adminApi";
import { formatGarmentType, GARMENT_TYPES } from "@/lib/garmentTypes";
import type { Garment } from "@/types";

const garmentSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  type: z.enum(GARMENT_TYPES, { errorMap: () => ({ message: "Select a type" }) }),
  basePrice: z.coerce.number().int("Enter a whole number").nonnegative("Base price cannot be negative"),
  sizesCsv: z.string().trim().min(1, "Enter at least one size"),
  active: z.boolean(),
});

type GarmentFormValues = z.infer<typeof garmentSchema>;

const inputClass =
  "w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm font-medium text-deepNavy placeholder:text-neutral-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";
const errorClass = "border-red-400 focus:border-red-400 focus:ring-red-300";

export default function AdminNewGarmentPage() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GarmentFormValues>({
    resolver: zodResolver(garmentSchema),
    defaultValues: { type: "t-shirt", basePrice: 0, sizesCsv: "", active: true },
  });

  async function onSubmit(values: GarmentFormValues) {
    setFormError(null);
    try {
      const sizes = values.sizesCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      if (sizes.length === 0) {
        setFormError("Enter at least one size");
        return;
      }

      const garment = await apiPost<Garment>("/garments", {
        name: values.name,
        type: values.type,
        basePrice: values.basePrice,
        sizes,
        // Previously omitted, so unchecking "Active" still created a live garment.
        active: values.active,
      });
      router.push(`/admin/garments/${garment.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create garment");
    }
  }

  const fieldClass = (hasError: boolean) => (hasError ? `${inputClass} ${errorClass}` : inputClass);

  return (
    <div>
      <div>
        <Link
          href="/admin/garments"
          className="text-sm font-medium text-neutral-500 transition-colors hover:text-accent"
        >
          ← Back to Garments
        </Link>
      </div>

      <h1 className="mt-3 text-2xl font-bold tracking-tight text-deepNavy">Add Garment</h1>

      {formError && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 max-w-xl space-y-4">
        <section className="rounded-2xl border border-neutral-200 bg-white p-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                Name
              </label>
              <input
                id="name"
                type="text"
                placeholder="Classic T-Shirt"
                className={fieldClass(Boolean(errors.name))}
                {...register("name")}
              />
              {errors.name && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.name.message}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="type" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                  Type
                </label>
                <select id="type" className={fieldClass(Boolean(errors.type))} {...register("type")}>
                  {GARMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {formatGarmentType(t)}
                    </option>
                  ))}
                </select>
                {errors.type && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.type.message}</p>}
              </div>

              <div>
                <label htmlFor="basePrice" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                  Base price (DZD)
                </label>
                <input
                  id="basePrice"
                  type="number"
                  min={0}
                  step={1}
                  className={fieldClass(Boolean(errors.basePrice))}
                  {...register("basePrice")}
                />
                {errors.basePrice && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{errors.basePrice.message}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="sizesCsv" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                Sizes <span className="font-normal text-neutral-400">(comma separated)</span>
              </label>
              <input
                id="sizesCsv"
                type="text"
                placeholder="S, M, L, XL"
                className={fieldClass(Boolean(errors.sizesCsv))}
                {...register("sizesCsv")}
              />
              {errors.sizesCsv && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.sizesCsv.message}</p>
              )}
            </div>

            <label htmlFor="active" className="flex items-center gap-2.5 text-sm font-semibold text-deepNavy">
              <input
                id="active"
                type="checkbox"
                className="h-4 w-4 rounded border-neutral-300 accent-accent"
                {...register("active")}
              />
              Active (available in the shop)
            </label>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-6 rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#e55b28] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Creating..." : "Create Garment"}
          </button>
        </section>
      </form>
    </div>
  );
}