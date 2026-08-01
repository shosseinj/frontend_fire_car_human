// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingIncludes: {
    "/api/protected-media": ["./vendor/ffmpeg/**/*"],
  },
  experimental: {
    // Next 16.0 does not enable this by default. Persist Turbopack artifacts
    // in .next so heavy routes such as AG Grid restore much faster after a
    // development-server restart. This has no effect on the rendered output.
    turbopackFileSystemCacheForDev: true,
  },
};

export default nextConfig;
