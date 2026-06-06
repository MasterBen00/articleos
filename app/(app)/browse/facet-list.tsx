import Link from "next/link";
import type { Facet } from "@/lib/articles/facets";

/** Renders a list of facets as links into the filtered library view. */
export function FacetList({
  facets,
  hrefFor,
  empty,
}: {
  facets: Facet[];
  hrefFor: (name: string) => string;
  empty: string;
}) {
  if (facets.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        {empty}
      </p>
    );
  }

  return (
    <ul className="flex flex-wrap gap-2">
      {facets.map((facet) => (
        <li key={facet.name}>
          <Link
            href={hrefFor(facet.name)}
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm hover:border-ring"
          >
            <span>{facet.name}</span>
            <span className="text-xs text-muted-foreground">{facet.count}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
