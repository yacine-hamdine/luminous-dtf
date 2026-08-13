"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearToken, isAuthenticated } from "@/lib/adminAuth";

const NAV_ITEMS = [
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/garments", label: "Garments" },
  { href: "/admin/dtf-rolls", label: "DTF Rolls" },
] as const;

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function subscribeHydration(): () => void {
  return () => {};
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const authed = useSyncExternalStore(subscribe, isAuthenticated, () => false);
  const hydrated = useSyncExternalStore(subscribeHydration, () => true, () => false);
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
      <div className="flex min-h-screen items-center justify-center bg-[#f7fafc] px-5">
        <div className="text-center">
          <p className="text-lg font-semibold text-deepNavy">Sign in required</p>
          <p className="mt-2 text-sm text-neutral-600">Redirecting to the login page...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f7fafc] md:flex-row">
      <aside className="flex w-full shrink-0 flex-col bg-deepNavy text-white md:w-64">
        <div className="px-6 py-6">
          <p className="text-lg font-bold tracking-tight">
            Luminous DTF <span className="text-accent">Admin</span>
          </p>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  active
                    ? "rounded-lg bg-white/10 px-4 py-2.5 text-sm font-semibold text-white"
                    : "rounded-lg px-4 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/5 hover:text-white"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3">
          <button
            type="button"
            onClick={() => {
              clearToken();
              router.push("/admin/login");
            }}
            className="w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium text-white/70 transition-colors hover:bg-white/5 hover:text-white"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8">{children}</main>
    </div>
  );
}