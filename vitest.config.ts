import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)), "server-only": fileURLToPath(new URL("./tests/empty.ts", import.meta.url)) };
export default defineConfig({
  test: {
    projects: [
      { resolve: { alias }, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      { resolve: { alias }, test: { name: "db", include: ["tests/db/**/*.test.ts"], fileParallelism: false, globalSetup: ["tests/db/cleanup.ts"], testTimeout: 60000, hookTimeout: 120000 } },
    ],
  },
});
