/**
 * End-to-end verification of Slice 11 (account & discovery) against the live DB.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice11.ts
 *
 * AI is disabled here so saveArticleForUser doesn't call after() (no request
 * context in a script). Mock HTTP servers stand in for the article page + feed.
 */
import { createServer } from "node:http";
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, feeds, highlights, users } from "../lib/db/schema";
import { hashPassword, verifyPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";

const EMAIL_A = "verify11-a@example.com";
const EMAIL_B = "verify11-b@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

const ARTICLE_HTML = `<!DOCTYPE html><html><head><title>Mock Article</title></head>
<body><article><h1>Mock Article</h1>
<p>${"This is a substantial paragraph of readable body content. ".repeat(25)}</p>
<p>${"A second meaningful paragraph for the reader extractor. ".repeat(25)}</p>
</article></body></html>`;

const FEED_OK = `<?xml version="1.0"?><rss version="2.0"><channel><title>Mock</title>
<item><title>Item</title><link>https://mock/item</link><description>d</description></item>
</channel></rss>`;

let serveOk = true;
const server = createServer((req, res) => {
  if (req.url?.startsWith("/article")) {
    res.writeHead(200, { "content-type": "text/html" });
    res.end(ARTICLE_HTML);
  } else if (req.url?.startsWith("/feed")) {
    if (serveOk) {
      res.writeHead(200, { "content-type": "application/rss+xml" });
      res.end(FEED_OK);
    } else {
      res.writeHead(500).end("boom");
    }
  } else res.writeHead(404).end();
});

async function main() {
  // Disable AI so the shared ingestion core skips after()-scheduled enrichment.
  delete process.env.AI_MODEL;
  delete process.env.AI_EMBED_MODEL;

  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("no address");
  const base = `http://127.0.0.1:${addr.port}`;

  // Import after env is adjusted (modules read env lazily).
  const { saveArticleForUser } = await import("../lib/ingest/save");
  const { refreshFeed } = await import("../lib/feeds/refresh");

  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));
  const a = await createUser({ email: EMAIL_A, name: "A", passwordHash: await hashPassword("old-password") });
  const b = await createUser({ email: EMAIL_B, name: "B", passwordHash: await hashPassword("pw-bbbbbb") });

  console.log("1. Quick-save core (saveArticleForUser)");
  const s1 = await saveArticleForUser(a.id, `${base}/article`);
  assert(s1.ok, "saved an article");
  const dup = await saveArticleForUser(a.id, `${base}/article`);
  assert(!dup.ok, "duplicate URL rejected for same user");
  const other = await saveArticleForUser(b.id, `${base}/article`);
  assert(other.ok, "same URL allowed for a different user");

  console.log("2. Change-password flow");
  const [ua] = await db.select().from(users).where(eq(users.id, a.id));
  assert(await verifyPassword("old-password", ua.passwordHash), "current password verifies");
  assert(!(await verifyPassword("wrong", ua.passwordHash)), "wrong current rejected");
  await db.update(users).set({ passwordHash: await hashPassword("new-password-123") }).where(eq(users.id, a.id));
  const [ua2] = await db.select().from(users).where(eq(users.id, a.id));
  assert(await verifyPassword("new-password-123", ua2.passwordHash), "new password works");
  assert(!(await verifyPassword("old-password", ua2.passwordHash)), "old password no longer works");

  console.log("3. Delete-account cascade");
  const [art] = await db.select({ id: articles.id }).from(articles).where(eq(articles.userId, a.id)).limit(1);
  await db.insert(feeds).values({ userId: a.id, url: `${base}/feed` });
  await db.insert(highlights).values({ userId: a.id, articleId: art.id, quote: "q" });
  await db.delete(users).where(eq(users.id, a.id));
  assert((await db.select().from(articles).where(eq(articles.userId, a.id))).length === 0, "articles cascade-deleted");
  assert((await db.select().from(feeds).where(eq(feeds.userId, a.id))).length === 0, "feeds cascade-deleted");
  assert((await db.select().from(highlights).where(eq(highlights.userId, a.id))).length === 0, "highlights cascade-deleted");

  console.log("4. Feed error recorded, then cleared");
  const [feedB] = await db.insert(feeds).values({ userId: b.id, url: `${base}/feed` }).returning();
  serveOk = false;
  let threw = false;
  try {
    await refreshFeed(feedB);
  } catch {
    threw = true;
  }
  assert(threw, "refresh threw on a failing feed");
  const [errFeed] = await db.select().from(feeds).where(eq(feeds.id, feedB.id));
  assert(errFeed.lastError, "last_error recorded: " + errFeed.lastError);
  serveOk = true;
  await refreshFeed(feedB);
  const [okFeed] = await db.select().from(feeds).where(eq(feeds.id, feedB.id));
  assert(okFeed.lastError === null, "last_error cleared on a successful refresh");

  console.log("5. Cleanup");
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
