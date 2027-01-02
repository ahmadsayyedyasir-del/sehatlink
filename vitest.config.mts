import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests only: no database and no network.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    // Every file of lib/ counts, also the ones no unit test loads. No threshold: the number is reported.
    coverage: { provider: "v8", include: ["lib/**/*.{ts,tsx}"], reporter: ["text", "json-summary", "html"] },
  },
});
