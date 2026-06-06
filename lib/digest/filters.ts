export type DigestScope = "unread" | "favorites" | "all";

export interface DigestFilters {
  days: number;
  scope: DigestScope;
  category: string | null;
  tag: string | null;
  source: string | null;
}

export const DEFAULT_DIGEST_FILTERS: DigestFilters = {
  days: 7,
  scope: "unread",
  category: null,
  tag: null,
  source: null,
};

type RawParams = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined): string | null {
  const s = Array.isArray(v) ? v[0] : v;
  const t = (s ?? "").trim();
  return t ? t : null;
}

/** Parse/clamp URL search params into typed digest filters. */
export function parseDigestFilters(params: RawParams): DigestFilters {
  const rawDays = Number.parseInt(one(params.days) ?? "", 10);
  const days = Number.isFinite(rawDays)
    ? Math.max(1, Math.min(365, rawDays))
    : DEFAULT_DIGEST_FILTERS.days;

  const scope = one(params.scope);
  return {
    days,
    scope: scope === "favorites" || scope === "all" ? scope : "unread",
    category: one(params.category),
    tag: one(params.tag),
    source: one(params.source),
  };
}
