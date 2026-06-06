/**
 * End-to-end verification of Slice 12 (Ask Your Reading RAG + Dashboard) against
 * the live DB and a mock /v1/embeddings server.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice12.ts
 */
import { createServer } from "node:http";
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import { getDashboardData } from "../lib/dashboard/queries";

const EMAIL_A = "verify12-a@example.com";
const EMAIL_B = "verify12-b@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

// Topic vectors so retrieval similarity is meaningful.
function vecFor(text: string): number[] {
  const t = text.toLowerCase();
  return [t.includes("rust") ? 1 : 0, t.includes("garden") ? 1 : 0, t.includes("finance") ? 1 : 0];
}
const server = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    if (req.url?.endsWith("/embeddings")) {
      const input: string[] = JSON.parse(raw || "{}").input ?? [];
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ data: input.map((t) => ({ embedding: vecFor(t) })) }));
    } else res.writeHead(404).end();
  });
});

async function main() {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("no address");
  process.env.AI_PROVIDER = "openai";
  process.env.AI_BASE_URL = `http://127.0.0.1:${addr.port}/v1`;
  process.env.AI_EMBED_MODEL = "mock-embed";

  const { retrieveContext } = await import("../lib/chat/retrieve");

  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));
  const a = await createUser({ email: EMAIL_A, name: "A", passwordHash: await hashPassword("pw-aaaaaa") });
  const b = await createUser({ email: EMAIL_B, name: "B", passwordHash: await hashPassword("pw-bbbbbb") });

  // Seed A with embedded, categorized, tagged articles for both RAG + dashboard.
  const [rust] = await db.insert(articles).values({
    userId: a.id, url: "https://x/rust", title: "Rust Ownership", siteName: "RustBlog",
    textContent: "rust memory ownership", summary: "Rust ownership model.",
    embedding: vecFor("rust"), category: "Tutorial", tags: ["rust", "memory"],
  }).returning({ id: articles.id });
  await db.insert(articles).values({
    userId: a.id, url: "https://x/garden", title: "Gardening Tips", siteName: "GardenMag",
    textContent: "garden soil plants", summary: "Garden basics.",
    embedding: vecFor("garden"), category: "Reference", tags: ["garden"],
  });
  await db.insert(articles).values({
    userId: a.id, url: "https://x/fin", title: "Investing 101", siteName: "RustBlog",
    textContent: "finance investing", embedding: vecFor("finance"),
    category: "Tutorial", tags: ["rust"],
  });

  console.log("1. RAG retrieval ranks the on-topic article first");
  const ctx = await retrieveContext(a.id, "how does rust handle memory?", 5);
  assert(ctx.length >= 1, "retrieved contexts");
  assert(ctx[0].id === rust.id, "rust article ranked first by embedding");
  assert(ctx[0].snippet.length > 0, "snippet present");

  console.log("2. Per-user scoping");
  assert((await retrieveContext(b.id, "rust", 5)).length === 0, "user B retrieves nothing from A");

  console.log("3. Keyword fallback (no embedder)");
  delete process.env.AI_EMBED_MODEL;
  const kw = await retrieveContext(a.id, "gardening", 5);
  assert(kw.some((c) => c.title === "Gardening Tips"), "keyword fallback finds by title/text");
  process.env.AI_EMBED_MODEL = "mock-embed";

  console.log("4. Dashboard aggregates");
  const d = await getDashboardData(a.id);
  assert(d.stats.total === 3, `stats.total = 3 (${d.stats.total})`);
  assert(d.categories.find((c) => c.label === "Tutorial")?.count === 2, "Tutorial category count = 2");
  assert(d.sources.find((s) => s.label === "RustBlog")?.count === 2, "RustBlog source count = 2");
  assert(d.tags.find((t) => t.label === "rust")?.count === 2, "tag 'rust' count = 2");
  assert(d.activity.length === 14, "activity has 14 days");
  assert(d.activity.reduce((s, x) => s + x.count, 0) === 3, "activity total = 3 (all saved today)");

  console.log("5. Dashboard scoping");
  const db2 = await getDashboardData(b.id);
  assert(db2.stats.total === 0, "user B dashboard empty");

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
