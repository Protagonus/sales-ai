import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['pdf-parse'],
  transpilePackages: ['@vercel/analytics'],
};

export default nextConfig;
