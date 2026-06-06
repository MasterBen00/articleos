import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  queryArticles,
  listCategories,
  getLibraryStats,
} from "@/lib/articles/queries";
import { parseLibraryFilters, hasActiveFilters } from "@/lib/articles/filters";
import { getRecommendations } from "@/lib/recommend/recommend";
import { AddArticleForm } from "../components/add-article-form";
import { ArticleCard } from "../components/article-card";
import { RecommendationsSection } from "./components/recommendations";
import { LibraryControls } from "./components/library-controls";
import { OverviewBand } from "./components/overview-band";

// DB-backed, per-request. See docs/decisions.md ADR-0007.
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const userId = session.user.id;

  const filters = parseLibraryFilters(await searchParams);
  const filtering = hasActiveFilters(filters);

  const [articles, recs, stats, categories] = await Promise.all([
    queryArticles(userId, filters),
    filtering
      ? Promise.resolve({ continueReading: [], recommended: [] })
      : getRecommendations(userId),
    getLibraryStats(userId),
    listCategories(userId),
  ]);

  const heading =
    filters.view === "favorites"
      ? "Favorites"
      : filters.view === "archive"
        ? "Archive"
        : "Your library";

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Save articles, read them clean, and remember what you&apos;ve read.
        </p>
      </header>

      <section className="mb-8">
        <AddArticleForm />
      </section>

      {!filtering && <OverviewBand stats={stats} />}
      {!filtering && <RecommendationsSection recs={recs} />}

      <section>
        <div className="mb-4">
          <LibraryControls categories={categories} />
        </div>

        <h2 className="mb-4 text-sm font-medium text-muted-foreground">
          {filtering ? "Results" : "Saved"} ({articles.length})
        </h2>

        {articles.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            {filtering
              ? "No articles match these filters."
              : "No articles yet. Paste a URL above, or subscribe to a feed."}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {articles.map((article) => (
              <li key={article.id}>
                <ArticleCard article={article} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
