import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Add it to .env.local (see docs/setup.md).",
  );
}

/**
 * Reuse a single postgres.js client across hot reloads in dev and across
 * warm Fluid Compute invocations in production, so we don't exhaust connections.
 */
const globalForDb = globalThis as unknown as {
  __articleosClient?: ReturnType<typeof postgres>;
};

const client =
  globalForDb.__articleosClient ?? postgres(connectionString, { max: 10 });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__articleosClient = client;
}

export const db = drizzle(client, { schema });
export { schema };
