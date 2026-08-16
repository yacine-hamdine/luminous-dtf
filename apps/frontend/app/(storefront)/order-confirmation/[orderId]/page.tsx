import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";

export const metadata: Metadata = {
  title: "Order received",
  robots: { index: false, follow: false },
};

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const reference = orderId.slice(-6).toUpperCase();

  return (
    <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto py-20">
      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <div className="bg-primary-container text-on-primary flex h-20 w-20 items-center justify-center rounded-full shadow-[0_0_0_12px_rgba(255,107,53,0.15)]">
          <Icon name="check" size={36} strokeWidth={3} />
        </div>

        <h1 className="text-display-lg-mobile lg:text-display-lg text-on-surface mt-8 uppercase">
          Order Received!
        </h1>

        <p className="bg-surface-container text-label-bold text-on-surface-variant mt-6 inline-flex items-center gap-2 rounded-full px-5 py-3 uppercase tracking-wide">
          Order no.
          <span className="text-headline-sm text-primary normal-case">#{reference}</span>
        </p>

        <p className="text-body-lg text-on-surface-variant mt-6 max-w-xl">
          Thank you for your business. Our team will call you shortly to confirm shipping details
          and finalise your artwork before printing.
        </p>
      </div>

      <div className="bg-surface-container-lowest mx-auto mt-12 max-w-2xl rounded-2xl p-8 shadow-lg">
        <h2 className="text-headline-sm text-on-surface">What happens next</h2>

        <ol className="mt-6 space-y-6">
          {[
            {
              icon: "payments" as const,
              title: "We call to confirm",
              body: "A member of our team confirms your address and artwork over the phone.",
            },
            {
              icon: "layers" as const,
              title: "We print your order",
              body: "Production takes 2–3 business days once your artwork is confirmed.",
            },
            {
              icon: "local_shipping" as const,
              title: "Delivery, paid on arrival",
              body: "Your parcel ships nationwide. You pay the courier on delivery.",
            },
          ].map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <div className="bg-primary-container/20 text-primary relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                <Icon name={step.icon} size={20} />
                <span className="bg-primary text-on-primary text-label-sm absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full font-semibold">
                  {index + 1}
                </span>
              </div>
              <div>
                <p className="text-body-md text-on-surface font-semibold">{step.title}</p>
                <p className="text-body-md text-on-surface-variant mt-1">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="bg-surface-container mt-8 flex gap-3 rounded-lg p-4">
          <Icon name="info" size={18} className="text-on-surface-variant mt-0.5 shrink-0" />
          <p className="text-body-md text-on-surface-variant">
            Keep order <span className="text-on-surface font-semibold">#{reference}</span> handy —
            quote it when you contact us about this order.
          </p>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/shop"
          className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold rounded-lg px-8 py-4 uppercase shadow-lg transition-colors"
        >
          Back to Shop
        </Link>
        <Link
          href="/"
          className="border-outline-variant text-on-surface hover:bg-surface-container text-label-bold rounded-lg border-2 px-8 py-4 uppercase transition-colors"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
