/**
 * End-to-end verification of Slice 18 (knowledge tools) against the DB.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice18.ts
 *
 * Covers full-text ranking + ts_headline snippets in queryArticlesPage, saved
 * searches, and the library export query shaping.
 */
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { articles, savedSearches, users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import {
  queryArticlesPage,
  listArticlesForExport,
} from "../lib/articles/queries";
import { listSavedSearches } from "../lib/articles/saved-searches";
import { articlesToCsv, articlesToMarkdown } from "../lib/articles/export";
import type { LibraryFilters } from "../lib/articles/filters";

const EMAIL = "verify18@example.com";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("  ✓ " + msg);
}

const f = (p: Partial<LibraryFilters> = {}): LibraryFilters => ({
  q: null,
  status: null,
  category: null,
  tag: null,
  source: null,
  feed: null,
  view: "all",
  sort: "newest",
  ...p,
});

async function main() {
  await db.delete(users).where(eq(users.email, EMAIL));
  const u = await createUser({
    email: EMAIL,
    name: "U",
    passwordHash: await hashPassword("pw-uuuuuu"),
  });

  console.log("1. Full-text search ranking + snippets");
  await db.insert(articles).values([
    {
      userId: u.id,
      url: "https://x/1",
      title: "Neural networks deep dive",
      excerpt: "About neural networks",
      textContent:
        "Neural networks learn representations. This neural network post is all about neural networks and backprop.",
      category: "AI",
      tags: ["ai"],
    },
    {
      userId: u.id,
      url: "https://x/2",
      title: "Gardening tips",
      excerpt: "Plants",
      textContent: "A passing mention of a neural network metaphor once.",
    },
  ]);

  const results = await queryArticlesPage(u.id, f({ q: "neural" }));
  assert(results.total === 2, "both articles match 'neural'");
  assert(
    results.items[0].title === "Neural networks deep dive",
    "higher ts_rank result ordered first",
  );
  assert(
    typeof results.items[0].snippet === "string" &&
      results.items[0].snippet!.toLowerCase().includes("neural"),
    "ts_headline snippet returned and contains the term",
  );
  assert(
    !results.items[0].snippet!.includes("<b>"),
    "snippet markers stripped (no <b> tags)",
  );

  console.log("2. Saved searches");
  await db.insert(savedSearches).values({
    userId: u.id,
    name: "AI unread",
    query: "q=neural&status=unread",
  });
  const searches = await listSavedSearches(u.id);
  assert(searches.length === 1 && searches[0].name === "AI unread", "saved search stored + listed");

  console.log("3. Library export shaping");
  const rows = await listArticlesForExport(u.id);
  assert(rows.length === 2, "export returns all articles");
  assert(
    rows.every((r) => ["unread", "reading", "read"].includes(r.status)),
    "export rows carry a derived status",
  );
  const csv = articlesToCsv(rows);
  const md = articlesToMarkdown(rows);
  assert(csv.split("\n")[0].includes("Title"), "CSV has a header row");
  assert(md.includes("# Library"), "Markdown has a library heading");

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
