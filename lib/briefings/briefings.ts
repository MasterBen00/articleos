import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { briefings } from "@/lib/db/schema";

export async function saveBriefing(input: {
  userId: string;
  title: string;
  filters: Record<string, unknown>;
  overview: string;
  articleIds: string[];
}) {
  const [row] = await db
    .insert(briefings)
    .values(input)
    .returning({ id: briefings.id });
  return row.id;
}

export async function listBriefings(userId: string) {
  return db
    .select()
    .from(briefings)
    .where(eq(briefings.userId, userId))
    .orderBy(desc(briefings.createdAt))
    .limit(20);
}
