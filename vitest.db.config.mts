import { defineConfig } from "vitest/config";

// Database tests share one Supabase project, so they run one after another.
export default defineConfig({
  test: {
    include: ["tests/db/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
