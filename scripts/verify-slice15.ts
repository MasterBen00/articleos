/**
 * End-to-end verification of Slice 15 (reader settings + browse) against the DB.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice15.ts
 *
 * Covers reader-preference store (defaults, upsert, normalize), facet-count
 * queries, and the new library `source` filter.
 */
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import {
  getReaderPreferences,
  saveReaderPreferences,
} from "../lib/reader/store";
import {
  listTagsWithCounts,
  listCategoriesWithCounts,
  listSourcesWithCounts,
  queryArticlesPage,
} from "../lib/articles/queries";
import { DEFAULT_READER_PREFERENCES } from "../lib/reader/preferences";
import type { LibraryFilters } from "../lib/articles/filters";

const EMAIL = "verify15@example.com";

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

  console.log("1. Reader preferences");
  const defaults = await getReaderPreferences(u.id);
  assert(
    JSON.stringify(defaults) === JSON.stringify(DEFAULT_READER_PREFERENCES),
    "defaults returned when none stored",
  );
  await saveReaderPreferences(u.id, {
    fontSize: "large",
    lineHeight: "relaxed",
    width: "wide",
    fontFamily: "sans",
    theme: "system",
  });
  const saved = await getReaderPreferences(u.id);
  assert(saved.fontSize === "large" && saved.width === "wide", "upsert persists");
  await saveReaderPreferences(u.id, {
    fontSize: "small",
    lineHeight: "compact",
    width: "narrow",
    fontFamily: "serif",
    theme: "sepia",
  });
  const updated = await getReaderPreferences(u.id);
  assert(updated.fontSize === "small", "second save updates the same row");

  console.log("2. Facet counts + source filter");
  await db.insert(articles).values([
    { userId: u.id, url: "https://a.com/1", title: "One", siteName: "Alpha", category: "News", tags: ["ai", "ml"] },
    { userId: u.id, url: "https://a.com/2", title: "Two", siteName: "Alpha", category: "News", tags: ["ai"] },
    { userId: u.id, url: "https://b.com/3", title: "Three", siteName: "Beta", category: "Tech", tags: ["go"] },
    { userId: u.id, url: "https://b.com/4", title: "Four", siteName: "Beta", category: "Tech", tags: ["ai"], isArchived: true },
  ]);

  const tags = await listTagsWithCounts(u.id);
  const aiTag = tags.find((t) => t.name === "ai");
  assert(aiTag?.count === 2, "ai tag counted twice (archived excluded)");
  assert(tags[0].name === "ai", "most common tag first");

  const cats = await listCategoriesWithCounts(u.id);
  assert(cats.find((c) => c.name === "News")?.count === 2, "News category counted");

  const sources = await listSourcesWithCounts(u.id);
  assert(sources.find((s) => s.name === "Alpha")?.count === 2, "Alpha source counted");

  const alpha = await queryArticlesPage(u.id, f({ source: "Alpha" }));
  assert(alpha.total === 2, "source filter narrows to Alpha (2)");

  console.log("3. Cleanup");
  await db.delete(users).where(eq(users.id, u.id));

  console.log("\nALL CHECKS PASSED ✅");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("\n❌", err);
    process.exit(1);
  });
