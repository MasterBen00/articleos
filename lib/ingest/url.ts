import { IngestError } from "./errors";

/**
 * Validate and normalize a user-supplied URL.
 *
 * - Trims whitespace.
 * - Requires an http(s) URL.
 * - Strips the hash fragment (it never changes the document we fetch) so the
 *   same page submitted with different fragments is treated as one article.
 *
 * Throws {@link IngestError} with a user-facing message on invalid input.
 */
export function normalizeUrl(input: string): string {
  const trimmed = (input ?? "").trim();
  if (!trimmed) {
    throw new IngestError("Please enter a URL.");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new IngestError("That doesn't look like a valid URL.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new IngestError("Only http and https URLs are supported.");
  }

  parsed.hash = "";
  return parsed.toString();
}
