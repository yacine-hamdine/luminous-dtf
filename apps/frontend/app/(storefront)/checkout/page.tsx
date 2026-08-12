"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiPost } from "@/lib/api";
import { getTotalPrice, useCartStore } from "@/store/cart";
import type { Order } from "@/types";

const WILAYAS: { code: number; name: string }[] = [
  { code: 1, name: "Adrar" },
  { code: 2, name: "Chlef" },
  { code: 3, name: "Laghouat" },
  { code: 4, name: "Oum El Bouaghi" },
  { code: 5, name: "Batna" },
  { code: 6, name: "Béjaïa" },
  { code: 7, name: "Biskra" },
  { code: 8, name: "Béchar" },
  { code: 9, name: "Blida" },
  { code: 10, name: "Bouira" },
  { code: 11, name: "Tamanrasset" },
  { code: 12, name: "Tébessa" },
  { code: 13, name: "Tlemcen" },
  { code: 14, name: "Tiaret" },
  { code: 15, name: "Tizi Ouzou" },
  { code: 16, name: "Alger" },
  { code: 17, name: "Djelfa" },
  { code: 18, name: "Jijel" },
  { code: 19, name: "Sétif" },
  { code: 20, name: "Saïda" },
  { code: 21, name: "Skikda" },
  { code: 22, name: "Sidi Bel Abbès" },
  { code: 23, name: "Annaba" },
  { code: 24, name: "Guelma" },
  { code: 25, name: "Constantine" },
  { code: 26, name: "Médéa" },
  { code: 27, name: "Mostaganem" },
  { code: 28, name: "M'Sila" },
  { code: 29, name: "Mascara" },
  { code: 30, name: "Ouargla" },
  { code: 31, name: "Oran" },
  { code: 32, name: "El Bayadh" },
  { code: 33, name: "Illizi" },
  { code: 34, name: "Bordj Bou Arreridj" },
  { code: 35, name: "Boumerdès" },
  { code: 36, name: "El Tarf" },
  { code: 37, name: "Tindouf" },
  { code: 38, name: "Tissemsilt" },
  { code: 39, name: "El Oued" },
  { code: 40, name: "Khenchela" },
  { code: 41, name: "Souk Ahras" },
  { code: 42, name: "Tipaza" },
  { code: 43, name: "Mila" },
  { code: 44, name: "Aïn Defla" },
  { code: 45, name: "Naâma" },
  { code: 46, name: "Aïn Témouchent" },
  { code: 47, name: "Ghardaïa" },
  { code: 48, name: "Relizane" },
  { code: 49, name: "Timimoun" },
  { code: 50, name: "Bordj Badji Mokhtar" },
  { code: 51, name: "Ouled Djellal" },
  { code: 52, name: "Béni Abbès" },
  { code: 53, name: "In Salah" },
  { code: 54, name: "In Guezzam" },
  { code: 55, name: "Touggourt" },
  { code: 56, name: "Djanet" },
  { code: 57, name: "El M'Ghair" },
  { code: 58, name: "El Meniaa" },
];

const PHONE_REGEX = /^0[5-7][0-9]{8}$/;

const inputClass =
  "w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm font-medium text-deepNavy placeholder:text-neutral-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30";
const inputErrorClass = "border-red-400 focus:border-red-400 focus:ring-red-300";

interface CheckoutForm {
  customerName: string;
  phone: string;
  wilaya: string;
  commune: string;
  address: string;
  notes: string;
}

