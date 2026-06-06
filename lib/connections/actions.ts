"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  bulkAddToCollection,
  createCollection,
} from "@/lib/articles/collection-actions";

export async function createConnectionCollectionAction(
  name: string,
  articleIds: string[],
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const id = await createCollection(name || "Connected reading");
  if (!id) return;
  await bulkAddToCollection(id, articleIds);
  redirect(`/collections/${id}`);
}
