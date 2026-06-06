import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  queryArticlesPage,
  listCategories,
  getLibraryStats,
} from "@/lib/articles/queries";
import { parseLibraryFilters, hasActiveFilters } from "@/lib/articles/filters";
import { filtersToSearchParams } from "@/lib/articles/serialize";
import { listSavedSearches } from "@/lib/articles/saved-searches";
import { listCollectionsWithCounts } from "@/lib/articles/collections";
import { getRecommendations } from "@/lib/recommend/recommend";
import { AddArticleForm } from "../components/add-article-form";
import { RecommendationsSection } from "./components/recommendations";
import { LibraryControls } from "./components/library-controls";
import { LibraryShortcuts } from "./components/library-shortcuts";
import { SavedSearches } from "./components/saved-searches";
import { LibrarySelection } from "./components/library-selection";
import { TrashList } from "./components/trash-list";
import { OverviewBand } from "./components/overview-band";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PAGE_SIZE = 20;

function parsePage(raw: string | string[] | undefined) {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function buildPageHref(
  searchParams: Record<string, string | string[] | undefined>,
  page: number,
) {
  const nextParams = new URLSearchParams();

  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "page") continue;
    if (Array.isArray(value)) {
      for (const item of value) nextParams.append(key, item);
      continue;
    }
    if (value) nextParams.set(key, value);
  }

  if (page > 1) nextParams.set("page", String(page));

  const query = nextParams.toString();
  return query ? `/?${query}` : "/";
}

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");

  const rawSearchParams = await searchParams;
  const userId = session.user.id;
  const filters = parseLibraryFilters(rawSearchParams);
  const filtering = hasActiveFilters(filters);
  const page = parsePage(rawSearchParams.page);

  const [articlesPage, recs, stats, categories, savedSearches, collections] =
    await Promise.all([
      queryArticlesPage(userId, filters, page, PAGE_SIZE),
      filtering
        ? Promise.resolve({ continueReading: [], recommended: [] })
        : getRecommendations(userId),
      getLibraryStats(userId),
      listCategories(userId),
      listSavedSearches(userId),
      listCollectionsWithCounts(userId),
    ]);

  const currentQuery = filtersToSearchParams(filters);
  const isTrash = filters.view === "trash";

  const heading =
    filters.view === "favorites"
      ? "Favorites"
      : filters.view === "archive"
        ? "Archive"
        : isTrash
          ? "Trash"
          : "Your library";

  const start = articlesPage.total === 0 ? 0 : (articlesPage.page - 1) * PAGE_SIZE + 1;
  const end = Math.min(articlesPage.total, start + articlesPage.items.length - 1);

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
        <LibraryShortcuts />

        <div className="mb-4">
          <LibraryControls categories={categories} />
        </div>

        <SavedSearches
          searches={savedSearches}
          currentQuery={currentQuery}
          canSave={filtering}
        />

        <div className="mb-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <h2 className="font-medium">
            {filtering ? "Results" : "Saved"} ({articlesPage.total})
          </h2>
          {articlesPage.total > 0 && (
            <span>
              Showing {start}-{end} of {articlesPage.total}
            </span>
          )}
        </div>

        {articlesPage.items.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            {isTrash
              ? "Trash is empty."
              : filtering
                ? "No articles match these filters."
                : "No articles yet. Paste a URL above, or subscribe to a feed."}
          </p>
        ) : (
          <>
            {isTrash ? (
              <TrashList items={articlesPage.items} />
            ) : (
              <LibrarySelection
                articles={articlesPage.items}
                collections={collections.map((c) => ({ id: c.id, name: c.name }))}
              />
            )}

            {articlesPage.totalPages > 1 && (
              <nav className="mt-6 flex items-center justify-between gap-3 text-sm">
                <Link
                  href={buildPageHref(rawSearchParams, Math.max(1, articlesPage.page - 1))}
                  aria-disabled={articlesPage.page <= 1}
                  className={`rounded-md border px-3 py-2 ${
                    articlesPage.page <= 1
                      ? "pointer-events-none opacity-50"
                      : "hover:border-ring"
                  }`}
                >
                  Previous
                </Link>
                <span className="text-muted-foreground">
                  Page {articlesPage.page} of {articlesPage.totalPages}
                </span>
                <Link
                  href={buildPageHref(
                    rawSearchParams,
                    Math.min(articlesPage.totalPages, articlesPage.page + 1),
                  )}
                  aria-disabled={articlesPage.page >= articlesPage.totalPages}
                  className={`rounded-md border px-3 py-2 ${
                    articlesPage.page >= articlesPage.totalPages
                      ? "pointer-events-none opacity-50"
                      : "hover:border-ring"
                  }`}
                >
                  Next
                </Link>
              </nav>
            )}
          </>
        )}
      </section>
    </main>
  );
}
