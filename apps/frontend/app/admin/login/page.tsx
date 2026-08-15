"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiPost } from "@/lib/api";
import { setToken } from "@/lib/adminAuth";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginValues = z.infer<typeof loginSchema>;

const inputClass =
  "w-full rounded-lg border border-outline-variant bg-surface-container/60 px-4 py-3 text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const errorClass = "border-error focus:border-error focus:ring-error/20";

export default function AdminLoginPage() {
  const router = useRouter();
  const [loginError, setLoginError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginValues) => {
    setLoginError(null);
    try {
      const data = await apiPost<{ token: string }>("/admin/login", values);
      setToken(data.token);
      router.push("/admin/orders");
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  const fieldClass = (hasError: boolean) => (hasError ? `${inputClass} ${errorClass}` : inputClass);

  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <div className="bg-surface-container-lowest rounded-2xl p-8 shadow-lg">
          <Image
            src="/luminous_dtf_logo.png"
            alt="Luminous DTF"
            width={512}
            height={512}
            priority
            className="mx-auto h-24 w-auto object-contain"
          />
          <h1 className="text-headline-sm text-on-surface mt-4 text-center">Admin Portal</h1>
          <p className="text-body-md text-on-surface-variant mt-2 text-center">
            Sign in to manage your store
          </p>

          {loginError && (
            <div role="alert" className="border-error-container bg-error-container/40 text-on-error-container text-body-md mt-6 rounded-lg border px-4 py-3 font-medium">
              {loginError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="admin@luminous.dz"
                className={fieldClass(Boolean(errors.email))}
                {...register("email")}
              />
              {errors.email && <p className="mt-1.5 text-label-sm font-medium text-error">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-label-bold uppercase tracking-wide text-on-surface">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className={fieldClass(Boolean(errors.password))}
                {...register("password")}
              />
              {errors.password && (
                <p className="mt-1.5 text-label-sm font-medium text-error">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-primary hover:bg-surface-tint text-on-primary text-label-bold w-full rounded-lg px-8 py-4 uppercase shadow-lg transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center">
          <Link href="/" className="text-body-md text-on-surface-variant hover:text-primary transition-colors">
            Back to store
          </Link>
        </p>
      </div>
    </div>
  );
}