"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import { rescueStaleJobs } from "./queue";
import { processDueJobs } from "./worker";

export async function drainJobsAction(): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await processDueJobs(10);
  revalidatePath("/jobs");
}

export async function rescueJobsAction(): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await rescueStaleJobs(10 * 60 * 1000);
  revalidatePath("/jobs");
}

export async function retryJobAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db
    .update(jobs)
    .set({
      status: "retry",
      lockedAt: null,
      nextRunAt: sql`now()`,
      lastError: null,
      updatedAt: sql`now()`,
    })
    .where(eq(jobs.id, id));
  revalidatePath("/jobs");
}
