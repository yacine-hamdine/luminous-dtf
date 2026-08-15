"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiPost } from "@/lib/api";
import { PHONE_REGEX, WILAYAS } from "@/lib/wilayas";
import { getTotalPrice, useCartStore } from "@/store/cart";
import { SkeletonBar } from "@/components/Skeleton";
import { EmptyState } from "@/components/StateUI";
import type { Order } from "@/types";

const checkoutSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(1, "Full name is required"),
  phone: z
    .string()
    .trim()
    // The placeholder shows "06 12 34 56 78", so spaces, dots and dashes are
    // stripped before validating rather than rejected.
    .transform((v) => v.replace(/[\s.-]/g, ""))
    .refine((v) => PHONE_REGEX.test(v), {
      message: "Enter a valid Algerian mobile number (05/06/07 followed by 8 digits)",
    }),
  wilaya: z.enum(WILAYAS, { errorMap: () => ({ message: "Select your wilaya" }) }),
  commune: z.string().trim().min(1, "Commune is required"),
  address: z.string().trim().min(1, "Delivery address is required"),
  notes: z.string().optional(),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

const inputClass =
  "w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm font-medium text-deepNavy placeholder:text-neutral-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";
const errorClass =
  "border-red-400 focus:border-red-400 focus:ring-red-300";

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const clear = useCartStore((state) => state.clear);
  const hasHydrated = useCartStore((state) => state._hasHydrated);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { notes: "" },
  });

  const [formError, setFormError] = useState<string | null>(null);
  const total = useMemo(() => getTotalPrice(items), [items]);

  if (!hasHydrated) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:py-14">
        <SkeletonBar className="h-9 w-48" />
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
          <SkeletonBar className="h-96 rounded-2xl" />
          <SkeletonBar className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-20">
        <h1 className="text-center text-3xl font-bold tracking-tight text-deepNavy">Checkout</h1>
        <EmptyState
          title="Your cart is empty"
          description="Add items to your cart before checking out."
          action={
            <Link
              href="/shop"
              className="rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#e55b28]"
            >
              Continue Shopping
            </Link>
          }
        />
      </div>
    );
  }

  const onSubmit = async (values: CheckoutFormValues) => {
    setFormError(null);

    const missingDesign = items.some((i) =>
      i.type === "garment"
        ? !(i.garmentColorVariantId && i.designImageUrl && i.previewImageUrl)
        : !i.dtfRollId,
    );
    if (missingDesign) {
      setFormError("Some items in your cart are missing details. Please review your cart before checking out.");
      return;
    }

    try {
      const order = await apiPost<Order>("/orders", {
        customerName: values.customerName,
        phone: values.phone,
        wilaya: values.wilaya,
        commune: values.commune,
        address: values.address,
        notes: values.notes || undefined,
        items: items.map((i) =>
          i.type === "garment"
            ? {
                type: "garment" as const,
                garmentColorVariantId: i.garmentColorVariantId!,
                size: i.size!,
                quantity: i.quantity,
                designImageUrl: i.designImageUrl ?? "",
                previewImageUrl: i.previewImageUrl ?? "",
                designTransform: i.designTransform ?? {},
              }
            : {
                type: "dtf_roll" as const,
                dtfRollId: i.dtfRollId!,
                meters: i.meters ?? 0.5,
              },
        ),
      });
      clear();
      router.push(`/order-confirmation/${order.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  const fieldClass = (hasError: boolean) => (hasError ? `${inputClass} ${errorClass}` : inputClass);

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:py-14">
      <h1 className="text-3xl font-bold tracking-tight text-deepNavy">Checkout</h1>

      {formError && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-lg font-bold text-deepNavy">Your details</h2>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="customerName" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                  Full name
                </label>
                <input
                  id="customerName"
                  type="text"
                  placeholder="Ahmed Benali"
                  className={fieldClass(Boolean(errors.customerName))}
                  aria-invalid={Boolean(errors.customerName)}
                  aria-describedby={errors.customerName ? "customerName-error" : undefined}
                  {...register("customerName")}
                />
                {errors.customerName && (
                  <p id="customerName-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">{errors.customerName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="phone" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                  Mobile number
                </label>
                <input
                  id="phone"
                  type="tel"
                  placeholder="06 12 34 56 78"
                  className={fieldClass(Boolean(errors.phone))}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? "phone-error" : undefined}
                  {...register("phone")}
                />
                {errors.phone && (
                  <p id="phone-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">{errors.phone.message}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wilaya" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                    Wilaya
                  </label>
                  <select
                    id="wilaya"
                    className={fieldClass(Boolean(errors.wilaya))}
                    aria-invalid={Boolean(errors.wilaya)}
                    aria-describedby={errors.wilaya ? "wilaya-error" : undefined}
                    {...register("wilaya")}
                  >
                    <option value="">Select wilaya</option>
                    {WILAYAS.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  {errors.wilaya && (
                    <p id="wilaya-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">{errors.wilaya.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="commune" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                    Commune
                  </label>
                  <input
                    id="commune"
                    type="text"
                    placeholder="Bir Mourad Raïs"
                    className={fieldClass(Boolean(errors.commune))}
                    aria-invalid={Boolean(errors.commune)}
                    aria-describedby={errors.commune ? "commune-error" : undefined}
                    {...register("commune")}
                  />
                  {errors.commune && (
                    <p id="commune-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">{errors.commune.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="address" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                  Delivery address
                </label>
                <textarea
                  id="address"
                  rows={3}
                  placeholder="Lot 25, Rue des Frères Bouzid"
                  className={`${fieldClass(Boolean(errors.address))} resize-y`}
                  aria-invalid={Boolean(errors.address)}
                  aria-describedby={errors.address ? "address-error" : undefined}
                  {...register("address")}
                />
                {errors.address && (
                  <p id="address-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">{errors.address.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="notes" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                  Order notes <span className="font-normal text-neutral-400">(optional)</span>
                </label>
                <textarea
                  id="notes"
                  rows={3}
                  placeholder="Anything we should know about your order?"
                  className={`${inputClass} resize-y`}
                  {...register("notes")}
                />
              </div>
            </div>
          </section>
        </div>

        <aside className="rounded-2xl border border-neutral-200 bg-white p-6">
          <h2 className="text-lg font-bold text-deepNavy">Order Summary</h2>
          <ul className="mt-4 space-y-3">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 text-sm">
                <span className="min-w-0 truncate text-neutral-600">
                  {item.type === "garment"
                    ? `${item.garmentName} · ${item.colorName}`
                    : `${item.rollName} (${item.meters ?? 0.5} m)`}
                  <span className="text-neutral-400"> × {item.quantity}</span>
                </span>
                <span className="shrink-0 font-medium text-deepNavy">
                  {item.type === "garment"
                    ? item.quantity * item.unitPrice
                    : Math.round((item.meters ?? 0.5) * item.unitPrice)}{" "}
                  DZD
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-neutral-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="font-medium text-deepNavy">Total</dt>
              <dd className="text-xl font-bold text-deepNavy">{total} DZD</dd>
            </div>
          </dl>
          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-6 w-full rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#e55b28] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Placing order..." : "Place Order"}
          </button>
          <p className="mt-3 text-center text-xs text-neutral-500">
            Payment is collected on delivery (cash on delivery).
          </p>
        </aside>
      </form>
    </div>
  );
}