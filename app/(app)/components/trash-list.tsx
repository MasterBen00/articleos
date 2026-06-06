"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ArticleSummary } from "@/lib/articles/queries";
import { purgeArticle, restoreArticle } from "@/lib/articles/actions";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

export function TrashList({ items }: { items: ArticleSummary[] }) {
  const [pending, start] = useTransition();
  const router = useRouter();

  function run(fn: () => Promise<void>) {
    start(async () => {
      await fn();
      router.refresh();
    });
  }

  return (
    <ul className="flex flex-col gap-3">
      {items.map((article) => (
        <li key={article.id}>
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <CardTitle className="text-base leading-snug">
                    {article.title || "Untitled"}
                  </CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {article.siteName ?? ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() => run(() => restoreArticle(article.id))}
                  >
                    Restore
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    onClick={() => {
                      if (!confirm("Permanently delete this article? This cannot be undone.")) return;
                      run(() => purgeArticle(article.id));
                    }}
                  >
                    Delete forever
                  </Button>
                </div>
              </div>
            </CardHeader>
          </Card>
        </li>
      ))}
    </ul>
  );
}
