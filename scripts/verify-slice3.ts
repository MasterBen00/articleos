/**
 * End-to-end verification of Slice 3 (AI provider abstraction + summary) against
 * the live DB and a MOCK OpenAI-compatible server (no local model required).
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice3.ts
 *
 * Proves: provider.complete hits an OpenAI-compatible endpoint and parses it;
 * summarizeArticle builds the request and returns text; the summary persists on
 * the user's article; and summary generation is scoped per-user (the exact SQL
 * generateSummaryAction uses).
 */
import { createServer } from "node:http";
import { and, eq, sql } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import { getArticle } from "../lib/articles/queries";
import { OpenAICompatibleProvider } from "../lib/ai/openai-compatible";
import { summarizeArticle } from "../lib/ai/summarize";

const EMAIL_A = "verify3-a@example.com";
const EMAIL_B = "verify3-b@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

// Minimal OpenAI-compatible mock: echoes a deterministic summary and records the
// last request body so we can assert the request shape.
let lastRequestBody: { model?: string; messages?: unknown[] } = {};
const server = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    if (req.url?.endsWith("/chat/completions") && req.method === "POST") {
      lastRequestBody = JSON.parse(raw || "{}");
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          choices: [
            { message: { content: "This is a concise mock summary." } },
          ],
        }),
      );
    } else {
      res.writeHead(404).end();
    }
  });
});

async function main() {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("no server address");
  const baseUrl = `http://127.0.0.1:${addr.port}/v1`;
  console.log("Mock OpenAI-compatible server at " + baseUrl);

  // Cleanup any prior run.
  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));

  console.log("1. Provider.complete against an OpenAI-compatible endpoint");
  const provider = new OpenAICompatibleProvider({
    name: "mock",
    baseUrl,
    model: "mock-model",
  });
  const out = await provider.complete([{ role: "user", content: "hi" }]);
  assert(out === "This is a concise mock summary.", "complete() parses content");
  assert(lastRequestBody.model === "mock-model", "request carried the model");
  assert(Array.isArray(lastRequestBody.messages), "request carried messages");

  console.log("2. summarizeArticle truncates + returns text");
  const summary = await summarizeArticle(provider, {
    title: "Big Article",
    textContent: "lorem ipsum ".repeat(5000), // very long -> truncated
  });
  assert(summary.length > 0, "got a summary: " + summary);
  const sentBody = (lastRequestBody.messages?.[1] as { content: string }).content;
  assert(sentBody.length < 20_000, "long text was truncated before sending");

  console.log("3. Persist summary on the user's article");
  const userA = await createUser({
    email: EMAIL_A,
    name: "A",
    passwordHash: await hashPassword("pw-aaaaaa"),
  });
  const userB = await createUser({
    email: EMAIL_B,
    name: "B",
    passwordHash: await hashPassword("pw-bbbbbb"),
  });
  const [art] = await db
    .insert(articles)
    .values({
      userId: userA.id,
      url: "https://example.com/ai-test",
      title: "AI Test",
      textContent: "Some readable body text for summarization.",
    })
    .returning({ id: articles.id });

  const generated = await summarizeArticle(provider, {
    title: "AI Test",
    textContent: "Some readable body text for summarization.",
  });
  await db
    .update(articles)
    .set({
      summary: generated,
      summaryModel: `${provider.name}:${provider.model}`,
      summarizedAt: sql`now()`,
    })
    .where(and(eq(articles.id, art.id), eq(articles.userId, userA.id)));

  const reloaded = await getArticle(art.id, userA.id);
  assert(reloaded?.summary === generated, "summary persisted on the article");
  assert(reloaded?.summaryModel === "mock:mock-model", "summary model recorded");
  assert(reloaded?.summarizedAt instanceof Date, "summarizedAt set");

  console.log("4. Summary generation is per-user scoped");
  const wrong = await db
    .update(articles)
    .set({ summary: "HACKED" })
    .where(and(eq(articles.id, art.id), eq(articles.userId, userB.id)))
    .returning({ id: articles.id });
  assert(wrong.length === 0, "user B cannot summarize user A's article (0 rows)");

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
