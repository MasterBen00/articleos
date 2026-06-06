/**
 * End-to-end verification of Slice 10 (highlights) against the live DB.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice10.ts
 *
 * The highlight actions resolve the user from auth(); this script exercises the
 * underlying queries + the exact owner-scoped SQL those actions use.
 */
import { and, eq } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, highlights, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import { listHighlights } from "../lib/highlights/queries";

const EMAIL_A = "verify10-a@example.com";
const EMAIL_B = "verify10-b@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

async function main() {
  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));
  const a = await createUser({ email: EMAIL_A, name: "A", passwordHash: await hashPassword("pw-aaaaaa") });
  const b = await createUser({ email: EMAIL_B, name: "B", passwordHash: await hashPassword("pw-bbbbbb") });
  const [art] = await db.insert(articles).values({ userId: a.id, url: "https://x/h", title: "H", textContent: "t" }).returning({ id: articles.id });

  console.log("1. Add + list highlights");
  await db.insert(highlights).values({ userId: a.id, articleId: art.id, quote: "first passage" });
  const [h2] = await db.insert(highlights).values({ userId: a.id, articleId: art.id, quote: "second passage" }).returning({ id: highlights.id });
  const list = await listHighlights(art.id, a.id);
  assert(list.length === 2, `2 highlights (${list.length})`);
  assert(list[0].quote === "first passage", "ordered oldest-first");

  console.log("2. Update note (owner-scoped)");
  await db.update(highlights).set({ note: "my note" })
    .where(and(eq(highlights.id, h2.id), eq(highlights.userId, a.id)));
  const after = await listHighlights(art.id, a.id);
  assert(after.find((h) => h.id === h2.id)?.note === "my note", "note saved");

  console.log("3. Scoping");
  assert((await listHighlights(art.id, b.id)).length === 0, "user B sees no highlights on A's article");
  const wrong = await db.update(highlights).set({ note: "HACK" })
    .where(and(eq(highlights.id, h2.id), eq(highlights.userId, b.id)))
    .returning({ id: highlights.id });
  assert(wrong.length === 0, "user B cannot edit A's highlight");

  console.log("4. Delete one");
  await db.delete(highlights).where(and(eq(highlights.id, h2.id), eq(highlights.userId, a.id)));
  assert((await listHighlights(art.id, a.id)).length === 1, "one highlight left after delete");

  console.log("5. Cascade with article deletion");
  await db.delete(articles).where(eq(articles.id, art.id));
  const remaining = await db.select().from(highlights).where(eq(highlights.userId, a.id));
  assert(remaining.length === 0, "highlights cascade-deleted with the article");

  console.log("6. Cleanup");
  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));

  console.log("\nALL CHECKS PASSED ✅");
  process.exit(0);
}

main().catch((err) => {
  console.error("\nVERIFICATION FAILED ❌");
  console.error(err);
  process.exit(1);
});
