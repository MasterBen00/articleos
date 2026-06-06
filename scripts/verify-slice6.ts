/**
 * End-to-end verification of Slice 6 (RSS) against the live DB and a MOCK HTTP
 * server serving feed XML.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice6.ts
 *
 * Proves: refreshFeed inserts feed items as articles linked to the feed;
 * re-refresh is idempotent (dedup by (user_id, url)); per-user scoping; and
 * deleting a feed nulls article.feed_id but keeps the articles.
 */
import { createServer } from "node:http";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, feeds, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import { refreshFeed } from "../lib/feeds/refresh";

const EMAIL_A = "verify6-a@example.com";
const EMAIL_B = "verify6-b@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

// Mutable item count so we can add an item between refreshes.
let extraItem = "";
const FEED_XML = () => `<?xml version="1.0"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Mock Tech Feed</title>
    <item>
      <title>Post One</title>
      <link>https://mock.example.com/post-one</link>
      <pubDate>Wed, 01 Jan 2025 12:00:00 GMT</pubDate>
      <description>Summary one.</description>
      <content:encoded><![CDATA[<p>Body one</p><script>bad()</script>]]></content:encoded>
    </item>
    <item>
      <title>Post Two</title>
      <link>https://mock.example.com/post-two</link>
      <description>Summary two.</description>
    </item>
    ${extraItem}
  </channel>
</rss>`;

const server = createServer((_req, res) => {
  res.writeHead(200, { "content-type": "application/rss+xml" });
  res.end(FEED_XML());
});

async function main() {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("no address");
  const feedUrl = `http://127.0.0.1:${addr.port}/feed.xml`;
  console.log("Mock feed at " + feedUrl);

  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));

  const userA = await createUser({ email: EMAIL_A, name: "A", passwordHash: await hashPassword("pw-aaaaaa") });
  const userB = await createUser({ email: EMAIL_B, name: "B", passwordHash: await hashPassword("pw-bbbbbb") });
  const [feedA] = await db.insert(feeds).values({ userId: userA.id, url: feedUrl }).returning();
  const [feedB] = await db.insert(feeds).values({ userId: userB.id, url: feedUrl }).returning();

  console.log("1. First refresh inserts feed items as articles");
  const r1 = await refreshFeed(feedA);
  assert(r1.added === 2, `added 2 articles (${r1.added})`);
  const aArticles = await db.select().from(articles).where(eq(articles.userId, userA.id));
  assert(aArticles.length === 2, "user A has 2 articles");
  assert(aArticles.every((a) => a.feedId === feedA.id), "articles linked to the feed");
  const one = aArticles.find((a) => a.url === "https://mock.example.com/post-one");
  assert(one?.siteName === "Mock Tech Feed", "siteName set from feed title");
  assert(one?.contentHtml?.includes("Body one"), "content stored");
  assert(!one?.contentHtml?.includes("script"), "content sanitized (no script)");
  assert(one?.publishedAt instanceof Date, "publishedAt captured");

  console.log("2. Re-refresh is idempotent");
  const r2 = await refreshFeed(feedA);
  assert(r2.added === 0, "no duplicates added on second refresh");

  console.log("3. New feed item is picked up");
  extraItem = `<item><title>Post Three</title><link>https://mock.example.com/post-three</link><description>Three.</description></item>`;
  const r3 = await refreshFeed(feedA);
  assert(r3.added === 1, "one new article added");

  console.log("4. Per-user scoping");
  await refreshFeed(feedB);
  const aCount = (await db.select().from(articles).where(eq(articles.userId, userA.id))).length;
  const bCount = (await db.select().from(articles).where(eq(articles.userId, userB.id))).length;
  assert(aCount === 3 && bCount === 3, "each user has their own copies (3 each)");

  console.log("5. Deleting a feed keeps its articles (feed_id -> null)");
  await db.delete(feeds).where(and(eq(feeds.id, feedA.id), eq(feeds.userId, userA.id)));
  const stillThere = await db.select().from(articles).where(eq(articles.userId, userA.id));
  assert(stillThere.length === 3, "articles remain after unsubscribe");
  const orphaned = await db
    .select()
    .from(articles)
    .where(and(eq(articles.userId, userA.id), isNull(articles.feedId)));
  assert(orphaned.length === 3, "their feed_id was set to null");

  console.log("6. Cleanup");
  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));

  console.log("\nALL CHECKS PASSED ✅");
  server.close();
  process.exit(0);
}

main().catch((err) => {
  console.error("\nVERIFICATION FAILED ❌");
  console.error(err);
  server.close();
  process.exit(1);
});
