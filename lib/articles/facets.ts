/** A library facet: a tag/category/source name and how many articles have it. */
export interface Facet {
  name: string;
  count: number;
}

/** Stable ordering for browse lists: most common first, ties alphabetical.
 * Blank names are dropped. Pure so it can be unit-tested. */
export function sortFacets(facets: Facet[]): Facet[] {
  return facets
    .filter((f) => f.name.trim().length > 0)
    .slice()
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
