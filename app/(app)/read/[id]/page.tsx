import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { getArticle } from "@/lib/articles/queries";
import { getRelated } from "@/lib/recommend/related";
import { listHighlights } from "@/lib/highlights/queries";
import { ReadingTracker } from "./reading-tracker";
import { ArticleInsights } from "./insights";
import { RelatedArticles } from "./related";
import { Highlighter } from "./highlighter";
import { HighlightsPanel } from "./highlights-panel";
import { ReaderShortcuts } from "./reader-shortcuts";
import { ArticleControls } from "@/app/(app)/components/article-controls";

// DB-backed, per-request. See docs/decisions.md ADR-0007.
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const session = await auth();
  if (!session?.user) return { title: "ArticleOS" };
  const { id } = await params;
  const article = await getArticle(id, session.user.id);
  return { title: article?.title ? `${article.title} — ArticleOS` : "ArticleOS" };
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default async function ReaderPage({ params }: Params) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const { id } = await params;
  // Scoped by user — a foreign id resolves to null -> 404.
  const article = await getArticle(id, session.user.id);

  if (!article) {
    notFound();
  }

  const source = article.siteName?.trim() || hostOf(article.url);
  const [related, highlights] = await Promise.all([
    getRelated(article.id, session.user.id),
    listHighlights(article.id, session.user.id),
  ]);

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <ReadingTracker id={article.id} initialScrollPct={article.maxScrollPct} />

      <nav className="mb-8 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Library
        </Link>
        <ArticleControls
          id={article.id}
          isFavorite={article.isFavorite}
          isArchived={article.isArchived}
          showReadControls
          redirectOnDelete
        />
      </nav>

      <article>
        <header className="mb-6">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            {article.title || "Untitled"}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {article.byline ? `${article.byline} · ` : ""}
            {source}
            {" · "}
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="underline underline-offset-2 hover:text-foreground"
            >
              original
            </a>
          </p>
        </header>

        <ArticleInsights
          articleId={article.id}
          initialSummary={article.summary}
          initialCategory={article.category}
          initialTags={article.tags}
        />

        <Highlighter articleId={article.id} html={article.contentHtml ?? ""} />

        <HighlightsPanel highlights={highlights} />
        <RelatedArticles related={related} />
      </article>

      <ReaderShortcuts
        id={article.id}
        isFavorite={article.isFavorite}
        isArchived={article.isArchived}
      />
    </main>
  );
}
