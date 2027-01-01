import { defineConfig } from "vitest/config";

// Unit tests only: no database and no network.
export default defineConfig({
  test: { include: ["tests/unit/**/*.test.ts"] },
});
