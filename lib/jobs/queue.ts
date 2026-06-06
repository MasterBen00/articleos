import { and, eq, inArray, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";

export interface EnrichArticleJobPayload {
  articleId: string;
  userId: string;
}

export async function enqueueEnrichmentJob(
  payload: EnrichArticleJobPayload,
): Promise<void> {
  const dedupeKey = `enrich:${payload.articleId}`;
  const [existing] = await db
    .select({ id: jobs.id })
    .from(jobs)
    .where(
      and(
        eq(jobs.dedupeKey, dedupeKey),
        inArray(jobs.status, ["pending", "running", "retry"]),
      ),
    )
    .limit(1);

  if (existing) return;

  await db.insert(jobs).values({
    kind: "enrich-article",
    status: "pending",
    payload: payload as unknown as Record<string, unknown>,
    dedupeKey,
  });
}

export async function enqueueEnrichmentJobs(
  payloads: EnrichArticleJobPayload[],
): Promise<void> {
  for (const payload of payloads) {
    await enqueueEnrichmentJob(payload);
  }
}

export async function rescueStaleJobs(staleMs: number): Promise<number> {
  const cutoff = new Date(Date.now() - staleMs);
  const rescued = await db
    .update(jobs)
    .set({
      status: "retry",
      lockedAt: null,
      nextRunAt: new Date(),
      updatedAt: new Date(),
      lastError: "Recovered after stale lock.",
    })
    .where(
      and(
        eq(jobs.status, "running"),
        lt(jobs.lockedAt, cutoff),
      ),
    )
    .returning({ id: jobs.id });

  return rescued.length;
}
