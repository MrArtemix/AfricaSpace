import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";

export default defineConfig({
  envPrefix: ["DATABASE_URL", "BETTER_AUTH", "S3_", "COOKIE", "ALLOWED", "FRONTEND", "RESEND", "MAIL_", "PG_BOSS", "ONESIGNAL", "NODE_ENV", "PORT"],
  test: {
    globals: true,
    environment: "node",
    include: ["src/**/*.test.ts"],
    testTimeout: 120_000,
    setupFiles: ["./src/__tests__/setup.ts"],
  },
});
