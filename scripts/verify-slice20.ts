/**
 * End-to-end verification of Slice 20 (reading experience) against the DB.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice20.ts
 *
 * Covers reader preferences incl. font family + theme (store), and the new
 * article `note` column + manual `tags` array round-trip. Pure helpers
 * (chunkForSpeech, defineUrl/translateUrl, preference normalization) are
 * unit-tested.
 */
import { and, eq } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import {
  getReaderPreferences,
  saveReaderPreferences,
} from "../lib/reader/store";
import { getArticle } from "../lib/articles/queries";

const EMAIL = "verify20@example.com";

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

  console.log("1. Reader font family + theme persist");
  await saveReaderPreferences(u.id, {
    fontSize: "large",
    lineHeight: "relaxed",
    width: "wide",
    fontFamily: "serif",
    theme: "sepia",
  });
  const prefs = await getReaderPreferences(u.id);
  assert(prefs.fontFamily === "serif", "font family persisted");
  assert(prefs.theme === "sepia", "reading theme persisted");

  console.log("2. Article note column round-trips");
  const [art] = await db
    .insert(articles)
    .values({ userId: u.id, url: "https://x.com/p", title: "Notable" })
    .returning({ id: articles.id });
  await db
    .update(articles)
    .set({ note: "my thoughts here" })
    .where(and(eq(articles.id, art.id), eq(articles.userId, u.id)));
  const withNote = await getArticle(art.id, u.id);
  assert(withNote?.note === "my thoughts here", "note saved and read back");

  console.log("3. Manual tags array round-trips");
  await db
    .update(articles)
    .set({ tags: ["ai", "rust"] })
    .where(and(eq(articles.id, art.id), eq(articles.userId, u.id)));
  const tagged = await getArticle(art.id, u.id);
  assert(
    Array.isArray(tagged?.tags) && tagged!.tags!.includes("rust"),
    "manual tags stored as a jsonb array",
  );

  console.log("4. Cleanup");
  await db.delete(users).where(eq(users.id, u.id));

  console.log("\nALL CHECKS PASSED ✅");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("\n❌", err);
    process.exit(1);
  });
