/**
 * End-to-end verification of Slice 2 (auth + per-user data) against the live DB.
 * Covers user creation, password verification, per-user article ownership,
 * cross-user isolation, per-user duplicate handling, and reading-memory scoping.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice2.ts
 *
 * Note: markOpened()/addArticle() resolve the user from auth() (a request
 * context), so this script exercises the underlying data layer + the exact
 * scoping SQL those actions use, rather than the action wrappers.
 */
import { and, eq, sql } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, users } from "../lib/db/schema";
import { hashPassword, verifyPassword } from "../lib/auth/password";
import { createUser, getUserByEmail } from "../lib/auth/users";
import { listArticles, getArticle } from "../lib/articles/queries";
import { extractArticle } from "../lib/ingest/extract";
import { sanitizeArticleHtml } from "../lib/ingest/sanitize";

const EMAIL_A = "verify-a@example.com";
const EMAIL_B = "verify-b@example.com";
const TEST_URL = "https://en.wikipedia.org/wiki/Web_scraping";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

function isUnique(err: unknown): boolean {
  let cur: unknown = err;
  for (let i = 0; i < 5 && cur; i++) {
    if ((cur as { code?: string }).code === "23505") return true;
    cur = (cur as { cause?: unknown }).cause;
  }
  return false;
}

async function main() {
  // Idempotent cleanup (cascade removes their articles).
  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));

  console.log("1. User creation + password verification");
  const hash = await hashPassword("super-secret-pw");
  const userA = await createUser({ email: EMAIL_A, name: "A", passwordHash: hash });
  const userB = await createUser({
    email: EMAIL_B,
    name: "B",
    passwordHash: await hashPassword("another-pw"),
  });
  assert(userA.id && userB.id, "two users created");
  const lookedUp = await getUserByEmail(EMAIL_A.toUpperCase());
  assert(lookedUp?.id === userA.id, "getUserByEmail is case-insensitive");
  assert(await verifyPassword("super-secret-pw", userA.passwordHash), "correct password verifies");
  assert(!(await verifyPassword("wrong", userA.passwordHash)), "wrong password rejected");

  console.log("2. Per-user article ingestion");
  const extracted = await extractArticle(TEST_URL);
  const clean = sanitizeArticleHtml(extracted.contentHtml);
  assert(!/<script/i.test(clean), "sanitized (no <script>)");
  const [artA] = await db
    .insert(articles)
    .values({
      userId: userA.id,
      url: TEST_URL,
      title: extracted.title,
      contentHtml: clean,
      textContent: extracted.textContent,
      wordCount: extracted.wordCount,
    })
    .returning({ id: articles.id });
  assert(artA?.id, "article saved for user A: " + artA.id);

  console.log("3. Cross-user isolation");
  const listA = await listArticles(userA.id);
  const listB = await listArticles(userB.id);
  assert(listA.some((a) => a.id === artA.id), "user A sees their article");
  assert(!listB.some((a) => a.id === artA.id), "user B does NOT see user A's article");
  assert((await getArticle(artA.id, userA.id)) !== null, "getArticle(A) returns for owner");
  assert((await getArticle(artA.id, userB.id)) === null, "getArticle(A) is null for user B");

  console.log("4. Duplicate URL is per-user");
  let aDup = false;
  try {
    await db.insert(articles).values({ userId: userA.id, url: TEST_URL });
  } catch (e) {
    aDup = isUnique(e);
  }
  assert(aDup, "same URL for the SAME user is rejected (23505)");
  const [artB] = await db
    .insert(articles)
    .values({ userId: userB.id, url: TEST_URL })
    .returning({ id: articles.id });
  assert(artB?.id, "same URL for a DIFFERENT user is allowed");

  console.log("5. Reading-memory scoping (markOpened SQL)");
  // Wrong user must not mutate.
  const wrong = await db
    .update(articles)
    .set({ isRead: true, openCount: sql`${articles.openCount} + 1` })
    .where(and(eq(articles.id, artA.id), eq(articles.userId, userB.id)))
    .returning({ id: articles.id });
  assert(wrong.length === 0, "update scoped to wrong user affects 0 rows");
  // Correct user mutates.
  await db
    .update(articles)
    .set({
      isRead: true,
      firstOpenedAt: sql`coalesce(${articles.firstOpenedAt}, now())`,
      lastOpenedAt: sql`now()`,
      openCount: sql`${articles.openCount} + 1`,
    })
    .where(and(eq(articles.id, artA.id), eq(articles.userId, userA.id)));
  const opened = await getArticle(artA.id, userA.id);
  assert(opened!.isRead && opened!.openCount === 1, "owner's open recorded (read, count=1)");

  console.log("6. Cleanup");
  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));
  const gone = await getUserByEmail(EMAIL_A);
  assert(gone === null, "test users removed (articles cascade-deleted)");

  console.log("\nALL CHECKS PASSED ✅");
  process.exit(0);
}

main().catch((err) => {
  console.error("\nVERIFICATION FAILED ❌");
  console.error(err);
  process.exit(1);
});
