import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: {
      // Removal sends wait between emails; tests don't need to
      EMAIL_SEND_DELAY_MS: "0",
      COOLDOWN_DAYS: "45",
    },
  },
});
