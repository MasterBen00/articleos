"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { actorForUser } from "@/lib/rate-limit/actors";
import { enforceRateLimit } from "@/lib/rate-limit/core";
import { RATE_LIMITS } from "@/lib/rate-limit/policies";
import { createHash } from "node:crypto";
import { saveArticleForUser, saveExtractedArticle, type SaveResult } from "./save";
import { parseCsvImport, parsePocketExport } from "./import-parsers";
import { extractDocument } from "./documents";
import { textToParagraphHtml } from "./document-format";
import {
  fetchYoutubeMeta,
  fetchYoutubeTranscript,
  TranscriptUnavailableError,
} from "./youtube";

export type AddArticleResult = SaveResult;

/**
 * Server Action: ingest an article from a submitted URL (form/`useActionState`).
 * Auth + revalidation here; the ingestion + background enrichment live in the
 * shared `saveArticleForUser` core (also used by quick-save / bulk import).
 */
export async function addArticle(
  _prev: AddArticleResult | null,
  formData: FormData,
): Promise<AddArticleResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "You must be signed in to save articles." };
  }

  try {
    await enforceRateLimit(
      await actorForUser(session.user.id),
      RATE_LIMITS.ingest,
    );
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  const result = await saveArticleForUser(
    session.user.id,
    String(formData.get("url") ?? ""),
  );
  if (result.ok) revalidatePath("/");
  return result;
}

export type BulkSaveResult =
  | { ok: true; saved: number; failed: number }
  | { ok: false; error: string };

const BULK_LIMIT = 20;

/** Save many URLs at once (one per line). Slice 11 quick-save / bulk import. */
export async function bulkSaveArticles(
  _prev: BulkSaveResult | null,
  formData: FormData,
): Promise<BulkSaveResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  try {
    await enforceRateLimit(
      await actorForUser(session.user.id),
      RATE_LIMITS.bulkIngest,
    );
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  const urls = String(formData.get("urls") ?? "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, BULK_LIMIT);

  if (urls.length === 0) return { ok: false, error: "Paste at least one URL." };

  let saved = 0;
  let failed = 0;
  for (const url of urls) {
    const r = await saveArticleForUser(session.user.id, url);
    if (r.ok) saved += 1;
    else failed += 1;
  }
  revalidatePath("/");
  return { ok: true, saved, failed };
}

export type ImportResult =
  | { ok: true; saved: number; failed: number; truncated: boolean }
  | { ok: false; error: string };

// Bound per-call work — each item is a network fetch + extraction.
const IMPORT_LIMIT = 30;

/**
 * Import from a Pocket HTML export or an Instapaper/Readwise/generic CSV export
 * (Slice 19). Accepts a pasted `content` field or an uploaded `file`; the format
 * is auto-detected. Each URL is ingested via the shared save core.
 */
export async function importArticlesAction(
  _prev: ImportResult | null,
  formData: FormData,
): Promise<ImportResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  try {
    await enforceRateLimit(
      await actorForUser(session.user.id),
      RATE_LIMITS.bulkIngest,
    );
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  const file = formData.get("file");
  const fromFile =
    file instanceof File && file.size > 0 ? await file.text() : "";
  const content = (fromFile || String(formData.get("content") ?? "")).trim();
  if (!content) return { ok: false, error: "Paste or upload an export first." };

  const looksHtml = /<a\b[^>]*href=/i.test(content) || /<!doctype html/i.test(content);
  const items = looksHtml ? parsePocketExport(content) : parseCsvImport(content);

  if (items.length === 0) {
    return {
      ok: false,
      error: "Couldn't find any saved links in that export.",
    };
  }

  const truncated = items.length > IMPORT_LIMIT;
  const batch = items.slice(0, IMPORT_LIMIT);

  let saved = 0;
  let failed = 0;
  for (const item of batch) {
    const r = await saveArticleForUser(session.user.id, item.url);
    if (r.ok) saved += 1;
    else failed += 1;
  }
  revalidatePath("/");
  return { ok: true, saved, failed, truncated };
}

// Bound upload size so a huge file can't exhaust memory (~15 MB).
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

/** Ingest an uploaded PDF or EPUB as an article (Slice 19). */
export async function uploadDocumentAction(
  _prev: SaveResult | null,
  formData: FormData,
): Promise<SaveResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  try {
    await enforceRateLimit(
      await actorForUser(session.user.id),
      RATE_LIMITS.ingest,
    );
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Choose a PDF or EPUB file." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "That file is too large (15 MB max)." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  let doc;
  try {
    doc = await extractDocument(file.name, file.type, bytes);
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Couldn't read that document.",
    };
  }

  // Synthetic, content-addressed URL so re-uploading the same file dedupes.
  const hash = createHash("sha1").update(doc.textContent).digest("hex").slice(0, 16);
  const result = await saveExtractedArticle(session.user.id, {
    url: `upload://${hash}`,
    title: doc.title,
    siteName: "Upload",
    contentHtml: doc.contentHtml,
    textContent: doc.textContent,
  });
  if (result.ok) revalidatePath("/");
  return result;
}

/** Ingest a YouTube video's transcript as an article (Slice 19). */
export async function saveYoutubeAction(
  _prev: SaveResult | null,
  formData: FormData,
): Promise<SaveResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  try {
    await enforceRateLimit(
      await actorForUser(session.user.id),
      RATE_LIMITS.ingest,
    );
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  const rawUrl = String(formData.get("url") ?? "");
  const pasted = String(formData.get("transcript") ?? "").trim();

  let url: string;
  let title: string;
  let text: string;

  if (pasted) {
    // User supplied the transcript (the reliable path when YouTube blocks
    // server-side fetches); we still auto-fetch the title.
    try {
      const meta = await fetchYoutubeMeta(rawUrl);
      url = meta.url;
      title = meta.title;
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Couldn't read that URL.",
      };
    }
    text = pasted;
  } else {
    try {
      const t = await fetchYoutubeTranscript(rawUrl);
      url = t.url;
      title = t.title;
      text = t.text;
    } catch (err) {
      // Transcript unavailable → tell the client to offer the paste fallback.
      return {
        ok: false,
        error:
          err instanceof TranscriptUnavailableError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Couldn't fetch that video.",
      };
    }
  }

  const result = await saveExtractedArticle(session.user.id, {
    url,
    title,
    siteName: "YouTube",
    excerpt: text.slice(0, 280),
    contentHtml: textToParagraphHtml(text),
    textContent: text,
  });
  if (result.ok) revalidatePath("/");
  return result;
}
