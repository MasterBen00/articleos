"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { flashcards } from "@/lib/db/schema";
import { createCardsFromHighlights, nextReview } from "./cards";

export async function generateFlashcardsAction(): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await createCardsFromHighlights(session.user.id);
  revalidatePath("/review");
}

export async function reviewCardAction(
  id: string,
  rating: "again" | "hard" | "good" | "easy",
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const [card] = await db
    .select({
      intervalDays: flashcards.intervalDays,
      ease: flashcards.ease,
    })
    .from(flashcards)
    .where(and(eq(flashcards.id, id), eq(flashcards.userId, session.user.id)))
    .limit(1);
  if (!card) return;

  const next = nextReview(card, rating);
  await db
    .update(flashcards)
    .set({
      intervalDays: next.intervalDays,
      ease: next.ease,
      lastReviewedAt: sql`now()`,
      dueAt: sql`now() + (${next.intervalDays} || ' days')::interval`,
    })
    .where(and(eq(flashcards.id, id), eq(flashcards.userId, session.user.id)));
  revalidatePath("/review");
}
