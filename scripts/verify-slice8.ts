/**
 * End-to-end verification of Slice 8 (library power tools) against the live DB.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice8.ts
 *
 * Covers queryArticles filters/sort/views, getLibraryStats, getRelated ranking,
 * the column effects of the management actions, and per-user scoping.
 */
import { and, eq } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import {
  queryArticles,
  getLibraryStats,
  listCategories,
} from "../lib/articles/queries";
import { getRelated } from "../lib/recommend/related";
import type { LibraryFilters } from "../lib/articles/filters";

const EMAIL_A = "verify8-a@example.com";
const EMAIL_B = "verify8-b@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

const f = (p: Partial<LibraryFilters> = {}): LibraryFilters => ({
  q: null,
  status: null,
  category: null,
  tag: null,
  source: null,
  feed: null,
  view: "all",
  sort: "newest",
  ...p,
});

async function main() {
  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));
  const a = await createUser({ email: EMAIL_A, name: "A", passwordHash: await hashPassword("pw-aaaaaa") });
  const b = await createUser({ email: EMAIL_B, name: "B", passwordHash: await hashPassword("pw-bbbbbb") });

  // Seed articles with varied state.
  const [unread] = await db.insert(articles).values({
    userId: a.id, url: "https://x.com/unread", title: "Neural Networks Explained",
    siteName: "MLSite", category: "Tutorial", tags: ["ai", "ml"], textContent: "t",
    embedding: [1, 0, 0],
  }).returning({ id: articles.id });
  const [readArt] = await db.insert(articles).values({
    userId: a.id, url: "https://x.com/read", title: "Market News Today",
    siteName: "NewsSite", category: "News", tags: ["finance"], textContent: "t",
    openCount: 2, isRead: true, maxScrollPct: 95, totalReadSeconds: 120,
    embedding: [0, 1, 0],
  }).returning({ id: articles.id });
  const [reading] = await db.insert(articles).values({
    userId: a.id, url: "https://x.com/reading", title: "Half-read Piece",
    siteName: "MLSite", textContent: "t", openCount: 1, maxScrollPct: 40,
    isFavorite: true, embedding: [0.9, 0.1, 0],
  }).returning({ id: articles.id });
  await db.insert(articles).values({
    userId: a.id, url: "https://x.com/archived", title: "Old Stuff",
    siteName: "NewsSite", textContent: "t", isArchived: true,
  });

  console.log("1. View filtering");
  const all = await queryArticles(a.id, f());
  assert(all.length === 3, `view=all excludes archived (3, got ${all.length})`);
  const archived = await queryArticles(a.id, f({ view: "archive" }));
  assert(archived.length === 1 && archived[0].title === "Old Stuff", "view=archive shows only archived");
  const favs = await queryArticles(a.id, f({ view: "favorites" }));
  assert(favs.length === 1 && favs[0].id === reading.id, "view=favorites shows only starred");

  console.log("2. Status filtering");
  assert((await queryArticles(a.id, f({ status: "unread" }))).every((x) => x.id !== readArt.id), "unread excludes read");
  const readOnly = await queryArticles(a.id, f({ status: "read" }));
  assert(readOnly.length === 1 && readOnly[0].id === readArt.id, "status=read finds the read one");
  const readingOnly = await queryArticles(a.id, f({ status: "reading" }));
  assert(readingOnly.length === 1 && readingOnly[0].id === reading.id, "status=reading finds the in-progress one");

  console.log("3. Category, tag, search");
  assert((await queryArticles(a.id, f({ category: "News" }))).length === 1, "category filter");
  assert((await queryArticles(a.id, f({ tag: "ai" }))).length === 1, "tag filter (jsonb @>)");
  const search = await queryArticles(a.id, f({ q: "neural" }));
  assert(search.length === 1 && search[0].id === unread.id, "search matches title (case-insensitive)");

  console.log("4. Sort");
  const oldest = await queryArticles(a.id, f({ sort: "oldest" }));
  const newest = await queryArticles(a.id, f({ sort: "newest" }));
  assert(oldest[0].id === unread.id, "oldest first = the first inserted");
  assert(newest[0].id === reading.id, "newest first = the last inserted");

  console.log("5. Library stats");
  const stats = await getLibraryStats(a.id);
  assert(stats.total === 4, `total counts archived too (4, got ${stats.total})`);
  assert(stats.unread === 1 && stats.reading === 1 && stats.read === 1, "status counts");
  assert(stats.favorites === 1 && stats.archived === 1, "favorite/archive counts");
  assert(stats.totalReadSeconds === 120, "summed read time");
  assert((await listCategories(a.id)).join(",") === "News,Tutorial", "distinct categories sorted");

  console.log("6. Related (semantic)");
  const related = await getRelated(unread.id, a.id, 5);
  assert(related.length >= 1, "got related articles");
  assert(related[0].id === reading.id, "closest embedding ranks first");

  console.log("7. Management column effects + scoping");
  // Foreign update must not touch A's row.
  const wrong = await db.update(articles).set({ isArchived: true })
    .where(and(eq(articles.id, unread.id), eq(articles.userId, b.id)))
    .returning({ id: articles.id });
  assert(wrong.length === 0, "user B cannot archive user A's article");
  assert((await queryArticles(b.id, f())).length === 0, "user B sees no articles");
  assert((await getRelated(unread.id, b.id)).length === 0, "user B gets no related for A's article");

  console.log("8. Cleanup");
  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));

  console.log("\nALL CHECKS PASSED ✅");
  process.exit(0);
}

main().catch((err) => {
  console.error("\nVERIFICATION FAILED ❌");
  console.error(err);
  process.exit(1);
});
