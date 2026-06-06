import Link from "next/link";
import type { ArticleSummary } from "@/lib/articles/queries";
import {
  deriveReadingStatus,
  formatReadTime,
  type ReadingStatus,
} from "@/lib/reading/progress";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { ArticleControls } from "@/app/(app)/components/article-controls";

function hostOf(url: string): string {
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
  const timeRead = formatReadTime(article.totalReadSeconds);

  return (
    <Card className="transition-colors hover:border-ring">
      <Link href={`/read/${article.id}`} className="block">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">{source}</span>
            <span className={STATUS_CLASS[status]}>{STATUS_LABEL[status]}</span>
          </div>
          <CardTitle className="text-base leading-snug">
            {article.title || "Untitled"}
          </CardTitle>
          {article.excerpt && (
            <CardDescription className="line-clamp-2">
              {article.excerpt}
            </CardDescription>
          )}
          {(article.category || (article.tags && article.tags.length > 0)) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {article.category && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                  {article.category}
                </span>
              )}
              {article.tags?.slice(0, 2).map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                >
                  {t}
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
              <span aria-hidden>·</span>
              <span>{article.maxScrollPct}% scrolled</span>
              {timeRead !== "—" && (
                <>
                  <span aria-hidden>·</span>
                  <span>{timeRead} read</span>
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
