/**
 * End-to-end verification of Slice 17 (smarter curation) against the DB.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice17.ts
 *
 * Covers digest filters, recommendation feedback (exclude/boost) in
 * getRecommendations, and the feed `feed` library filter + rule columns.
 */
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, feeds, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import { getRecentForDigest } from "../lib/digest/digest";
import { getRecommendations } from "../lib/recommend/recommend";
import { queryArticlesPage } from "../lib/articles/queries";
import type { LibraryFilters } from "../lib/articles/filters";

const EMAIL = "verify17@example.com";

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

  console.log("1. Digest filters");
  await db.insert(articles).values([
    { userId: u.id, url: "https://x/1", title: "Fresh unread", category: "News", tags: ["ai"] },
    { userId: u.id, url: "https://x/2", title: "Read one", category: "News", openCount: 3, isRead: true, maxScrollPct: 90 },
    { userId: u.id, url: "https://x/3", title: "Fav unread", isFavorite: true, category: "Tech" },
  ]);

  const unread = await getRecentForDigest(u.id, {
    days: 7,
    scope: "unread",
    category: null,
    tag: null,
    source: null,
  });
  assert(unread.every((i) => i.title !== "Read one"), "unread scope excludes read");

  const favs = await getRecentForDigest(u.id, {
    days: 7,
    scope: "favorites",
    category: null,
    tag: null,
    source: null,
  });
  assert(favs.length === 1 && favs[0].title === "Fav unread", "favorites scope");

  const newsCat = await getRecentForDigest(u.id, {
    days: 7,
    scope: "all",
    category: "News",
    tag: null,
    source: null,
  });
  assert(newsCat.length === 2, "category filter (all scope) finds both News");

  console.log("2. Recommendation feedback");
  // Two unread candidates; hide one, and the other should remain.
  const [keep] = await db
    .insert(articles)
    .values({ userId: u.id, url: "https://r/keep", title: "Keep me", siteName: "S" })
    .returning({ id: articles.id });
  const [hide] = await db
    .insert(articles)
    .values({ userId: u.id, url: "https://r/hide", title: "Hide me", siteName: "S" })
    .returning({ id: articles.id });

  await db.update(articles).set({ recFeedback: "hidden" }).where(eq(articles.id, hide.id));
  const recs = await getRecommendations(u.id);
  const recIds = recs.recommended.map((r) => r.id);
  assert(recIds.includes(keep.id), "kept article still recommended");
  assert(!recIds.includes(hide.id), "hidden article excluded from recommendations");

  console.log("3. Feed filter + rule columns");
  const [feed] = await db
    .insert(feeds)
    .values({
      userId: u.id,
      url: "https://feed.example/rss",
      isMuted: true,
      includeKeywords: "rust, go",
      excludeKeywords: "sponsored",
    })
    .returning();
  assert(feed.isMuted === true, "isMuted column persists");
  assert(feed.includeKeywords === "rust, go", "include keywords persist");

  await db
    .insert(articles)
    .values({ userId: u.id, url: "https://feed/a", title: "From feed", feedId: feed.id });
  const byFeed = await queryArticlesPage(u.id, f({ feed: feed.id }));
  assert(byFeed.total === 1, "feed library filter narrows to that feed");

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
