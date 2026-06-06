import { and, asc, eq, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import { enrichArticle } from "@/lib/enrich/enrich";
import { rescueStaleJobs } from "./queue";

const LOCK_STALE_MS = 10 * 60 * 1000;

type JobPayload = {
  articleId?: string;
  userId?: string;
};

function retryDelayMs(attempts: number): number {
  return Math.min(60 * 60 * 1000, 30_000 * 2 ** Math.max(0, attempts - 1));
}

async function claimJob() {
  const now = new Date();
  const [candidate] = await db
    .select({
      id: jobs.id,
      kind: jobs.kind,
      payload: jobs.payload,
      attempts: jobs.attempts,
      maxAttempts: jobs.maxAttempts,
    })
    .from(jobs)
    .where(
      and(
        inArray(jobs.status, ["pending", "retry"]),
        lte(jobs.nextRunAt, now),
      ),
    )
    .orderBy(asc(jobs.nextRunAt), asc(jobs.createdAt))
    .limit(1);

  if (!candidate) return null;

  const [claimed] = await db
    .update(jobs)
    .set({
      status: "running",
      lockedAt: now,
      attempts: sql`${jobs.attempts} + 1`,
      updatedAt: now,
    })
    .where(
      and(
        eq(jobs.id, candidate.id),
        inArray(jobs.status, ["pending", "retry"]),
      ),
    )
    .returning({
      id: jobs.id,
      kind: jobs.kind,
      payload: jobs.payload,
      attempts: jobs.attempts,
      maxAttempts: jobs.maxAttempts,
    });

  return claimed ?? null;
}

async function processJob(job: {
  id: string;
  kind: string;
  payload: Record<string, unknown>;
  attempts: number;
  maxAttempts: number;
}) {
  try {
    if (job.kind === "enrich-article") {
      const payload = job.payload as JobPayload;
      if (!payload.articleId || !payload.userId) {
        throw new Error("Missing enrichment payload.");
      }
      await enrichArticle(payload.articleId, payload.userId);
    } else {
      throw new Error(`Unknown job kind: ${job.kind}`);
    }

    await db
      .update(jobs)
      .set({
        status: "completed",
        completedAt: new Date(),
        lockedAt: null,
        lastError: null,
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, job.id));

    return { completed: 1, failed: 0, retried: 0 };
  } catch (error) {
    const attempts = job.attempts;
    const terminal = attempts >= job.maxAttempts;
    await db
      .update(jobs)
      .set({
        status: terminal ? "failed" : "retry",
        lockedAt: null,
        lastError: (error as Error).message,
        nextRunAt: terminal
          ? new Date()
          : new Date(Date.now() + retryDelayMs(attempts)),
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, job.id));

    return { completed: 0, failed: terminal ? 1 : 0, retried: terminal ? 0 : 1 };
  }
}

export async function processDueJobs(limit = 10) {
  await rescueStaleJobs(LOCK_STALE_MS);

  let completed = 0;
  let failed = 0;
  let retried = 0;
  let processed = 0;

  while (processed < limit) {
    const job = await claimJob();
    if (!job) break;
    processed += 1;
    const result = await processJob(job);
    completed += result.completed;
    failed += result.failed;
    retried += result.retried;
  }

  return { processed, completed, failed, retried };
}

export async function getQueueCounts() {
  const rows = await db
    .select({
      status: jobs.status,
      count: sql<number>`count(*)::int`,
    })
    .from(jobs)
    .where(inArray(jobs.status, ["pending", "retry", "running", "failed"]))
    .groupBy(jobs.status);

  return rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.status] = row.count;
    return acc;
  }, {});
}
