import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { rateLimits } from "@/lib/db/schema";

export interface RateLimitPolicy {
  namespace: string;
  limit: number;
  windowMs: number;
  message: string;
}

function floorWindow(now: Date, windowMs: number): Date {
  return new Date(Math.floor(now.getTime() / windowMs) * windowMs);
}

export async function getRequestIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return h.get("x-real-ip") ?? "unknown";
}

export async function enforceRateLimit(
  actorKey: string,
  policy: RateLimitPolicy,
): Promise<void> {
  const now = new Date();
  const windowStart = floorWindow(now, policy.windowMs);

  await db
    .insert(rateLimits)
    .values({
      namespace: policy.namespace,
      actorKey,
      windowStart,
      hits: 1,
    })
    .onConflictDoUpdate({
      target: [
        rateLimits.namespace,
        rateLimits.actorKey,
        rateLimits.windowStart,
      ],
      set: {
        hits: sql`${rateLimits.hits} + 1`,
        updatedAt: sql`now()`,
      },
    });

  const [row] = await db
    .select({ hits: rateLimits.hits })
    .from(rateLimits)
    .where(
      and(
        eq(rateLimits.namespace, policy.namespace),
        eq(rateLimits.actorKey, actorKey),
        eq(rateLimits.windowStart, windowStart),
      ),
    )
    .limit(1);

  if ((row?.hits ?? 0) > policy.limit) {
    throw new Error(policy.message);
  }
}
