import { defineConfig } from "vitest/config";

// Mirror the tsconfig "@/*" path alias so tests can import modules the same way
// the app does.
export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
  },
  resolve: {
    alias: {
      "@": import.meta.dirname,
    },
  },
});
