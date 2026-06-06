import { and, asc, desc, eq, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles, flashcards, highlights } from "@/lib/db/schema";

export interface ReviewCard {
  id: string;
  articleId: string;
  title: string;
  source: string;
  front: string;
  back: string;
  dueAt: Date;
  intervalDays: number;
}

function sourceOf(siteName: string | null, url: string): string {
  if (siteName?.trim()) return siteName.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function makeFront(quote: string, title: string): string {
  const words = quote.trim().split(/\s+/);
  const cue = words.slice(0, 18).join(" ");
  return `Recall the idea from "${title}": ${cue}${words.length > 18 ? "..." : ""}`;
}

export function nextReview(
  current: { intervalDays: number; ease: number },
  rating: "again" | "hard" | "good" | "easy",
) {
  if (rating === "again") return { intervalDays: 1, ease: Math.max(130, current.ease - 20) };
  const ease = rating === "easy" ? current.ease + 15 : rating === "hard" ? Math.max(130, current.ease - 15) : current.ease;
  const multiplier = rating === "hard" ? 1.2 : rating === "easy" ? 3 : 2.4;
  const base = current.intervalDays <= 0 ? 1 : current.intervalDays;
  return { intervalDays: Math.max(1, Math.round(base * multiplier)), ease };
}

export async function createCardsFromHighlights(userId: string): Promise<number> {
  const rows = await db
    .select({
      highlightId: highlights.id,
      articleId: highlights.articleId,
      quote: highlights.quote,
      note: highlights.note,
      title: articles.title,
    })
    .from(highlights)
    .innerJoin(articles, eq(articles.id, highlights.articleId))
    .where(and(eq(highlights.userId, userId), isNull(articles.deletedAt)))
    .orderBy(desc(highlights.createdAt))
    .limit(200);

  if (rows.length === 0) return 0;

  const values = rows.map((row) => {
    const title = row.title || "Untitled";
    return {
      userId,
      highlightId: row.highlightId,
      articleId: row.articleId,
      front: makeFront(row.quote, title),
      back: row.note?.trim() ? `${row.quote}\n\nNote: ${row.note.trim()}` : row.quote,
    };
  });

  const inserted = await db
    .insert(flashcards)
    .values(values)
    .onConflictDoNothing()
    .returning({ id: flashcards.id });
  return inserted.length;
}

export async function listDueCards(userId: string, limit = 20): Promise<ReviewCard[]> {
  const rows = await db
    .select({
      id: flashcards.id,
      articleId: flashcards.articleId,
      title: articles.title,
      url: articles.url,
      siteName: articles.siteName,
      front: flashcards.front,
      back: flashcards.back,
      dueAt: flashcards.dueAt,
      intervalDays: flashcards.intervalDays,
    })
    .from(flashcards)
    .innerJoin(articles, eq(articles.id, flashcards.articleId))
    .where(
      and(
        eq(flashcards.userId, userId),
        lte(flashcards.dueAt, sql`now()`),
        isNull(articles.deletedAt),
      ),
    )
    .orderBy(asc(flashcards.dueAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    articleId: row.articleId,
    title: row.title || "Untitled",
    source: sourceOf(row.siteName, row.url),
    front: row.front,
    back: row.back,
    dueAt: row.dueAt,
    intervalDays: row.intervalDays,
  }));
}

export async function getReviewStats(userId: string) {
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      due: sql<number>`count(*) filter (where ${flashcards.dueAt} <= now())::int`,
    })
    .from(flashcards)
    .where(eq(flashcards.userId, userId));
  return row ?? { total: 0, due: 0 };
}
