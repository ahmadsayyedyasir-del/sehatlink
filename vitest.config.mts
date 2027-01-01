import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests only: no database and no network.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
