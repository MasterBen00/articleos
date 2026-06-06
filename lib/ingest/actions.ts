"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { saveArticleForUser, type SaveResult } from "./save";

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
