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
  "w-full rounded-lg border border-outline-variant bg-surface-container/60 px-4 py-3 text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const errorClass = "border-error focus:border-error focus:ring-error/20";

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
          className="text-body-md text-on-surface-variant hover:text-primary transition-colors"
        >
          ← Back to Garments
        </Link>
      </div>

      <h1 className="mt-3 text-2xl font-bold tracking-tight text-on-surface">Add Garment</h1>

      {formError && (
        <div
          role="alert"
          className="border-error-container bg-error-container/40 text-on-error-container text-body-md mt-6 rounded-lg border px-4 py-3 font-medium"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 max-w-xl space-y-4">
        <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
          <div className="space-y-4">
            <div>
              <label htmlFor="name" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
                Name
              </label>
              <input
                id="name"
                type="text"
                placeholder="Classic T-Shirt"
                className={fieldClass(Boolean(errors.name))}
                {...register("name")}
              />
              {errors.name && <p className="mt-1.5 text-label-sm font-medium text-error">{errors.name.message}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="type" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
                  Type
                </label>
                <select id="type" className={fieldClass(Boolean(errors.type))} {...register("type")}>
                  {GARMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {formatGarmentType(t)}
                    </option>
                  ))}
                </select>
                {errors.type && <p className="mt-1.5 text-label-sm font-medium text-error">{errors.type.message}</p>}
              </div>

              <div>
                <label htmlFor="basePrice" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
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
                  <p className="mt-1.5 text-label-sm font-medium text-error">{errors.basePrice.message}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="sizesCsv" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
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
                <p className="mt-1.5 text-label-sm font-medium text-error">{errors.sizesCsv.message}</p>
              )}
            </div>

            <label htmlFor="active" className="flex items-center gap-2.5 text-sm font-semibold text-on-surface">
              <input
                id="active"
                type="checkbox"
                className="h-4 w-4 rounded border-outline-variant accent-[#ab3500]"
                {...register("active")}
              />
              Active (available in the shop)
            </label>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold mt-6 rounded-lg px-6 py-3 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Creating..." : "Create Garment"}
          </button>
        </section>
      </form>
    </div>
  );
}