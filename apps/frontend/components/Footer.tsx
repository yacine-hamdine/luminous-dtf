import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/Icon";

const SHOP_LINKS = [
  { label: "Garment Catalog", href: "/shop" },
  { label: "Roll Transfers", href: "/dtf-rolls" },
  { label: "Your Cart", href: "/cart" },
];

export default function Footer() {
  return (
    <footer className="bg-surface-container-lowest border-outline-variant/40 border-t">
      <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto grid w-full gap-10 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image
            src="/luminous_dtf_favicon.png"
            alt="Luminous DTF"
            width={80}
            height={80}
            className="h-10 w-10 rounded-lg object-contain"
          />
          <p className="text-body-md text-on-surface-variant mt-4 max-w-xs">
            Algeria&apos;s premier DTF printing service. Fast, precise, and high-quality solutions
            for your brand.
          </p>
        </div>

        <div>
          <p className="text-label-bold text-on-surface uppercase">Shop</p>
          <ul className="mt-4 space-y-3">
            {SHOP_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-body-md text-on-surface-variant hover:text-primary transition-colors"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-label-bold text-on-surface uppercase">Contact</p>
          <ul className="text-body-md text-on-surface-variant mt-4 space-y-3">
            <li className="flex items-center gap-2">
              <Icon name="location_on" size={18} className="shrink-0" />
              Algiers, Algeria
            </li>
            <li className="flex items-center gap-2">
              <Icon name="mail" size={18} className="shrink-0" />
              <a
                href="mailto:contact@luminousdtf.dz"
                className="hover:text-primary transition-colors"
              >
                contact@luminousdtf.dz
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-label-bold text-on-surface uppercase">Support</p>
          <ul className="text-body-md text-on-surface-variant mt-4 space-y-3">
            <li>Cash on delivery nationwide</li>
            <li>Ships across all 69 wilayas</li>
            <li>2–3 business day production</li>
          </ul>
        </div>
      </div>

      <div className="border-outline-variant/40 border-t">
        <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop text-label-sm text-on-surface-variant mx-auto py-6">
          © {new Date().getFullYear()} Luminous DTF. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
