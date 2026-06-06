/**
 * End-to-end verification of Slice 19 (capture) against the DB.
 *
 * Run with: pnpm exec tsx --env-file=.env.local scripts/verify-slice19.ts
 *
 * Covers EPUB extraction (built in-memory), content ingestion via
 * saveExtractedArticle, dedupe on the synthetic URL, and library visibility.
 * Pure parsers (import / email / youtube / pdf-text formatting) are unit-tested.
 */
import { eq } from "drizzle-orm";
import { zipSync, strToU8 } from "fflate";
import { db } from "../lib/db";
import { users } from "../lib/db/schema";
import { hashPassword } from "../lib/auth/password";
import { createUser } from "../lib/auth/users";
import { extractEpub } from "../lib/ingest/documents";
import { saveExtractedArticle } from "../lib/ingest/save";
import { queryArticlesPage } from "../lib/articles/queries";
import type { LibraryFilters } from "../lib/articles/filters";

const EMAIL = "verify19@example.com";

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

function buildEpub(): Uint8Array {
  const container = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`;
  const opf = `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>My EPUB Book</dc:title></metadata>
  <manifest><item id="c1" href="chapter1.xhtml" media-type="application/xhtml+xml"/></manifest>
  <spine><itemref idref="c1"/></spine>
</package>`;
  const chapter = `<html><body><h1>Chapter One</h1><p>Hello from the epub world.</p></body></html>`;
  return zipSync({
    mimetype: strToU8("application/epub+zip"),
    "META-INF/container.xml": strToU8(container),
    "OEBPS/content.opf": strToU8(opf),
    "OEBPS/chapter1.xhtml": strToU8(chapter),
  });
}

async function main() {
  await db.delete(users).where(eq(users.email, EMAIL));
  const u = await createUser({
    email: EMAIL,
    name: "U",
    passwordHash: await hashPassword("pw-uuuuuu"),
  });

  console.log("1. EPUB extraction");
  const doc = await extractEpub(buildEpub(), "my-book.epub");
  assert(doc.title === "My EPUB Book", "title read from dc:title");
  assert(doc.textContent.includes("Hello from the epub world."), "chapter text extracted");
  assert(doc.contentHtml.includes("Chapter One"), "chapter HTML preserved");

  console.log("2. Content ingestion + dedupe");
  const first = await saveExtractedArticle(u.id, {
    url: "upload://epub-test-hash",
    title: doc.title,
    siteName: "Upload",
    contentHtml: doc.contentHtml,
    textContent: doc.textContent,
  });
  assert(first.ok, "saveExtractedArticle stores the document");

  const dup = await saveExtractedArticle(u.id, {
    url: "upload://epub-test-hash",
    title: doc.title,
    contentHtml: doc.contentHtml,
    textContent: doc.textContent,
  });
  assert(!dup.ok, "re-saving the same synthetic URL is rejected (dedupe)");

  console.log("3. Library visibility + word count");
  const page = await queryArticlesPage(u.id, f());
  assert(page.total === 1, "uploaded document appears in the library");
  assert(
    (page.items[0].wordCount ?? 0) > 0,
    "word count derived from extracted text",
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
