"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ArticleSummary } from "@/lib/articles/queries";
import {
  bulkArchive,
  bulkSetRead,
  bulkTrash,
} from "@/lib/articles/actions";
import { bulkAddToCollection } from "@/lib/articles/collection-actions";
import { ArticleCard } from "@/app/components/article-card";
import { Button } from "@/components/ui/button";

export function LibrarySelection({
  articles,
  collections,
}: {
  articles: ArticleSummary[];
  collections: { id: string; name: string }[];
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const router = useRouter();

  const ids = Array.from(selected);
  const count = ids.length;

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function run(fn: () => Promise<void>) {
    start(async () => {
      await fn();
      setSelected(new Set());
      router.refresh();
    });
  }

  return (
    <div>
      {count > 0 && (
        <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-md border bg-background/95 p-2 text-sm backdrop-blur">
          <span className="px-1 font-medium">{count} selected</span>
          <Button type="button" size="xs" variant="outline" disabled={pending} onClick={() => run(() => bulkArchive(ids, true))}>
            Archive
          </Button>
          <Button type="button" size="xs" variant="outline" disabled={pending} onClick={() => run(() => bulkSetRead(ids, true))}>
            Mark read
          </Button>
          <Button type="button" size="xs" variant="outline" disabled={pending} onClick={() => run(() => bulkSetRead(ids, false))}>
            Mark unread
          </Button>
          {collections.length > 0 && (
            <select
              aria-label="Add selected to collection"
              disabled={pending}
              defaultValue=""
              onChange={(e) => {
                const collectionId = e.target.value;
                e.target.value = "";
                if (collectionId) run(() => bulkAddToCollection(collectionId, ids));
              }}
              className="rounded-md border bg-background px-2 py-1 text-xs"
            >
              <option value="" disabled>
                Add to collection…
              </option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <Button type="button" size="xs" variant="outline" disabled={pending} onClick={() => run(() => bulkTrash(ids))}>
            Trash
          </Button>
          <button
            type="button"
            className="ml-auto text-xs text-muted-foreground hover:text-foreground"
            onClick={() => setSelected(new Set())}
          >
            Clear
          </button>
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {articles.map((article) => (
          <li key={article.id} className="flex items-start gap-2">
            <input
              type="checkbox"
              aria-label={`Select ${article.title ?? "article"}`}
              checked={selected.has(article.id)}
              onChange={() => toggle(article.id)}
              className="mt-4"
            />
            <div className="min-w-0 flex-1">
              <ArticleCard article={article} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
