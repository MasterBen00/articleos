"use client";

import { useActionState } from "react";
import { enrichArticleAction } from "@/lib/enrich/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";

export function ArticleInsights({
  articleId,
  initialSummary,
  initialCategory,
  initialTags,
}: {
  articleId: string;
  initialSummary: string | null;
  initialCategory: string | null;
  initialTags: string[] | null;
}) {
  const [state, run, pending] = useActionState(enrichArticleAction, null);

  const summary = state?.ok ? state.result.summary : initialSummary;
  const category = state?.ok ? state.result.category : initialCategory;
  const tags = state?.ok ? state.result.tags : initialTags;
  const error = state?.ok === false ? state.error : null;
  const hasInsights = Boolean(summary || category || (tags && tags.length));

  return (
    <Card className="mb-8 bg-muted/40">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            AI insights
          </CardTitle>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => run(articleId)}
          >
            {pending
              ? "Analyzing…"
              : hasInsights
                ? "Re-analyze"
                : "Analyze with AI"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {!hasInsights && !error && (
          <p className="text-muted-foreground">
            Run the AI workflow to summarize, tag, classify, and index this
            article.
          </p>
        )}
        {(category || (tags && tags.length > 0)) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {category && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                {category}
              </span>
            )}
            {tags?.map((t) => (
              <span
                key={t}
                className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              >
                {t}
              </span>
            ))}
          </div>
        )}
        {summary && <p className="leading-relaxed">{summary}</p>}
        {error && (
          <p className="text-destructive" role="alert">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
