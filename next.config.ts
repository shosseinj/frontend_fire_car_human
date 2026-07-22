// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Remove eslint and typescript configs - they should be in separate files
  // Or keep only valid NextConfig properties
};

export default nextConfig;
