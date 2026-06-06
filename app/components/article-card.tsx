import Link from "next/link";
import type { ArticleSummary } from "@/lib/articles/queries";
import {
  deriveReadingStatus,
  formatReadTime,
  type ReadingStatus,
} from "@/lib/reading/progress";
import { ArticleControls } from "@/app/(app)/components/article-controls";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const STATUS_LABEL: Record<ReadingStatus, string> = {
  unread: "Unread",
  reading: "Reading",
  read: "Read",
};

const STATUS_CLASS: Record<ReadingStatus, string> = {
  unread: "text-xs font-medium text-primary",
  reading: "text-xs font-medium text-amber-600 dark:text-amber-500",
  read: "text-xs text-muted-foreground",
};

export function ArticleCard({ article }: { article: ArticleSummary }) {
  const source = article.siteName?.trim() || hostOf(article.url);
  const status = deriveReadingStatus({
    openCount: article.openCount,
    maxScrollPct: article.maxScrollPct,
  });
  const minRead =
    typeof article.wordCount === "number" && article.wordCount > 0
      ? Math.max(1, Math.round(article.wordCount / 200))
      : null;

  return (
    <Card className="transition-colors hover:border-ring has-[a:focus-visible]:border-ring has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/30">
      <Link href={`/read/${article.id}`} className="block" data-library-link="true">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">{source}</span>
            <span className={STATUS_CLASS[status]}>{STATUS_LABEL[status]}</span>
          </div>
          <CardTitle className="text-base leading-snug">
            {article.title || "Untitled"}
          </CardTitle>
          {article.snippet ? (
            <CardDescription className="line-clamp-2">
              …{article.snippet}…
            </CardDescription>
          ) : (
            article.excerpt && (
              <CardDescription className="line-clamp-2">
                {article.excerpt}
              </CardDescription>
            )
          )}
          {(article.category || (article.tags && article.tags.length > 0)) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {article.category && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                  {article.category}
                </span>
              )}
              {article.tags?.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </CardHeader>
      </Link>
      <CardContent className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {minRead !== null && <span>{minRead} min read</span>}
          {status !== "unread" && (
            <>
              <span aria-hidden>.</span>
              <span>{article.maxScrollPct}% scrolled</span>
              {article.totalReadSeconds > 0 && (
                <>
                  <span aria-hidden>.</span>
                  <span>{formatReadTime(article.totalReadSeconds)} read</span>
                </>
              )}
            </>
          )}
        </div>
        <ArticleControls
          id={article.id}
          isFavorite={article.isFavorite}
          isArchived={article.isArchived}
        />
      </CardContent>
    </Card>
  );
}
