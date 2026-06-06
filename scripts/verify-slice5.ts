/**
 * End-to-end verification of Slice 5 (recommendations) against the live DB and a
 * MOCK /v1/embeddings server returning deterministic topic vectors.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice5.ts
 *
 * Proves: the embedder hits an OpenAI-compatible /embeddings endpoint; stored
 * embeddings drive content-similarity ranking; the heuristic fallback (source
 * affinity) works without embeddings; continue-reading surfaces in-progress
 * articles; recommendations are per-user scoped.
 */
import { createServer } from "node:http";
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import { getEmbedder } from "../lib/ai/config";
import { getRecommendations } from "../lib/recommend/recommend";

const EMAIL_A = "verify5-a@example.com";
const EMAIL_B = "verify5-b@example.com";
const EMAIL_C = "verify5-c@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

// Deterministic topic vector so similarity is meaningful.
function vecFor(text: string): number[] {
  const t = text.toLowerCase();
  return [
    t.includes("cook") || t.includes("recipe") ? 1 : 0,
    t.includes("space") || t.includes("planet") ? 1 : 0,
    t.includes("money") || t.includes("finance") ? 1 : 0,
  ];
}

const server = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    if (req.url?.endsWith("/embeddings") && req.method === "POST") {
      const input: string[] = JSON.parse(raw || "{}").input ?? [];
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({ data: input.map((t) => ({ embedding: vecFor(t) })) }),
      );
    } else {
      res.writeHead(404).end();
    }
  });
});

async function embedPending(userId: string) {
  const embedder = getEmbedder();
  if (!embedder) throw new Error("embedder not configured");
  const pending = await db
    .select({ id: articles.id, title: articles.title, textContent: articles.textContent })
    .from(articles)
    .where(eq(articles.userId, userId));
  const vectors = await embedder.embed(
    pending.map((p) => `${p.title ?? ""}\n${p.textContent ?? ""}`),
  );
  for (let i = 0; i < pending.length; i++) {
    await db
      .update(articles)
      .set({ embedding: vectors[i], embeddingModel: "mock" })
      .where(eq(articles.id, pending[i].id));
  }
}

async function main() {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("no address");
  process.env.AI_PROVIDER = "openai";
  process.env.AI_EMBED_MODEL = "mock-embed";
  process.env.AI_BASE_URL = `http://127.0.0.1:${addr.port}/v1`;
  console.log("Mock /v1/embeddings at " + process.env.AI_BASE_URL);

  for (const e of [EMAIL_A, EMAIL_B, EMAIL_C]) {
    await db.delete(users).where(eq(users.email, e));
  }

  const userA = await createUser({ email: EMAIL_A, name: "A", passwordHash: await hashPassword("pw-aaaaaa") });
  const userB = await createUser({ email: EMAIL_B, name: "B", passwordHash: await hashPassword("pw-bbbbbb") });
  const userC = await createUser({ email: EMAIL_C, name: "C", passwordHash: await hashPassword("pw-cccccc") });

  console.log("1. Embedding-based ranking (user A)");
  // Engaged: a cooking article fully read.
  await db.insert(articles).values({
    userId: userA.id, url: "https://a.com/engaged-cook", title: "My Favorite Recipe",
    siteName: "FoodRead", textContent: "A cooking recipe with detailed steps.",
    openCount: 2, isRead: true, maxScrollPct: 95, totalReadSeconds: 240,
  });
  // Candidates (unread), same unseen source so affinity is equal -> sim decides.
  const [cookCand] = await db.insert(articles).values({
    userId: userA.id, url: "https://x.com/cook2", title: "Another Recipe",
    siteName: "NewSite", textContent: "More cooking and recipe ideas.",
  }).returning({ id: articles.id });
  await db.insert(articles).values({
    userId: userA.id, url: "https://x.com/space1", title: "Mars Mission",
    siteName: "NewSite", textContent: "Space exploration and planet science.",
  });
  // A continue-reading item (opened, not finished).
  const [reading] = await db.insert(articles).values({
    userId: userA.id, url: "https://a.com/reading", title: "Half Read",
    siteName: "FoodRead", textContent: "cooking partial", openCount: 1, isRead: true,
    maxScrollPct: 40, totalReadSeconds: 30,
  }).returning({ id: articles.id });

  await embedPending(userA.id);
  const recsA = await getRecommendations(userA.id);
  assert(recsA.recommended.length >= 2, "user A has recommendations");
  assert(
    recsA.recommended[0].id === cookCand.id,
    "cooking candidate ranks first (content similarity)",
  );
  assert(
    recsA.recommended[0].reason.toLowerCase().includes("similar"),
    "top rec is explained by similarity",
  );
  assert(
    recsA.continueReading.some((r) => r.id === reading.id),
    "in-progress article appears in continue reading",
  );

  console.log("2. Heuristic fallback without embeddings (user C)");
  await db.insert(articles).values({
    userId: userC.id, url: "https://c.com/engaged", title: "Loved This",
    siteName: "AffSite", textContent: "x", openCount: 2, isRead: true,
    maxScrollPct: 90, totalReadSeconds: 200,
  });
  const [affCand] = await db.insert(articles).values({
    userId: userC.id, url: "https://c.com/aff-unread", title: "From AffSite",
    siteName: "AffSite", textContent: "y",
  }).returning({ id: articles.id });
  await db.insert(articles).values({
    userId: userC.id, url: "https://c.com/other", title: "From OtherSite",
    siteName: "OtherSite", textContent: "z",
  });
  // No embeddings stored for C -> fallback path.
  const recsC = await getRecommendations(userC.id);
  assert(
    recsC.recommended[0].id === affCand.id,
    "without embeddings, the engaged source ranks first (affinity)",
  );

  console.log("3. Per-user scoping");
  const recsB = await getRecommendations(userB.id);
  assert(recsB.recommended.length === 0 && recsB.continueReading.length === 0,
    "user B (no articles) gets empty recommendations");
  const aIds = new Set(recsA.recommended.map((r) => r.id));
  assert(![cookCand.id].some((id) => recsB.recommended.map((r) => r.id).includes(id)),
    "user B does not see user A's candidates");
  assert(aIds.size > 0, "sanity: A had candidates");

  console.log("4. Cleanup");
  for (const e of [EMAIL_A, EMAIL_B, EMAIL_C]) {
    await db.delete(users).where(eq(users.email, e));
  }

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
