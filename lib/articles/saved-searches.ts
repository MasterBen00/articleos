import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { savedSearches, type SavedSearch } from "@/lib/db/schema";

/** A user's saved searches, newest first. */
export async function listSavedSearches(
  userId: string,
): Promise<SavedSearch[]> {
  return db
    .select()
    .from(savedSearches)
    .where(eq(savedSearches.userId, userId))
    .orderBy(desc(savedSearches.createdAt));
}
