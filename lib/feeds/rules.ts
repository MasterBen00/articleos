/** Pure feed save-rule helpers (Slice 17). */

/** Split a comma-separated keyword string into trimmed, lowercased keywords. */
export function parseKeywords(raw: string | null | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length > 0);
}

export interface FeedRules {
  include?: string | null;
  exclude?: string | null;
}

/**
 * Whether a feed item title passes the feed's save rules:
 * - if include keywords are set, the title must contain at least one
 * - if exclude keywords are set, the title must contain none
 * Excludes win over includes.
 */
export function matchesFeedRules(title: string, rules: FeedRules): boolean {
  const haystack = (title ?? "").toLowerCase();
  const includes = parseKeywords(rules.include);
  const excludes = parseKeywords(rules.exclude);

  if (excludes.some((kw) => haystack.includes(kw))) return false;
  if (includes.length > 0 && !includes.some((kw) => haystack.includes(kw))) {
    return false;
  }
  return true;
}
