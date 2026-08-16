import type { NextConfig } from "next";

type RemotePattern = {
  protocol: "https" | "http";
  hostname: string;
  port?: string;
  pathname: string;
};

function r2RemotePatterns(): RemotePattern[] {
  const url = process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? process.env.R2_PUBLIC_URL;
  if (!url) return [];
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);

    // Local media hosts are served over plain http in development (a MinIO/R2
    // stub, for example). Allowing them only outside production keeps the
    // https-only rule intact for real deployments.
    const isLocal = ["localhost", "127.0.0.1", "0.0.0.0"].includes(parsed.hostname);
    if (parsed.protocol === "http:" && !(isLocal && process.env.NODE_ENV !== "production")) {
      return [];
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return [];

    return [
      {
        protocol: parsed.protocol === "https:" ? "https" : "http",
        hostname: parsed.hostname,
        ...(parsed.port ? { port: parsed.port } : {}),
        pathname: "/**",
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [...r2RemotePatterns()],
  },
};

export default nextConfig;
