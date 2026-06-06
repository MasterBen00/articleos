import Link from "next/link";
import type { RelatedArticle } from "@/lib/recommend/related";

export function RelatedArticles({ related }: { related: RelatedArticle[] }) {
  if (related.length === 0) return null;
  return (
    <section className="mt-12 border-t pt-6">
      <h2 className="mb-3 text-sm font-medium text-muted-foreground">
        Related articles
      </h2>
      <ul className="flex flex-col gap-2">
        {related.map((r) => (
          <li key={r.id}>
            <Link
              href={`/read/${r.id}`}
              className="flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 hover:bg-muted"
            >
              <span className="truncate text-sm">{r.title}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {r.source}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
