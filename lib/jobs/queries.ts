import { desc, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";

export async function listRecentJobs(limit = 50) {
  return db
    .select({
      id: jobs.id,
      kind: jobs.kind,
      status: jobs.status,
      payload: jobs.payload,
      attempts: jobs.attempts,
      maxAttempts: jobs.maxAttempts,
      nextRunAt: jobs.nextRunAt,
      lockedAt: jobs.lockedAt,
      lastError: jobs.lastError,
      completedAt: jobs.completedAt,
      createdAt: jobs.createdAt,
      updatedAt: jobs.updatedAt,
    })
    .from(jobs)
    .orderBy(desc(jobs.updatedAt))
    .limit(limit);
}

export async function getJobStats() {
  const rows = await db
    .select({
      status: jobs.status,
      count: sql<number>`count(*)::int`,
    })
    .from(jobs)
    .where(inArray(jobs.status, ["pending", "retry", "running", "failed", "completed"]))
    .groupBy(jobs.status);

  return rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.status] = row.count;
    return acc;
  }, {});
}
