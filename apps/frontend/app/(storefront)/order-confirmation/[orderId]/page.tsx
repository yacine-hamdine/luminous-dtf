import Link from "next/link";

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams?: Promise<{ total?: string }>;
}) {
  const { orderId } = await params;
  const rawTotal = (await searchParams)?.total;
  const totalDZD = typeof rawTotal === "string" && rawTotal.length > 0 ? Number(rawTotal) : null;

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-20 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent text-white">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-8 w-8"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>

      <h1 className="mt-6 text-3xl font-bold tracking-tight text-deepNavy">Order confirmed!</h1>
      <p className="mt-4 max-w-xl text-lg text-neutral-600">
        Thank you for your order. We will call you shortly to confirm payment and delivery.
      </p>

      <dl className="mx-auto mt-8 max-w-sm space-y-2 rounded-2xl border border-neutral-200 bg-white p-6 text-sm">
        <div className="flex justify-between">
          <dt className="text-neutral-600">Reference</dt>
          <dd className="font-semibold text-deepNavy">{orderId}</dd>
        </div>
        {totalDZD !== null && Number.isFinite(totalDZD) && (
          <div className="flex justify-between">
            <dt className="text-neutral-600">Amount due on delivery</dt>
            <dd className="font-semibold text-deepNavy">{totalDZD} DZD</dd>
          </div>
        )}
      </dl>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/shop"
          className="rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#e55b28]"
        >
          Continue Shopping
        </Link>
        <Link
          href="/dtf-rolls"
          className="rounded-lg border-2 border-deepNavy px-8 py-3 text-base font-semibold text-deepNavy transition-colors hover:bg-deepNavy hover:text-white"
        >
          Order DTF Rolls
        </Link>
      </div>
    </div>
  );
}