import { defineConfig } from "vitest/config";

// Mirror the tsconfig "@/*" path alias so tests can import modules the same way
// the app does.
export default defineConfig({
  resolve: {
    alias: {
      "@": import.meta.dirname,
    },
  },
});
