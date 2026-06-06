/**
 * End-to-end verification of Slice 16 (research workspace) against the DB.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice16.ts
 *
 * Covers conversation CRUD + history reconstruction and the library-wide
 * highlight query (with colors + article join).
 */
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, highlights, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import {
  appendMessage,
  createConversation,
  deleteConversation,
  getConversationHistory,
  getConversationWithMessages,
  listConversations,
  renameConversation,
} from "../lib/chat/conversations";
import { listAllHighlights } from "../lib/highlights/queries";

const EMAIL = "verify16@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

async function main() {
  await db.delete(users).where(eq(users.email, EMAIL));
  const u = await createUser({
    email: EMAIL,
    name: "U",
    passwordHash: await hashPassword("pw-uuuuuu"),
  });

  console.log("1. Conversations");
  const convo = await createConversation(u.id, "What did I read about Rust?");
  assert(convo.title.includes("Rust"), "title derived from first question");

  await appendMessage(convo.id, u.id, "user", "What did I read about Rust?");
  await appendMessage(convo.id, u.id, "assistant", "You saved two Rust posts.", [
    { id: "a1", title: "Rust Async", source: "blog.rs" },
  ]);
  await appendMessage(convo.id, u.id, "user", "What about the second one?");
  await appendMessage(convo.id, u.id, "assistant", "It covers ownership.");

  const loaded = await getConversationWithMessages(convo.id, u.id);
  assert(loaded?.messages.length === 4, "all four messages persisted");
  assert(
    loaded!.messages[1].sources?.[0].title === "Rust Async",
    "assistant sources persisted",
  );

  const history = await getConversationHistory(convo.id, u.id);
  assert(history.length === 2, "history pairs user→assistant into 2 turns");
  assert(
    history[1].question === "What about the second one?",
    "second turn reconstructed in order",
  );

  await renameConversation(convo.id, u.id, "Rust reading");
  const list = await listConversations(u.id);
  assert(list[0].title === "Rust reading", "rename persists");

  // Scoping: another user cannot read or mutate this conversation.
  const other = await createUser({
    email: "verify16-b@example.com",
    name: "B",
    passwordHash: await hashPassword("pw-bbbbbb"),
  });
  const stolen = await getConversationWithMessages(convo.id, other.id);
  assert(stolen === null, "other user cannot read the conversation");
  await db.delete(users).where(eq(users.id, other.id));

  await deleteConversation(convo.id, u.id);
  assert(
    (await listConversations(u.id)).length === 0,
    "delete removes the conversation (cascade)",
  );

  console.log("2. Highlight workspace");
  const [art] = await db
    .insert(articles)
    .values({ userId: u.id, url: "https://x.com/p", title: "Colorful" })
    .returning({ id: articles.id });
  await db.insert(highlights).values([
    { userId: u.id, articleId: art.id, quote: "first", color: "green" },
    { userId: u.id, articleId: art.id, quote: "second", color: "blue" },
  ]);
  const all = await listAllHighlights(u.id);
  assert(all.length === 2, "listAllHighlights returns both");
  assert(all[0].articleTitle === "Colorful", "article title joined in");
  assert(
    all.some((h) => h.color === "green") && all.some((h) => h.color === "blue"),
    "colors preserved",
  );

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
