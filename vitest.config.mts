import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  resolve: { alias: { "@": resolve(import.meta.dirname) } },
  test: {
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgres://ilyn:ilyn@localhost:5432/ilyn_test",
      PAYMENTS_MODE: "mock",
      APP_SECRET: "test-secret",
    },
    globalSetup: "./tests/setup.ts",
    fileParallelism: false,
  },
});
