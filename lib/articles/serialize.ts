import type { LibraryFilters } from "./filters";

/** Serialize active library filters into a URL query string (defaults omitted).
 * Inverse of `parseLibraryFilters`. Pure. */
export function filtersToSearchParams(f: LibraryFilters): string {
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.status) params.set("status", f.status);
  if (f.category) params.set("category", f.category);
  if (f.tag) params.set("tag", f.tag);
  if (f.source) params.set("source", f.source);
  if (f.feed) params.set("feed", f.feed);
  if (f.view !== "all") params.set("view", f.view);
  if (f.sort !== "newest") params.set("sort", f.sort);
  return params.toString();
}
