/** Pure builders for selection lookup links (Slice 20). No I/O. */

/** Merriam-Webster dictionary URL for the first word of the selection. */
export function defineUrl(selection: string): string | null {
  const word = (selection ?? "").trim().split(/\s+/)[0]?.toLowerCase();
  if (!word) return null;
  return `https://www.merriam-webster.com/dictionary/${encodeURIComponent(word)}`;
}

/** Google Translate URL (auto → English) for the selected text. */
export function translateUrl(selection: string): string | null {
  const text = (selection ?? "").trim();
  if (!text) return null;
  return `https://translate.google.com/?sl=auto&tl=en&op=translate&text=${encodeURIComponent(
    text,
  )}`;
}
