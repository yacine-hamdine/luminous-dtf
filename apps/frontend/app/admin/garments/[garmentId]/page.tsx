"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/adminApi";
import { uploadFile } from "@/lib/api";
import { formatGarmentType, GARMENT_TYPES } from "@/lib/garmentTypes";
import PrintAreaCalibrator from "@/components/admin/PrintAreaCalibrator";
import { SkeletonBar } from "@/components/Skeleton";
import { EmptyState } from "@/components/StateUI";
import type { Garment, GarmentColorVariant, PrintArea } from "@/types";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const inputClass =
  "w-full rounded-lg border border-outline-variant bg-surface-container/60 px-4 py-3 text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const errorClass = "border-error focus:border-error focus:ring-error/20";

const garmentSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  type: z.enum(GARMENT_TYPES, { errorMap: () => ({ message: "Select a type" }) }),
  basePrice: z.coerce.number().int("Enter a whole number").nonnegative("Base price cannot be negative"),
  sizesCsv: z.string().trim().min(1, "Enter at least one size"),
  active: z.boolean(),
});

function GarmentForm({
  garment,
  onSaved,
  onError,
}: {
  garment: Garment;
  onSaved: (garment: Garment) => void;
  onError: (message: string) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof garmentSchema>>({
    resolver: zodResolver(garmentSchema),
    defaultValues: {
      name: garment.name,
      type: garment.type as (typeof GARMENT_TYPES)[number],
      basePrice: garment.basePrice,
      sizesCsv: garment.sizes.join(", "),
      active: garment.active,
    },
  });

  async function onSubmit(values: z.infer<typeof garmentSchema>) {
    try {
      const updated = await apiPatch<Garment>(`/garments/${garment.id}`, {
        name: values.name,
        type: values.type,
        basePrice: values.basePrice,
        active: values.active,
        sizes: values.sizesCsv
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      onSaved(updated);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to update garment");
    }
  }

  const fieldClass = (hasError: boolean) => (hasError ? `${inputClass} ${errorClass}` : inputClass);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
      <h3 className="text-headline-sm text-on-surface">Garment details</h3>
      <div className="mt-4 space-y-4">
        <div>
          <label htmlFor="f-name" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
            Name
          </label>
          <input
            id="f-name"
            type="text"
            className={fieldClass(Boolean(errors.name))}
            {...register("name")}
          />
          {errors.name && <p className="mt-1.5 text-label-sm font-medium text-error">{errors.name.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="f-type" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
              Type
            </label>
            <select id="f-type" className={fieldClass(Boolean(errors.type))} {...register("type")}>
              {GARMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {formatGarmentType(t)}
                </option>
              ))}
            </select>
            {errors.type && <p className="mt-1.5 text-label-sm font-medium text-error">{errors.type.message}</p>}
          </div>

          <div>
            <label htmlFor="f-basePrice" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
              Base price (DZD)
            </label>
            <input
              id="f-basePrice"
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
          <label htmlFor="f-sizes" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
            Sizes <span className="font-normal text-neutral-400">(comma separated)</span>
          </label>
          <input
            id="f-sizes"
            type="text"
            placeholder="S, M, L, XL"
            className={fieldClass(Boolean(errors.sizesCsv))}
            {...register("sizesCsv")}
          />
          {errors.sizesCsv && (
            <p className="mt-1.5 text-label-sm font-medium text-error">{errors.sizesCsv.message}</p>
          )}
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
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold mt-6 rounded-lg px-6 py-3 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Saving..." : "Save Garment"}
      </button>
    </form>
  );
}

function MockupUploader({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFile(file: File | null) {
    setUploadError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please choose an image file.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setUploadError("File is too large — max 10 MB.");
      return;
    }
    setUploading(true);
    try {
      const result = await uploadFile<{ url: string }>("/uploads", file);
      onChange(result.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />

      {value ? (
        <div className="flex items-start gap-4 rounded-2xl border border-outline-variant/40 bg-surface-container p-4">
          <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-lg">
            <Image src={value} alt="Mockup preview" fill sizes="96px" unoptimized className="object-cover" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-on-surface">Mockup uploaded</p>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="mt-2 inline-block rounded-lg border border-outline-variant px-4 py-2 text-sm font-semibold text-on-surface transition-colors hover:border-accent hover:text-primary disabled:opacity-50"
            >
              {uploading ? "Uploading..." : "Replace"}
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(e.dataTransfer.files?.[0] ?? null);
          }}
          onClick={() => fileInputRef.current?.click()}
          className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-accent/60 bg-accent/5 p-6 text-center transition-colors hover:border-accent hover:bg-accent/10"
        >
          <p className="font-semibold text-on-surface">{uploading ? "Uploading..." : "Upload mockup"}</p>
          <p className="text-sm text-on-surface-variant">Click or drop an image, up to 10 MB.</p>
        </div>
      )}

      {uploadError && <p className="mt-2 text-sm font-medium text-red-600">{uploadError}</p>}
    </div>
  );
}

const variantSchema = z.object({
  colorName: z.string().trim().min(1, "Color name is required"),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Enter a hex color like #1f2937"),
  stock: z.string().trim().regex(/^\d+$/, "Enter a whole number 0 or greater"),
});

function VariantForm({
  garmentId,
  initial,
  onDone,
  onCancel,
}: {
  garmentId: string;
  initial?: GarmentColorVariant | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [mockupUrl, setMockupUrl] = useState(initial?.mockupImageUrl ?? "");
  const [printArea, setPrintArea] = useState<PrintArea | null>(initial?.printArea ?? null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof variantSchema>>({
    resolver: zodResolver(variantSchema),
    defaultValues: {
      colorName: initial?.colorName ?? "",
      colorHex: initial?.colorHex ?? "#ffffff",
      stock: String(initial?.stock ?? 0),
    },
  });

  const colorHex = useWatch({ control, name: "colorHex" });
  // <input type="color"> only accepts a full 6-digit hex; feed it a valid value
  // while the text field is mid-edit.
  const swatchValue = /^#[0-9a-fA-F]{6}$/.test(colorHex ?? "") ? colorHex : "#ffffff";

  const fieldClass = (hasError: boolean) => (hasError ? `${inputClass} ${errorClass}` : inputClass);

  async function onSubmit(values: z.infer<typeof variantSchema>) {
    setFormError(null);
    if (!mockupUrl) {
      setFormError("Upload a mockup image first.");
      return;
    }
    if (!printArea) {
      setFormError("Calibrate and save the print area first.");
      return;
    }
    const payload = {
      colorName: values.colorName,
      colorHex: values.colorHex,
      mockupImageUrl: mockupUrl,
      printArea,
      stock: Number(values.stock),
    };
    try {
      if (initial) {
        await apiPatch<GarmentColorVariant>(`/garment-variants/${initial.id}`, payload);
      } else {
        await apiPost<GarmentColorVariant>(`/garments/${garmentId}/variants`, payload);
      }
      onDone();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save variant");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="bg-surface-container-lowest mt-6 rounded-xl p-6 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-headline-sm text-on-surface">{initial ? "Edit variant" : "Add variant"}</h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-body-md text-on-surface-variant hover:text-primary transition-colors"
        >
          Cancel
        </button>
      </div>

      {formError && (
        <div className="border-error-container bg-error-container/40 text-on-error-container text-body-md mt-4 rounded-lg border px-4 py-3 font-medium">
          {formError}
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`v-name-${initial?.id ?? "new"}`} className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
            Color name
          </label>
          <input
            id={`v-name-${initial?.id ?? "new"}`}
            type="text"
            placeholder="Black"
            className={fieldClass(Boolean(errors.colorName))}
            {...register("colorName")}
          />
          {errors.colorName && (
            <p className="mt-1.5 text-label-sm font-medium text-error">{errors.colorName.message}</p>
          )}
        </div>

        <div>
          <label htmlFor={`v-hex-${initial?.id ?? "new"}`} className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
            Color
          </label>
          <div className="flex items-center gap-3">
            <input
              id={`v-hex-${initial?.id ?? "new"}`}
              type="color"
              aria-label="Pick colour"
              value={swatchValue}
              onChange={(e) =>
                setValue("colorHex", e.target.value, { shouldValidate: true, shouldDirty: true })
              }
              className="h-11 w-14 cursor-pointer rounded-lg border border-outline-variant p-1"
            />
            <input
              type="text"
              placeholder="#1f2937"
              aria-label="Colour hex value"
              aria-invalid={Boolean(errors.colorHex)}
              className={fieldClass(Boolean(errors.colorHex))}
              {...register("colorHex")}
            />
          </div>
          {errors.colorHex && (
            <p className="mt-1.5 text-label-sm font-medium text-error">{errors.colorHex.message}</p>
          )}
        </div>
      </div>

      <div className="mt-4 max-w-xs">
        <label htmlFor={`v-stock-${initial?.id ?? "new"}`} className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
          Stock
        </label>
        <input
          id={`v-stock-${initial?.id ?? "new"}`}
          type="number"
          min={0}
          step={1}
          className={fieldClass(Boolean(errors.stock))}
          {...register("stock")}
        />
        {errors.stock && <p className="mt-1.5 text-label-sm font-medium text-error">{errors.stock.message}</p>}
      </div>

      <div className="mt-5">
        <p className="mb-2 text-sm font-semibold text-on-surface">Mockup image</p>
        <MockupUploader value={mockupUrl} onChange={setMockupUrl} />
      </div>

      {mockupUrl && (
        <div className="mt-5">
          <p className="mb-2 text-sm font-semibold text-on-surface">Print area</p>
          <PrintAreaCalibrator mockupUrl={mockupUrl} initialPrintArea={printArea} onSave={setPrintArea} />
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold mt-6 rounded-lg px-6 py-3 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Saving..." : initial ? "Save Variant" : "Add Variant"}
      </button>
    </form>
  );
}

export default function AdminGarmentDetailPage() {
  const params = useParams<{ garmentId: string }>();
  const garmentId = params.garmentId;

  const [garment, setGarment] = useState<Garment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editVariant, setEditVariant] = useState<GarmentColorVariant | null | undefined>(undefined);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiGet<Garment>(`/garments/${garmentId}`)
      .then((data) => {
        if (!cancelled) {
          setGarment(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load garment");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [garmentId, retryKey]);

  async function refresh() {
    const data = await apiGet<Garment>(`/garments/${garmentId}`);
    setGarment(data);
  }

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  }, []);

  async function handleDeleteVariant(variant: GarmentColorVariant) {
    if (!window.confirm(`Delete variant "${variant.colorName}"? This cannot be undone.`)) return;
    setActionError(null);
    try {
      await apiDelete(`/garment-variants/${variant.id}`);
      await refresh();
      showToast("Variant deleted");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete variant");
    }
  }

  async function handleVariantSaved(message: string) {
    try {
      await refresh();
      setEditVariant(undefined);
      showToast(message);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to refresh garment");
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <SkeletonBar className="h-6 w-40" />
          <SkeletonBar className="mt-2 h-4 w-64" />
        </div>
        <div className="grid items-start gap-6 xl:grid-cols-[1fr_400px]">
          <div className="space-y-6">
            <SkeletonBar className="h-96 w-full rounded-2xl" />
            <SkeletonBar className="h-64 w-full rounded-2xl" />
          </div>
          <SkeletonBar className="hidden h-96 rounded-2xl xl:block" />
        </div>
      </div>
    );
  }

  if (error || !garment) {
    return (
      <div className="rounded-2xl border border-outline-variant/40 bg-white px-6 py-16 text-center">
        <h2 className="text-headline-md text-on-surface">Garment not found</h2>
        <p className="mt-3 text-on-surface-variant">{error ?? "This garment could not be loaded."}</p>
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
            href="/admin/garments"
            className="border-outline-variant text-on-surface hover:bg-surface-container text-label-bold rounded-lg border-2 px-6 py-3 transition-colors"
          >
            Back to Garments
          </Link>
        </div>
      </div>
    );
  }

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

      <h2 className="text-headline-md text-on-surface mt-3">{garment.name}</h2>

      {actionError && (
        <div
          role="alert"
          className="border-error-container bg-error-container/40 text-on-error-container text-body-md mt-6 rounded-lg border px-4 py-3 font-medium"
        >
          {actionError}
        </div>
      )}

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <GarmentForm
            garment={garment}
            onSaved={(updated) => {
              setGarment(updated);
              showToast("Garment updated");
            }}
            onError={setActionError}
          />

          <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-headline-sm text-on-surface">Color Variants</h3>
              <button
                type="button"
                onClick={() => setEditVariant(null)}
                className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold inline-flex items-center gap-2 rounded-lg px-4 py-2.5 transition-colors"
              >
                Add Variant
              </button>
            </div>

            {garment.variants && garment.variants.length > 0 ? (
              <ul className="mt-4 divide-y divide-outline-variant/30">
                {garment.variants.map((variant) => (
                  <li key={variant.id} className="flex items-center gap-4 py-3">
                    <span
                      className="h-8 w-8 shrink-0 rounded-full border border-outline-variant/40"
                      style={{ backgroundColor: variant.colorHex }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-on-surface">{variant.colorName}</p>
                      <p className="text-sm text-on-surface-variant">
                        Stock {variant.stock} ·{" "}
                        <span className="font-mono text-on-surface-variant">{variant.colorHex}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditVariant(variant)}
                      className="text-label-bold text-primary hover:text-surface-tint transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteVariant(variant)}
                      className="text-sm font-medium text-on-surface-variant transition-colors hover:text-red-600"
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No color variants yet"
                description="Add a color variant with a mockup and print area."
                className="py-10"
              />
            )}
          </section>

          {editVariant !== undefined && (
            <VariantForm
              garmentId={garmentId}
              key={editVariant?.id ?? "new"}
              initial={editVariant}
              onCancel={() => setEditVariant(undefined)}
              onDone={() => handleVariantSaved(editVariant ? "Variant updated" : "Variant added")}
            />
          )}
        </div>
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