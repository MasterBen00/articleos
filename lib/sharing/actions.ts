"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { getOrCreateShareLink, revokeShareLink } from "./links";

export async function createShareLinkAction(articleId: string): Promise<string | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const token = await getOrCreateShareLink(articleId, session.user.id);
  revalidatePath(`/read/${articleId}`);
  return token ? `/share/${token}` : null;
}

export async function revokeShareLinkAction(articleId: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await revokeShareLink(articleId, session.user.id);
  revalidatePath(`/read/${articleId}`);
}
