/**
 * End-to-end verification of Slice 9 (ambient AI) against the live DB and a mock
 * OpenAI-compatible chat + embeddings server.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice9.ts
 *
 * Covers the enrichment "queue" (enriched_at IS NULL) processor, per-user
 * scoping, idempotence (already-enriched are skipped), and the digest query.
 */
import { createServer } from "node:http";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import { enrichPending } from "../lib/enrich/queue";
import { getRecentForDigest } from "../lib/digest/digest";

const EMAIL_A = "verify9-a@example.com";
const EMAIL_B = "verify9-b@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

const server = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    if (req.url?.endsWith("/chat/completions")) {
      const sys: string = JSON.parse(raw || "{}").messages?.[0]?.content ?? "";
      let content = "A summary.";
      if (/JSON array/i.test(sys)) content = '["ambient","ai"]';
      else if (/Classify/i.test(sys)) content = "News";
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ choices: [{ message: { content } }] }));
    } else if (req.url?.endsWith("/embeddings")) {
      const input: string[] = JSON.parse(raw || "{}").input ?? [];
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ data: input.map(() => ({ embedding: [0.5, 0.5] })) }));
    } else res.writeHead(404).end();
  });
});

async function main() {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("no address");
  process.env.AI_PROVIDER = "openai";
  process.env.AI_BASE_URL = `http://127.0.0.1:${addr.port}/v1`;
  process.env.AI_MODEL = "mock-chat";
  process.env.AI_EMBED_MODEL = "mock-embed";

  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));
  const a = await createUser({ email: EMAIL_A, name: "A", passwordHash: await hashPassword("pw-aaaaaa") });
  const b = await createUser({ email: EMAIL_B, name: "B", passwordHash: await hashPassword("pw-bbbbbb") });

  // Two pending (enriched_at null) for A, one already-enriched, one for B.
  const [p1] = await db.insert(articles).values({ userId: a.id, url: "https://x/1", title: "Pending One", textContent: "body one" }).returning({ id: articles.id });
  await db.insert(articles).values({ userId: a.id, url: "https://x/2", title: "Pending Two", textContent: "body two" });
  await db.insert(articles).values({ userId: a.id, url: "https://x/3", title: "Done", textContent: "b", enrichedAt: new Date() });
  await db.insert(articles).values({ userId: b.id, url: "https://x/4", title: "B's Article", textContent: "b" });

  console.log("1. enrichPending processes the user's pending articles");
  const before = await db.select().from(articles).where(and(eq(articles.userId, a.id), isNull(articles.enrichedAt)));
  assert(before.length === 2, `2 pending for A before (${before.length})`);
  const r = await enrichPending(a.id, 10);
  assert(r.enriched === 2, `enriched 2 (${r.enriched})`);
  const after = await db.select().from(articles).where(and(eq(articles.userId, a.id), isNull(articles.enrichedAt)));
  assert(after.length === 0, "no pending left for A");

  console.log("2. Enrichment outputs persisted");
  const [one] = await db.select().from(articles).where(eq(articles.id, p1.id));
  assert(one.summary === "A summary.", "summary set");
  assert(one.category === "News", "category set");
  assert(one.tags?.length === 2, "tags set");
  assert(Array.isArray(one.embedding), "embedding set");

  console.log("3. Per-user scoping — B's article untouched");
  const [bArt] = await db.select().from(articles).where(eq(articles.userId, b.id));
  assert(bArt.enrichedAt === null, "B's article still pending after A's run");

  console.log("4. Idempotent — re-run enriches nothing for A");
  const r2 = await enrichPending(a.id, 10);
  assert(r2.enriched === 0, "second run enriches 0");

  console.log("5. Digest query returns recent unread");
  const digest = await getRecentForDigest(a.id);
  assert(digest.length >= 1, "digest has items");
  assert(digest.every((d) => typeof d.title === "string"), "digest items shaped");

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
