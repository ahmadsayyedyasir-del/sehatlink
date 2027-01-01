import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // All data here is per user (CLAUDE.md section 5).
  cacheComponents: false,
  // D:\node_modules exists above the project, so the root must be explicit.
  turbopack: { root: __dirname },
};

export default nextConfig;
