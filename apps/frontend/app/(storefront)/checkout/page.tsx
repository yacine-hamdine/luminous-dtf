"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Icon from "@/components/Icon";
import { apiPost } from "@/lib/api";
import { formatAmount, formatMeters } from "@/lib/format";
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
  "w-full rounded-lg border border-outline-variant bg-surface-container/60 px-4 py-3 text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const errorClass = "border-error focus:border-error focus:ring-error/20";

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
      <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-16">
        <SkeletonBar className="h-12 w-64" />
        <div className="gap-gutter mt-10 grid items-start lg:grid-cols-[1fr_380px]">
          <SkeletonBar className="h-[520px] rounded-2xl" />
          <SkeletonBar className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-20">
        <h1 className="text-display-lg-mobile text-on-surface text-center">Checkout</h1>
        <EmptyState
          title="Your cart is empty"
          description="Add items to your cart before checking out."
          action={
            <Link
              href="/shop"
              className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold rounded-lg px-8 py-3.5 transition-colors"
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
    <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-16">
      <h1 className="text-display-lg-mobile lg:text-display-lg text-on-surface">Checkout</h1>
      <p className="text-body-lg text-on-surface-variant mt-3">
        Complete your order details below. Payment is collected on delivery.
      </p>

      {formError && (
        <div
          role="alert"
          className="border-error-container bg-error-container/40 text-on-error-container text-body-md mt-6 rounded-lg border px-4 py-3 font-medium"
        >
          {formError}
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="gap-gutter mt-10 grid items-start lg:grid-cols-[1fr_380px]"
      >
        <div className="space-y-6">
          <section className="bg-surface-container-lowest relative overflow-hidden rounded-2xl p-8 shadow-lg">
            <div
              aria-hidden="true"
              className="bg-primary-container/10 absolute -top-16 -right-16 h-48 w-48 rounded-full"
            />
            <div className="relative flex items-center gap-4">
              <div className="bg-primary-container text-on-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
                <Icon name="local_shipping" size={24} />
              </div>
              <div>
                <h2 className="text-headline-sm text-on-surface">Shipping Details</h2>
                <p className="text-body-md text-on-surface-variant">
                  Where should we deliver your DTF prints?
                </p>
              </div>
            </div>
            <div className="relative mt-6 space-y-5">
              <div>
                <label htmlFor="customerName" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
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
                  <p id="customerName-error" role="alert" className="mt-1.5 text-label-sm font-medium text-error">{errors.customerName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="phone" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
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
                  <p id="phone-error" role="alert" className="mt-1.5 text-label-sm font-medium text-error">{errors.phone.message}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wilaya" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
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
                    <p id="wilaya-error" role="alert" className="mt-1.5 text-label-sm font-medium text-error">{errors.wilaya.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="commune" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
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
                    <p id="commune-error" role="alert" className="mt-1.5 text-label-sm font-medium text-error">{errors.commune.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="address" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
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
                  <p id="address-error" role="alert" className="mt-1.5 text-label-sm font-medium text-error">{errors.address.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="notes" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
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

          <section className="bg-surface-container-lowest flex items-center justify-between gap-4 rounded-2xl p-6 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="bg-secondary-container text-on-secondary-container flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
                <Icon name="payments" size={24} />
              </div>
              <div>
                <h2 className="text-headline-sm text-on-surface">Payment Method</h2>
                <p className="text-body-md text-on-surface-variant">Cash on Delivery (COD)</p>
              </div>
            </div>
            <span
              aria-label="Cash on delivery is the only payment method"
              className="border-primary flex h-6 w-6 items-center justify-center rounded-full border-2"
            >
              <span className="bg-primary h-3 w-3 rounded-full" />
            </span>
          </section>
        </div>

        <aside className="bg-surface-container-lowest rounded-2xl p-8 shadow-lg lg:sticky lg:top-28">
          <div className="flex items-center justify-between">
            <h2 className="text-headline-sm text-on-surface">Order Summary</h2>
            <span className="bg-surface-container text-on-surface-variant text-label-sm rounded-full px-3 py-1 font-semibold">
              {items.length} {items.length === 1 ? "Item" : "Items"}
            </span>
          </div>
          <ul className="mt-6 space-y-4">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span className="min-w-0">
                  <span className="text-body-md text-on-surface block truncate font-semibold">
                    {item.type === "garment" ? item.garmentName : item.rollName}
                  </span>
                  <span className="text-label-sm text-on-surface-variant">
                    {item.type === "garment"
                      ? `Qty: ${item.quantity} • ${item.colorName} • ${item.size}`
                      : `${formatMeters(item.meters ?? 0.5)} m • sold by the meter`}
                  </span>
                </span>
                <span className="text-body-md text-on-surface shrink-0 font-semibold">
                  {formatAmount(
                    item.type === "garment"
                      ? item.quantity * item.unitPrice
                      : Math.round((item.meters ?? 0.5) * item.unitPrice),
                  )}{" "}
                  DZD
                </span>
              </li>
            ))}
          </ul>
          <dl className="border-outline-variant/40 mt-6 space-y-3 border-t pt-6">
            <div className="flex justify-between">
              <dt className="text-body-md text-on-surface-variant">Subtotal</dt>
              <dd className="text-body-md text-on-surface font-semibold">
                {formatAmount(total)} DZD
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-body-md text-on-surface-variant">Shipping</dt>
              <dd className="text-body-md text-on-surface-variant">Confirmed on call</dd>
            </div>
            <div className="border-outline-variant/40 flex items-baseline justify-between border-t pt-4">
              <dt className="text-headline-sm text-on-surface">Total</dt>
              <dd className="text-headline-md text-primary">
                {formatAmount(total)} <span className="text-headline-sm">DZD</span>
              </dd>
            </div>
          </dl>
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold mt-6 flex w-full items-center justify-center gap-2 rounded-lg px-8 py-4 uppercase shadow-lg transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Placing order..." : "Confirm Order"}
            {!isSubmitting && <Icon name="arrow_forward" size={18} />}
          </button>
          <p className="text-label-sm text-on-surface-variant mt-4 text-center">
            Payment is due on delivery (cash on delivery).
          </p>
        </aside>
      </form>
    </div>
  );
}