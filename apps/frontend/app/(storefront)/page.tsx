import Link from "next/link";
import Icon, { type IconName } from "@/components/Icon";
import FeaturedGarments from "@/components/FeaturedGarments";

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  {
    icon: "local_shipping",
    title: "Fast Nationwide Shipping",
    body: "Rapid delivery across all 69 wilayas of Algeria, with your order tracked end to end.",
  },
  {
    icon: "verified",
    title: "Industrial Quality",
    body: "Commercial grade inks and films ensuring stretchability and wash resistance.",
  },
  {
    icon: "payments",
    title: "Cash on Delivery",
    body: "Pay conveniently when your custom apparel or DTF rolls arrive at your door.",
  },
];

const ROLL_POINTS = [
  "Rolls from 30 cm to 50 cm wide, sold by the meter",
  "Vibrant white underbase for dark garments",
  "Hot and cold peel compatible film",
];

export default function HomePage() {
  return (
    <div>
      {/* Hero. The mockup uses a photographic backdrop; with no licensed asset
          in the repo this uses the brand gradient rather than a dead image. */}
      <section className="from-on-background via-on-background to-inverse-surface relative flex min-h-[560px] items-center overflow-hidden bg-gradient-to-br lg:min-h-[680px]">
        <div
          aria-hidden="true"
          className="bg-primary/25 absolute -top-32 -right-24 h-[520px] w-[520px] rounded-full blur-3xl"
        />
        <div
          aria-hidden="true"
          className="bg-primary-container/20 absolute -bottom-40 left-1/3 h-[420px] w-[420px] rounded-full blur-3xl"
        />

        <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop relative z-10 mx-auto w-full">
          <div className="max-w-2xl">
            <div className="bg-primary/20 mb-8 inline-flex items-center gap-2 rounded-full px-4 py-2 backdrop-blur-sm">
              <span className="bg-primary-container h-2 w-2 animate-pulse rounded-full" />
              <span className="text-label-bold text-on-secondary uppercase tracking-widest">
                Premium DTF printing in Algeria
              </span>
            </div>

            <h1 className="text-display-lg-mobile lg:text-display-lg text-on-secondary mb-6">
              Vibrant Prints.
              <br />
              <span className="text-primary-container">Flawless Details.</span>
              <br />
              Delivered Fast.
            </h1>

            <p className="text-body-lg text-on-secondary/80 mb-10 max-w-xl">
              Elevate your brand with industrial-grade Direct-to-Film printing. Whether you need a
              single custom hoodie or a full roll of gang sheets, we deliver unmatched precision.
            </p>

            <div className="flex flex-col gap-4 sm:flex-row">
              <Link
                href="/shop"
                className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold group flex items-center justify-center gap-2 rounded-lg px-8 py-4 shadow-xl transition-all duration-300 hover:-translate-y-1"
              >
                Start Customizing
                <Icon
                  name="arrow_forward"
                  size={20}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
              <Link
                href="/dtf-rolls"
                className="text-on-secondary border-on-secondary/30 hover:bg-surface-container/10 text-label-bold flex items-center justify-center gap-2 rounded-lg border-2 px-8 py-4 transition-all duration-300"
              >
                Browse DTF Rolls
                <Icon name="layers" size={20} />
              </Link>
            </div>
          </div>
        </div>

        <div className="from-background absolute bottom-0 left-0 h-32 w-full bg-gradient-to-t to-transparent" />
      </section>

      {/* Feature cards, pulled up over the hero as in the mockup. */}
      <section className="relative z-20 -mt-16">
        <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="bg-surface group flex items-start gap-4 rounded-xl p-8 shadow-lg transition-shadow duration-300 hover:shadow-xl"
              >
                <div className="bg-primary-container/20 text-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-transform group-hover:scale-110">
                  <Icon name={feature.icon} size={26} />
                </div>
                <div>
                  <h3 className="text-headline-sm text-on-surface mb-2">{feature.title}</h3>
                  <p className="text-body-md text-on-surface-variant">{feature.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured garments */}
      <section className="py-24">
        <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto">
          <div className="mb-12 flex flex-col items-start justify-between md:flex-row md:items-end">
            <div>
              <p className="text-label-bold text-primary mb-2 uppercase tracking-widest">
                Ready to wear
              </p>
              <h2 className="text-headline-md text-on-surface">Featured Garments</h2>
            </div>
            <Link
              href="/shop"
              className="text-label-bold text-on-surface-variant hover:text-primary group mt-4 inline-flex items-center gap-1 transition-colors md:mt-0"
            >
              View Catalog
              <Icon
                name="arrow_forward"
                size={18}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>

          <FeaturedGarments />
        </div>
      </section>

      {/* DTF rolls / B2B section */}
      <section className="bg-surface-container-low py-24">
        <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="bg-inverse-surface relative aspect-[4/3] overflow-hidden rounded-3xl shadow-xl">
              <div
                aria-hidden="true"
                className="from-primary/40 absolute inset-0 bg-gradient-to-br to-transparent"
              />
              <div className="text-on-secondary absolute inset-0 flex flex-col items-center justify-center gap-4">
                <Icon name="layers" size={72} className="opacity-90" />
                <p className="text-label-bold uppercase tracking-widest opacity-80">
                  Gang sheets by the meter
                </p>
              </div>
              <div className="bg-surface absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-lg p-3 shadow-md">
                <div className="bg-primary text-on-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                  <Icon name="check" size={18} />
                </div>
                <div>
                  <p className="text-label-bold text-on-surface">Same-day printing</p>
                  <p className="text-label-sm text-on-surface-variant mt-1">
                    For gang sheets submitted before 12 PM
                  </p>
                </div>
              </div>
            </div>

            <div>
              <div className="bg-primary-container/20 text-primary mb-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5">
                <Icon name="inventory" size={16} />
                <span className="text-label-bold uppercase tracking-wide">
                  For businesses &amp; brands
                </span>
              </div>
              <h2 className="text-headline-md text-on-surface mb-4">
                Scale your brand with{" "}
                <span className="text-primary">DTF transfer rolls</span>
              </h2>
              <p className="text-body-md text-on-surface-variant mb-8">
                Got your own heat press? Order our premium DTF transfers by the meter and pack as
                many designs as you like onto a single roll.
              </p>

              <ul className="mb-10 space-y-4">
                {ROLL_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <span className="bg-primary-container/20 text-primary mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full">
                      <Icon name="check" size={14} />
                    </span>
                    <span className="text-body-md text-on-surface-variant">{point}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/dtf-rolls"
                className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold inline-flex items-center gap-2 rounded-lg px-8 py-4 shadow-lg transition-all duration-300 hover:-translate-y-0.5"
              >
                Browse DTF Rolls
                <Icon name="layers" size={20} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
