"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { deleteConversation, renameConversation } from "./conversations";

/** Rename a conversation owned by the signed-in user. */
export async function renameConversationAction(
  id: string,
  title: string,
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await renameConversation(id, session.user.id, title);
  revalidatePath("/ask");
}

/** Delete a conversation, then return to a fresh /ask. */
export async function deleteConversationAction(id: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await deleteConversation(id, session.user.id);
  revalidatePath("/ask");
  redirect("/ask");
}
