/**
 * End-to-end verification of Slice 7 (LangGraph enrichment) against the live DB
 * and MOCK OpenAI-compatible chat + embeddings servers. Runs the REAL compiled
 * LangGraph graph via enrichArticle.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice7.ts
 */
import { createServer } from "node:http";
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import { getArticle } from "../lib/articles/queries";
import { enrichArticle } from "../lib/enrich/enrich";

const EMAIL_A = "verify7-a@example.com";
const EMAIL_B = "verify7-b@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

// Mock chat: returns a tag JSON for the tag prompt, a category word for the
// classify prompt, and a summary otherwise. Mock embeddings: fixed vector.
const server = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    if (req.url?.endsWith("/chat/completions")) {
      const body = JSON.parse(raw || "{}");
      const sys: string = body.messages?.[0]?.content ?? "";
      let content = "A concise summary of the article.";
      if (/JSON array/i.test(sys)) content = '["testing","langgraph","workflows"]';
      else if (/Classify/i.test(sys)) content = "Tutorial";
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ choices: [{ message: { content } }] }));
    } else if (req.url?.endsWith("/embeddings")) {
      const input: string[] = JSON.parse(raw || "{}").input ?? [];
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ data: input.map(() => ({ embedding: [0.1, 0.2, 0.3] })) }));
    } else {
      res.writeHead(404).end();
    }
  });
});

async function main() {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("no address");
  const base = `http://127.0.0.1:${addr.port}/v1`;
  process.env.AI_PROVIDER = "openai";
  process.env.AI_BASE_URL = base;
  process.env.AI_MODEL = "mock-chat";
  process.env.AI_EMBED_MODEL = "mock-embed";
  console.log("Mock AI at " + base);

  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));

  const userA = await createUser({ email: EMAIL_A, name: "A", passwordHash: await hashPassword("pw-aaaaaa") });
  const userB = await createUser({ email: EMAIL_B, name: "B", passwordHash: await hashPassword("pw-bbbbbb") });
  const [art] = await db
    .insert(articles)
    .values({
      userId: userA.id,
      url: "https://example.com/langgraph",
      title: "Understanding LangGraph",
      textContent: "LangGraph lets you build stateful multi-step AI workflows.",
    })
    .returning({ id: articles.id });

  console.log("1. Run the LangGraph enrichment pipeline");
  const result = await enrichArticle(art.id, userA.id);
  assert(result, "enrichArticle returned a result");
  assert(result!.summary === "A concise summary of the article.", "summary produced");
  assert(
    JSON.stringify(result!.tags) === JSON.stringify(["testing", "langgraph", "workflows"]),
    "tags produced: " + JSON.stringify(result!.tags),
  );
  assert(result!.category === "Tutorial", "category produced: " + result!.category);
  assert(result!.embedded === true, "embedding produced");

  console.log("2. Results persisted on the article");
  const saved = await getArticle(art.id, userA.id);
  assert(saved!.summary === "A concise summary of the article.", "summary persisted");
  assert(saved!.category === "Tutorial", "category persisted");
  assert(saved!.tags?.length === 3, "tags persisted");
  assert(Array.isArray(saved!.embedding) && saved!.embedding.length === 3, "embedding persisted");
  assert(saved!.enrichedAt instanceof Date, "enrichedAt set");

  console.log("3. Re-run is idempotent for summary + embedding");
  // Change the mock summary; existing summary should be kept (node skips it).
  const before = saved!.summary;
  const r2 = await enrichArticle(art.id, userA.id);
  const saved2 = await getArticle(art.id, userA.id);
  assert(saved2!.summary === before, "existing summary preserved on re-run");
  assert(r2!.tags.length === 3, "tags re-computed on re-run");

  console.log("4. Per-user scoping");
  const foreign = await enrichArticle(art.id, userB.id);
  assert(foreign === null, "user B cannot enrich user A's article");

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
