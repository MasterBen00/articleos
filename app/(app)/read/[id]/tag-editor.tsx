"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addArticleTag,
  removeArticleTag,
} from "@/lib/articles/metadata-actions";
import { Input } from "@/components/ui/input";

export function TagEditor({
  articleId,
  initialTags,
}: {
  articleId: string;
  initialTags: string[] | null;
}) {
  const tags = initialTags ?? [];
  const [draft, setDraft] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  function add() {
    const tag = draft.trim();
    if (!tag) return;
    setDraft("");
    start(async () => {
      await addArticleTag(articleId, tag);
      router.refresh();
    });
  }

  function remove(tag: string) {
    start(async () => {
      await removeArticleTag(articleId, tag);
      router.refresh();
    });
  }

  return (
    <section className="mt-12 border-t pt-6">
      <h2 className="mb-3 text-sm font-medium text-muted-foreground">Tags</h2>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {tags.length === 0 && (
          <span className="text-xs text-muted-foreground">No tags yet.</span>
        )}
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
          >
            {tag}
            <button
              type="button"
              aria-label={`Remove tag ${tag}`}
              disabled={pending}
              className="hover:text-destructive"
              onClick={() => remove(tag)}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder="Add a tag and press Enter"
          className="h-9 max-w-xs text-sm"
        />
      </div>
    </section>
  );
}
