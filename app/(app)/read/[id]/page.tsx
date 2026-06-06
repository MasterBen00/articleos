import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { getArticle } from "@/lib/articles/queries";
import {
  listCollectionsWithCounts,
  collectionIdsForArticle,
} from "@/lib/articles/collections";
import { listHighlights } from "@/lib/highlights/queries";
import { getReaderPreferences } from "@/lib/reader/store";
import { readerStyleVars, readerThemeClass } from "@/lib/reader/preferences";
import { getRelated } from "@/lib/recommend/related";
import { getShareForArticle } from "@/lib/sharing/links";
import { ArticleControls } from "@/app/(app)/components/article-controls";
import { Highlighter } from "./highlighter";
import { HighlightsPanel } from "./highlights-panel";
import { ArticleInsights } from "./insights";
import { ListenButton } from "./listen-button";
import { FocusToggle } from "./focus-toggle";
import { ArticleNotes } from "./article-notes";
import { TagEditor } from "./tag-editor";
import { AddToCollection } from "./add-to-collection";
import { ShareArticle } from "./share-article";
import { ReaderShortcuts } from "./reader-shortcuts";
import { ReadingTracker } from "./reading-tracker";
import { RelatedArticles } from "./related";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const session = await auth();
  if (!session?.user) return { title: "ArticleOS" };

  const { id } = await params;
  const article = await getArticle(id, session.user.id);
  return { title: article?.title ? `${article.title} - ArticleOS` : "ArticleOS" };
}

function hostOf(url: string) {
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
  const article = await getArticle(id, session.user.id);
  if (!article) notFound();

  const source = article.siteName?.trim() || hostOf(article.url);
  const [related, highlights, readerPrefs, collections, membership, share] =
    await Promise.all([
      getRelated(article.id, session.user.id),
      listHighlights(article.id, session.user.id),
      getReaderPreferences(session.user.id),
      listCollectionsWithCounts(session.user.id),
      collectionIdsForArticle(article.id, session.user.id),
      getShareForArticle(article.id, session.user.id),
    ]);

  const vars = readerStyleVars(readerPrefs);

  return (
    <main
      className={`mx-auto w-full px-4 py-10 ${readerThemeClass(readerPrefs)}`}
      style={
        {
          maxWidth: vars.maxWidth,
          "--reader-font-size": vars["--reader-font-size"],
          "--reader-line-height": vars["--reader-line-height"],
          "--reader-font-family": vars["--reader-font-family"],
        } as React.CSSProperties
      }
    >
      <ReadingTracker id={article.id} initialScrollPct={article.maxScrollPct} />

      <nav className="mb-6 flex items-center justify-between gap-3" data-reader-chrome>
        <Link
          href="/"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          Library
        </Link>
        <ArticleControls
          id={article.id}
          isFavorite={article.isFavorite}
          isArchived={article.isArchived}
          showReadControls
          redirectOnDelete
        />
      </nav>

      <div className="mb-8 flex flex-wrap items-center gap-3">
        <ListenButton text={article.textContent ?? ""} />
        <FocusToggle />
      </div>

      <article>
        <header className="mb-6">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            {article.title || "Untitled"}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {article.byline ? `${article.byline} - ` : ""}
            {source}
            {" - "}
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

        <div data-reader-chrome>
          <ArticleInsights
            articleId={article.id}
            initialSummary={article.summary}
            initialCategory={article.category}
            initialTags={article.tags}
          />
        </div>

        <Highlighter
          articleId={article.id}
          html={article.contentHtml ?? ""}
          highlights={highlights}
        />

        <div data-reader-chrome>
          <section className="mt-12 border-t pt-6">
            <h2 className="mb-3 text-sm font-medium text-muted-foreground">
              Collections
            </h2>
            <AddToCollection
              articleId={article.id}
              collections={collections.map((c) => ({ id: c.id, name: c.name }))}
              initialMembership={membership}
            />
          </section>
          <section className="mt-6">
            <ShareArticle
              articleId={article.id}
              initialPath={share ? `/share/${share.token}` : null}
            />
          </section>
          <TagEditor articleId={article.id} initialTags={article.tags} />
          <ArticleNotes articleId={article.id} initialNote={article.note} />
          <HighlightsPanel highlights={highlights} />
          <RelatedArticles related={related} />
        </div>
      </article>

      <ReaderShortcuts
        id={article.id}
        isFavorite={article.isFavorite}
        isArchived={article.isArchived}
      />
    </main>
  );
}
