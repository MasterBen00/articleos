"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { enrichArticleAction } from "@/lib/enrich/actions";
import { readSSE } from "@/lib/streaming/client";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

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
  const [streamedSummary, setStreamedSummary] = useState<string | null>(null);
  const [summaryPending, setSummaryPending] = useState(false);
  const [summaryStyle, setSummaryStyle] = useState<
    "brief" | "detailed" | "eli5"
  >("brief");
  const [streamError, setStreamError] = useState<string | null>(null);
  const router = useRouter();

  const summary =
    streamedSummary ?? (state?.ok ? state.result.summary : initialSummary);
  const category = state?.ok ? state.result.category : initialCategory;
  const tags = state?.ok ? state.result.tags : initialTags;
  const error = state?.ok === false ? state.error : null;
  const hasInsights = Boolean(summary || category || (tags && tags.length));

  function getPayload(value: unknown) {
    return value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : null;
  }

  async function streamSummary() {
    if (summaryPending) return;

    setSummaryPending(true);
    setStreamError(null);
    setStreamedSummary("");

    try {
      const response = await fetch("/api/summary/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId, style: summaryStyle }),
      });

      await readSSE(response, ({ event, data }) => {
        const payload = getPayload(data);

        if (event === "token") {
          const token = typeof payload?.token === "string" ? payload.token : "";
          if (!token) return;
          setStreamedSummary((current) => `${current ?? ""}${token}`);
          return;
        }

        if (event === "done") {
          router.refresh();
          return;
        }

        if (event === "error") {
          setStreamError(
            typeof payload?.message === "string"
              ? payload.message
              : "Couldn't stream a summary right now.",
          );
        }
      });
    } catch (streamFailure) {
      setStreamError(
        streamFailure instanceof Error
          ? streamFailure.message
          : "Couldn't stream a summary right now.",
      );
    } finally {
      setSummaryPending(false);
    }
  }

  return (
    <Card className="mb-8 bg-muted/40">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            AI insights
          </CardTitle>
          <div className="flex items-center gap-2">
            <select
              aria-label="Summary style"
              value={summaryStyle}
              onChange={(event) =>
                setSummaryStyle(
                  event.target.value as "brief" | "detailed" | "eli5",
                )
              }
              className="rounded-md border bg-background px-2 py-1 text-xs"
            >
              <option value="brief">Brief</option>
              <option value="detailed">Detailed</option>
              <option value="eli5">ELI5</option>
            </select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={summaryPending}
              onClick={streamSummary}
            >
              {summaryPending
                ? "Streaming summary..."
                : summary
                  ? "Re-summarize live"
                  : "Stream summary"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() => run(articleId)}
            >
              {pending
                ? "Analyzing..."
                : hasInsights
                  ? "Re-analyze"
                  : "Analyze with AI"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {!hasInsights && !error && !streamError && (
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
            {tags?.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        {summary && <p className="leading-relaxed">{summary}</p>}
        {streamError && (
          <p className="text-destructive" role="alert">
            {streamError}
          </p>
        )}
        {error && (
          <p className="text-destructive" role="alert">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
