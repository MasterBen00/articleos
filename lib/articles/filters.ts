export type LibraryStatus = "unread" | "reading" | "read";
export type LibraryView = "all" | "favorites" | "archive" | "trash";
export type LibrarySort = "newest" | "oldest" | "recent" | "most-read";

export interface LibraryFilters {
  q: string | null;
  status: LibraryStatus | null;
  category: string | null;
  tag: string | null;
  source: string | null;
  feed: string | null;
  view: LibraryView;
  sort: LibrarySort;
}

type RawParams = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined): string | null {
  const s = Array.isArray(v) ? v[0] : v;
  const t = (s ?? "").trim();
  return t ? t : null;
}

/** Parse/validate URL search params into a typed, clamped filter object. */
export function parseLibraryFilters(params: RawParams): LibraryFilters {
  const status = one(params.status);
  const view = one(params.view);
  const sort = one(params.sort);
  return {
    q: one(params.q),
    status:
      status === "unread" || status === "reading" || status === "read"
        ? status
        : null,
    category: one(params.category),
    tag: one(params.tag),
    source: one(params.source),
    feed: one(params.feed),
    view:
      view === "favorites" || view === "archive" || view === "trash"
        ? view
        : "all",
    sort:
      sort === "oldest" || sort === "recent" || sort === "most-read"
        ? sort
        : "newest",
  };
}

/** True when any narrowing filter (not just the default view/sort) is active. */
export function hasActiveFilters(f: LibraryFilters): boolean {
  return (
    Boolean(f.q || f.status || f.category || f.tag || f.source || f.feed) ||
    f.view !== "all"
  );
}
