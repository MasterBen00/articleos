/**
 * End-to-end verification of Slice 4 (reading-behavior memory) against the live DB.
 * Exercises the exact accumulation SQL recordReadingProgress() uses (it resolves
 * the user from auth(), so we replicate its clamped SQL here), plus per-user
 * scoping and status derivation.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice4.ts
 */
import { and, eq, sql } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import { getArticle } from "../lib/articles/queries";
import {
  clampSeconds,
  clampScrollPct,
  deriveReadingStatus,
} from "../lib/reading/progress";

const EMAIL_A = "verify4-a@example.com";
const EMAIL_B = "verify4-b@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

// Mirror of recordReadingProgress' write (minus the auth() lookup).
async function progress(
  articleId: string,
  userId: string,
  secondsDelta: number,
  scrollPct: number,
) {
  const seconds = clampSeconds(secondsDelta);
  const scroll = clampScrollPct(scrollPct);
  return db
    .update(articles)
    .set({
      totalReadSeconds: sql`${articles.totalReadSeconds} + ${seconds}`,
      maxScrollPct: sql`greatest(${articles.maxScrollPct}, ${scroll})`,
      lastOpenedAt: sql`now()`,
    })
    .where(and(eq(articles.id, articleId), eq(articles.userId, userId)))
    .returning({ id: articles.id });
}

async function main() {
  await db.delete(users).where(eq(users.email, EMAIL_A));
  await db.delete(users).where(eq(users.email, EMAIL_B));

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
      url: "https://example.com/reading-memory",
      title: "Reading Memory",
      textContent: "body",
      openCount: 1,
      isRead: true,
    })
    .returning({ id: articles.id });

  console.log("1. Seconds accumulate; scroll keeps the max");
  await progress(art.id, userA.id, 20, 30);
  await progress(art.id, userA.id, 15, 70);
  await progress(art.id, userA.id, 10, 50); // lower scroll must NOT lower the max
  let a = await getArticle(art.id, userA.id);
  assert(a!.totalReadSeconds === 45, `seconds summed to 45 (${a!.totalReadSeconds})`);
  assert(a!.maxScrollPct === 70, `max scroll kept at 70 (${a!.maxScrollPct})`);

  console.log("2. Over-large second deltas are clamped");
  await progress(art.id, userA.id, 99999, 90);
  a = await getArticle(art.id, userA.id);
  assert(a!.totalReadSeconds === 45 + 120, `delta clamped to 120 (${a!.totalReadSeconds})`);
  assert(a!.maxScrollPct === 90, "scroll advanced to 90");

  console.log("3. Status derivation reflects engagement");
  assert(
    deriveReadingStatus({ openCount: a!.openCount, maxScrollPct: a!.maxScrollPct }) === "read",
    "status is 'read' once scrolled past threshold",
  );
  assert(
    deriveReadingStatus({ openCount: 1, maxScrollPct: 30 }) === "reading",
    "status is 'reading' when barely scrolled",
  );

  console.log("4. Per-user scoping");
  const wrong = await progress(art.id, userB.id, 60, 100);
  assert(wrong.length === 0, "user B cannot record progress on user A's article");
  a = await getArticle(art.id, userA.id);
  assert(a!.totalReadSeconds === 165, "user A's totals unchanged by user B");

  console.log("5. Cleanup");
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
