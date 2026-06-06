import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  chatMessages,
  conversations,
  type ChatMessage,
  type Conversation,
} from "@/lib/db/schema";
import type { ChatHistoryTurn } from "./prompt";
import { deriveConversationTitle } from "./title";

export type ChatSource = { id: string; title: string; source: string };

/** Create a new conversation titled from the first question. */
export async function createConversation(
  userId: string,
  firstQuestion: string,
): Promise<Conversation> {
  const [row] = await db
    .insert(conversations)
    .values({ userId, title: deriveConversationTitle(firstQuestion) })
    .returning();
  return row;
}

/** A user's conversations, most recently updated first. */
export async function listConversations(
  userId: string,
): Promise<Conversation[]> {
  return db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.updatedAt));
}

/** A conversation owned by the user, with its messages oldest-first. */
export async function getConversationWithMessages(
  id: string,
  userId: string,
): Promise<{ conversation: Conversation; messages: ChatMessage[] } | null> {
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
    .limit(1);
  if (!conversation) return null;

  const messages = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.conversationId, id))
    .orderBy(asc(chatMessages.createdAt));

  return { conversation, messages };
}

/** Append a message and bump the conversation's updatedAt. */
export async function appendMessage(
  conversationId: string,
  userId: string,
  role: "user" | "assistant",
  content: string,
  sources?: ChatSource[],
): Promise<void> {
  await db.insert(chatMessages).values({
    conversationId,
    userId,
    role,
    content,
    sources: sources ?? null,
  });
  await db
    .update(conversations)
    .set({ updatedAt: new Date() })
    .where(
      and(eq(conversations.id, conversationId), eq(conversations.userId, userId)),
    );
}

/** Reconstruct multi-turn history (question/answer pairs) from stored messages. */
export async function getConversationHistory(
  conversationId: string,
  userId: string,
): Promise<ChatHistoryTurn[]> {
  const rows = await db
    .select()
    .from(chatMessages)
    .where(
      and(
        eq(chatMessages.conversationId, conversationId),
        eq(chatMessages.userId, userId),
      ),
    )
    .orderBy(asc(chatMessages.createdAt));

  const turns: ChatHistoryTurn[] = [];
  let pendingQuestion: string | null = null;
  for (const row of rows) {
    if (row.role === "user") {
      pendingQuestion = row.content;
    } else if (row.role === "assistant" && pendingQuestion) {
      turns.push({ question: pendingQuestion, answer: row.content });
      pendingQuestion = null;
    }
  }
  return turns;
}

/** Rename a conversation (user-scoped). */
export async function renameConversation(
  id: string,
  userId: string,
  title: string,
): Promise<void> {
  const clean = title.replace(/\s+/g, " ").trim().slice(0, 80);
  if (!clean) return;
  await db
    .update(conversations)
    .set({ title: clean, updatedAt: new Date() })
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
}

/** Delete a conversation and its messages (cascade). */
export async function deleteConversation(
  id: string,
  userId: string,
): Promise<void> {
  await db
    .delete(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
}