const EMPTY_FORM: CheckoutForm = { customerName: "", phone: "", wilaya: "", commune: "", address: "", notes: "" };

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const clear = useCartStore((state) => state.clear);
  const hasHydrated = useCartStore((state) => state._hasHydrated);

  const [form, setForm] = useState<CheckoutForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof CheckoutForm, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const total = useMemo(() => getTotalPrice(items), [items]);

  if (!hasHydrated) {
    return null;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-20 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-deepNavy">Checkout</h1>
        <p className="mt-4 text-lg text-neutral-600">Your cart is empty.</p>
        <Link
          href="/shop"
          className="mt-8 inline-block rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#e55b28]"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  const setField = (field: keyof CheckoutForm, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setFormError(null);
  };

  const validate = (): Partial<Record<keyof CheckoutForm, string>> => {
    const nextErrors: Partial<Record<keyof CheckoutForm, string>> = {};
    if (!form.customerName.trim()) nextErrors.customerName = "Full name is required";
    if (!PHONE_REGEX.test(form.phone.trim())) {
      nextErrors.phone = "Enter a valid Algerian mobile number (05/06/07 followed by 8 digits)";
    }
    if (!form.wilaya) nextErrors.wilaya = "Select your wilaya";
    if (!form.commune.trim()) nextErrors.commune = "Commune is required";
    if (!form.address.trim()) nextErrors.address = "Delivery address is required";
    return nextErrors;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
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

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    setSubmitting(true);
    try {
      const order = await apiPost<Order>("/orders", {
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        wilaya: form.wilaya.trim(),
        commune: form.commune.trim(),
        address: form.address.trim(),
        notes: form.notes.trim() || undefined,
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
      router.push(`/checkout/success?order=${order.id}&total=${order.totalPrice}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:py-14">
      <h1 className="text-3xl font-bold tracking-tight text-deepNavy">Checkout</h1>

      {formError && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {formError}
        </div>
      )}

      <form onSubmit={submit} className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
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
                  value={form.customerName}
                  onChange={(e) => setField("customerName", e.target.value)}
                  className={errors.customerName ? `${inputClass} ${inputErrorClass}` : inputClass}
                  placeholder="Ahmed Benali"
                />
                {errors.customerName && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{errors.customerName}</p>
                )}
              </div>

              <div>
                <label htmlFor="phone" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                  Mobile number
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  className={errors.phone ? `${inputClass} ${inputErrorClass}` : inputClass}
                  placeholder="06 12 34 56 78"
                />
                {errors.phone && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.phone}</p>}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wilaya" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                    Wilaya
                  </label>
                  <select
                    id="wilaya"
                    value={form.wilaya}
                    onChange={(e) => setField("wilaya", e.target.value)}
                    className={errors.wilaya ? `${inputClass} ${inputErrorClass}` : inputClass}
                  >
                    <option value="">Select wilaya</option>
                    {WILAYAS.map((w) => (
                      <option key={w.code} value={w.name}>
                        {String(w.code).padStart(2, "0")} — {w.name}
                      </option>
                    ))}
                  </select>
                  {errors.wilaya && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.wilaya}</p>}
                </div>

                <div>
                  <label htmlFor="commune" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                    Commune
                  </label>
                  <input
                    id="commune"
                    type="text"
                    value={form.commune}
                    onChange={(e) => setField("commune", e.target.value)}
                    className={errors.commune ? `${inputClass} ${inputErrorClass}` : inputClass}
                    placeholder="Bir Mourad Raïs"
                  />
                  {errors.commune && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.commune}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="address" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                  Delivery address
                </label>
                <input
                  id="address"
                  type="text"
                  value={form.address}
                  onChange={(e) => setField("address", e.target.value)}
                  className={errors.address ? `${inputClass} ${inputErrorClass}` : inputClass}
                  placeholder="Lot 25, Rue des Frères Bouzid"
                />
                {errors.address && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.address}</p>}
              </div>

              <div>
                <label htmlFor="notes" className="mb-1.5 block text-sm font-semibold text-deepNavy">
                  Order notes <span className="font-normal text-neutral-400">(optional)</span>
                </label>
                <textarea
                  id="notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setField("notes", e.target.value)}
                  className={`${inputClass} resize-y`}
                  placeholder="Anything we should know about your order?"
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
            disabled={submitting}
            className="mt-6 w-full rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#e55b28] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Placing order..." : "Place Order"}
          </button>
          <p className="mt-3 text-center text-xs text-neutral-500">
            Payment is collected on delivery (cash on delivery).
          </p>
        </aside>
      </form>
    </div>
  );
}