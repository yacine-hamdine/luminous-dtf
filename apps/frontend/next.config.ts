import type { NextConfig } from "next";

function r2RemotePatterns(): { protocol: "https"; hostname: string; pathname: string }[] {
  const url = process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? process.env.R2_PUBLIC_URL;
  if (!url) return [];
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
    if (parsed.protocol !== "https:") return [];
    return [{ protocol: "https", hostname: parsed.hostname, pathname: "/**" }];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "placehold.co" },
      ...r2RemotePatterns(),
    ],
  },
};

export default nextConfig;