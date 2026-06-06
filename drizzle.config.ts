import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";

// Load local env so drizzle-kit CLI commands can read DATABASE_URL.
config({ path: ".env.local" });

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  strict: true,
  verbose: true,
});
