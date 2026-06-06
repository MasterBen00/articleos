/** Pure formatting helpers for document ingestion (Slice 19). No heavy imports. */

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Turn plain extracted text into simple paragraph HTML. Blank lines separate
 * paragraphs; single newlines collapse to spaces. Content is HTML-escaped. */
export function textToParagraphHtml(text: string): string {
  return (text ?? "")
    .split(/\n\s*\n/)
    .map((block) => block.replace(/\s*\n\s*/g, " ").trim())
    .filter((block) => block.length > 0)
    .map((block) => `<p>${escapeHtml(block)}</p>`)
    .join("\n");
}

/** Derive a clean title from a filename (strip extension), with a fallback. */
export function cleanTitle(filename: string): string {
  const base = (filename ?? "").trim().replace(/\.[a-z0-9]+$/i, "").trim();
  return base || "Untitled document";
}
