"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";
import { useCartCount } from "@/store/cart";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Custom Garments", href: "/shop" },
  { label: "DTF Rolls", href: "/dtf-rolls" },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export default function Header() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const cartCount = useCartCount();
  const pathname = usePathname();
  const drawerRef = useRef<HTMLElement | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        return;
      }
      if (e.key !== "Tab") return;

      // Keep focus inside the dialog while it is open.
      const focusables = drawerRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    // Prevent the page behind the drawer from scrolling.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerRef.current?.querySelector<HTMLElement>("button, a")?.focus();
    const opener = openerRef.current;

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      // Return focus to the control that opened the drawer.
      opener?.focus();
    };
  }, [drawerOpen]);

  return (
    <header className="bg-surface/80 fixed top-0 z-50 w-full shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="max-w-container-max px-margin-mobile lg:px-margin-desktop mx-auto flex h-20 items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            ref={openerRef}
            type="button"
            className="text-on-surface-variant hover:text-primary -ml-2 flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-surface-container lg:hidden"
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            aria-haspopup="dialog"
            onClick={() => setDrawerOpen(true)}
          >
            <Icon name="menu" />
          </button>

          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/luminous_dtf_favicon.png"
              alt="Luminous DTF"
              width={80}
              height={80}
              priority
              className="h-9 w-9 rounded-lg object-contain"
            />
            <span className="text-headline-sm text-primary hidden font-bold uppercase tracking-tight sm:block">
              Luminous DTF
            </span>
          </Link>
        </div>

        <nav className="gap-gutter hidden items-center lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "text-label-bold text-primary transition-colors"
                    : "text-label-bold text-on-surface-variant hover:text-primary transition-colors"
                }
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-6">
          <Link
            href="/cart"
            className="text-on-surface-variant hover:text-primary relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-surface-container"
            aria-label={cartCount === 1 ? "Cart with 1 item" : `Cart with ${cartCount} items`}
          >
            <Icon name="cart" />
            {cartCount > 0 && (
              <span className="bg-primary text-on-primary absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      <div
        className={`fixed inset-0 z-40 bg-on-background/40 transition-opacity duration-200 lg:hidden ${
          drawerOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      />

      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        // `inert` keeps the off-screen drawer out of the tab order; without it
        // every link stayed keyboard-focusable while the drawer was closed.
        inert={!drawerOpen}
        className={`bg-surface fixed top-0 right-0 z-50 flex h-full w-72 flex-col shadow-xl transition-transform duration-200 lg:hidden ${
          drawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="border-outline-variant flex h-20 items-center justify-between border-b px-5">
          <span className="text-headline-sm text-primary font-bold uppercase tracking-tight">
            Luminous DTF
          </span>
          <button
            type="button"
            className="text-on-surface-variant hover:text-primary -mr-2 flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-surface-container"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="flex flex-col gap-1 p-4">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
              className={
                isActive(pathname, link.href)
                  ? "text-primary bg-primary/5 rounded-lg px-3 py-3 text-base font-semibold"
                  : "text-on-surface hover:bg-surface-container hover:text-primary rounded-lg px-3 py-3 text-base font-medium transition-colors"
              }
              onClick={() => setDrawerOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
    </header>
  );
}
