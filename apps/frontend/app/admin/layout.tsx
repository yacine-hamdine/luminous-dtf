"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Icon, { type IconName } from "@/components/Icon";
import { clearToken, isAuthenticated } from "@/lib/adminAuth";

const NAV_ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin/orders", label: "Orders", icon: "orders" },
  { href: "/admin/garments", label: "Garments", icon: "inventory" },
  { href: "/admin/dtf-rolls", label: "DTF Rolls", icon: "layers" },
];

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function subscribeHydration(): () => void {
  return () => {};
}

function pageTitle(pathname: string): string {
  const match = NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return match?.label ?? "Portal";
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const authed = useSyncExternalStore(subscribe, isAuthenticated, () => false);
  const hydrated = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !authed) {
      router.replace("/admin/login");
    }
  }, [hydrated, authed, router]);

  if (pathname === "/admin/login") {
    return children;
  }

  if (!authed) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center px-5">
        <div className="text-center">
          <p className="text-headline-sm text-on-surface">Sign in required</p>
          <p className="text-body-md text-on-surface-variant mt-2">
            Redirecting to the login page...
          </p>
        </div>
      </div>
    );
  }

  const nav = (
    <>
      <div className="flex items-center gap-3 px-6 py-6">
        <Image
          src="/luminous_dtf_favicon.png"
          alt=""
          width={80}
          height={80}
          className="h-9 w-9 rounded-lg object-contain"
        />
        <span className="text-headline-sm text-primary font-bold uppercase tracking-tight">
          Admin
        </span>
      </div>

      <p className="text-label-sm text-on-surface-variant px-6 pb-2 uppercase tracking-widest">
        Operations
      </p>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={() => setNavOpen(false)}
              className={
                active
                  ? "bg-primary-container text-on-primary text-body-md flex items-center gap-3 rounded-lg px-4 py-3 font-semibold"
                  : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface text-body-md flex items-center gap-3 rounded-lg px-4 py-3 transition-colors"
              }
            >
              <Icon name={item.icon} size={20} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-outline-variant/40 mt-auto space-y-1 border-t p-3">
        <Link
          href="/"
          className="text-on-surface-variant hover:bg-surface-container hover:text-on-surface text-body-md flex items-center gap-3 rounded-lg px-4 py-3 transition-colors"
        >
          <Icon name="arrow_back" size={20} />
          Exit to Store
        </Link>
        <button
          type="button"
          onClick={() => {
            clearToken();
            router.push("/admin/login");
          }}
          className="text-on-surface-variant hover:bg-error-container hover:text-on-error-container text-body-md flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left transition-colors"
        >
          <Icon name="close" size={20} />
          Log out
        </button>
      </div>
    </>
  );

  return (
    <div className="bg-background flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="bg-surface-container-lowest border-outline-variant/40 hidden w-64 shrink-0 flex-col border-r lg:flex">
        {nav}
      </aside>

      {/* Mobile drawer */}
      <div
        className={`bg-on-background/40 fixed inset-0 z-40 transition-opacity lg:hidden ${
          navOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => setNavOpen(false)}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Admin navigation"
        inert={!navOpen}
        className={`bg-surface-container-lowest fixed top-0 left-0 z-50 flex h-full w-64 flex-col shadow-xl transition-transform lg:hidden ${
          navOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {nav}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-surface-container-lowest border-outline-variant/40 flex h-20 items-center gap-4 border-b px-5 lg:px-8">
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation"
            aria-expanded={navOpen}
            className="text-on-surface-variant hover:bg-surface-container -ml-2 flex h-10 w-10 items-center justify-center rounded-lg transition-colors lg:hidden"
          >
            <Icon name="menu" />
          </button>
          <h1 className="text-headline-sm text-on-surface lg:hidden">{pageTitle(pathname)}</h1>
          <Link
            href="/"
            className="text-body-md text-on-surface-variant hover:text-primary ml-auto hidden items-center gap-2 transition-colors lg:flex"
          >
            View storefront
            <Icon name="arrow_forward" size={16} />
          </Link>
        </header>

        <main className="min-w-0 flex-1 p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
