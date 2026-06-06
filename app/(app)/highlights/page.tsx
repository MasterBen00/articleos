import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  listAllHighlights,
  type HighlightWithArticle,
} from "@/lib/highlights/queries";
import { highlightSwatchClass } from "@/lib/highlights/colors";

export const dynamic = "force-dynamic";

function groupByArticle(highlights: HighlightWithArticle[]) {
  const groups = new Map<
    string,
    { title: string; items: HighlightWithArticle[] }
  >();
  for (const h of highlights) {
    const group = groups.get(h.articleId) ?? { title: h.articleTitle, items: [] };
    group.items.push(h);
    groups.set(h.articleId, group);
  }
  return Array.from(groups.entries()).map(([articleId, group]) => ({
    articleId,
    ...group,
  }));
}

export default async function HighlightsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const highlights = await listAllHighlights(session.user.id);
  const groups = groupByArticle(highlights);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Highlights</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {highlights.length} highlight{highlights.length === 1 ? "" : "s"}{" "}
            across {groups.length} article{groups.length === 1 ? "" : "s"}.
          </p>
        </div>
        {highlights.length > 0 && (
          <div className="flex shrink-0 gap-2 text-sm">
            <a
              href="/api/highlights/export?format=md"
              className="rounded-md border px-3 py-1.5 hover:border-ring"
            >
              Export .md
            </a>
            <a
              href="/api/highlights/export?format=csv"
              className="rounded-md border px-3 py-1.5 hover:border-ring"
            >
              Export .csv
            </a>
          </div>
        )}
      </header>

      {highlights.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No highlights yet. Select text while reading an article to highlight it.
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          {groups.map((group) => (
            <section key={group.articleId}>
              <h2 className="mb-3 text-sm font-medium">
                <Link
                  href={`/read/${group.articleId}`}
                  className="hover:underline"
                >
                  {group.title}
                </Link>{" "}
                <span className="text-muted-foreground">
                  ({group.items.length})
                </span>
              </h2>
              <ul className="flex flex-col gap-3">
                {group.items.map((h) => (
                  <li key={h.id} className="rounded-md border p-3">
                    <blockquote className="flex gap-2 border-l-2 border-border pl-3 text-sm italic text-muted-foreground">
                      <span
                        className={`mt-1 h-3 w-3 shrink-0 rounded-full ${highlightSwatchClass(h.color)}`}
                        aria-hidden
                      />
                      <span>{h.quote}</span>
                    </blockquote>
                    {h.note && <p className="mt-2 text-sm">{h.note}</p>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <p className="mt-10 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Back to library
        </Link>
      </p>
    </main>
  );
}
