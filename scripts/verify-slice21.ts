/**
 * End-to-end verification of Slice 21 (organization) against the DB.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice21.ts
 *
 * Covers collection membership/counts and soft delete: trashed articles vanish
 * from the library, stats, related, and collection counts, appear in the trash
 * view, and come back on restore.
 */
import { and, eq, sql } from "drizzle-orm";
import { db } from "../lib/db";
import {
  articles,
  collections,
  collectionArticles,
  users,
} from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import { queryArticlesPage, getLibraryStats, getArticle } from "../lib/articles/queries";
import { getRelated } from "../lib/recommend/related";
import {
  listCollectionsWithCounts,
  getCollectionWithArticles,
  collectionIdsForArticle,
} from "../lib/articles/collections";
import type { LibraryFilters } from "../lib/articles/filters";

const EMAIL = "verify21@example.com";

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
  await db.delete(users).where(eq(users.email, EMAIL));
  const u = await createUser({
    email: EMAIL,
    name: "U",
    passwordHash: await hashPassword("pw-uuuuuu"),
  });

  const [a1] = await db
    .insert(articles)
    .values({ userId: u.id, url: "https://x/1", title: "One", embedding: [1, 0, 0] })
    .returning({ id: articles.id });
  const [a2] = await db
    .insert(articles)
    .values({ userId: u.id, url: "https://x/2", title: "Two", embedding: [0.9, 0.1, 0] })
    .returning({ id: articles.id });

  console.log("1. Collections membership + counts");
  const [col] = await db
    .insert(collections)
    .values({ userId: u.id, name: "Reading list" })
    .returning({ id: collections.id });
  await db
    .insert(collectionArticles)
    .values([
      { collectionId: col.id, articleId: a1.id },
      { collectionId: col.id, articleId: a2.id },
    ]);

  let cols = await listCollectionsWithCounts(u.id);
  assert(cols[0].count === 2, "collection counts its two members");
  const detail = await getCollectionWithArticles(col.id, u.id);
  assert(detail?.items.length === 2, "collection lists its articles");
  assert(
    (await collectionIdsForArticle(a1.id, u.id)).includes(col.id),
    "article knows its collection",
  );

  console.log("2. Soft delete hides everywhere but trash");
  await db
    .update(articles)
    .set({ deletedAt: sql`now()` })
    .where(and(eq(articles.id, a1.id), eq(articles.userId, u.id)));

  const lib = await queryArticlesPage(u.id, f());
  assert(lib.total === 1, "library excludes the trashed article");
  const trash = await queryArticlesPage(u.id, f({ view: "trash" }));
  assert(trash.total === 1 && trash.items[0].id === a1.id, "trash view shows it");

  const stats = await getLibraryStats(u.id);
  assert(stats.total === 1, "stats exclude the trashed article");
  assert((await getArticle(a1.id, u.id)) === null, "reader 404s the trashed article");

  const related = await getRelated(a2.id, u.id);
  assert(
    !related.some((r) => r.id === a1.id),
    "related excludes the trashed article",
  );

  cols = await listCollectionsWithCounts(u.id);
  assert(cols[0].count === 1, "collection count drops the trashed member");

  console.log("3. Restore brings it back");
  await db
    .update(articles)
    .set({ deletedAt: null })
    .where(and(eq(articles.id, a1.id), eq(articles.userId, u.id)));
  assert((await queryArticlesPage(u.id, f())).total === 2, "restored into library");

  console.log("4. Cleanup");
  await db.delete(users).where(eq(users.id, u.id));

  console.log("\nALL CHECKS PASSED ✅");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("\n❌", err);
    process.exit(1);
  });
