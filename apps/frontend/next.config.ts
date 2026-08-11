import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "placehold.co" },
      // TODO: add the R2 public domain host once R2_PUBLIC_URL is configured
    ],
  },
};

export default nextConfig;
