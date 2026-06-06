const MAX_NAME = 80;

/** Normalize a collection name; null if it's empty after trimming. Pure. */
export function cleanCollectionName(raw: string): string | null {
  const clean = (raw ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
  return clean || null;
}
