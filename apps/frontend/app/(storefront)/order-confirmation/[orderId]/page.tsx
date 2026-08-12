import Link from "next/link";

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;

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

      <h1 className="mt-6 text-3xl font-bold tracking-tight text-deepNavy">
        Order #{orderId.slice(-6)} confirmed
      </h1>
      <p className="mt-4 max-w-xl text-lg text-neutral-600">
        We&apos;ll call you at the number provided to confirm details before printing.
      </p>

      <div className="mt-10">
        <Link
          href="/shop"
          className="inline-block rounded-lg bg-accent px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#e55b28]"
        >
          Back to Shop
        </Link>
      </div>
    </div>
  );
}