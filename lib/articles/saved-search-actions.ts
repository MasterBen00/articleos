"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { savedSearches } from "@/lib/db/schema";

/** Save the current library query under a name. */
export async function saveSearchAction(
  name: string,
  query: string,
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const cleanName = name.replace(/\s+/g, " ").trim().slice(0, 80);
  if (!cleanName) return;
  await db.insert(savedSearches).values({
    userId: session.user.id,
    name: cleanName,
    query: query.slice(0, 500),
  });
  revalidatePath("/");
}

/** Delete a saved search owned by the user. */
export async function deleteSavedSearchAction(id: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await db
    .delete(savedSearches)
    .where(and(eq(savedSearches.id, id), eq(savedSearches.userId, session.user.id)));
  revalidatePath("/");
}
