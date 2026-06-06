"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setArticleNote } from "@/lib/articles/metadata-actions";
import { Button } from "@/components/ui/button";

export function ArticleNotes({
  articleId,
  initialNote,
}: {
  articleId: string;
  initialNote: string | null;
}) {
  const [note, setNote] = useState(initialNote ?? "");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  function save() {
    start(async () => {
      await setArticleNote(articleId, note);
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <section className="mt-12 border-t pt-6">
      <h2 className="mb-3 text-sm font-medium text-muted-foreground">Your notes</h2>
      <textarea
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          setSaved(false);
        }}
        rows={4}
        placeholder="Jot down your thoughts on this article…"
        className="w-full rounded-md border border-input bg-background p-2 text-sm"
      />
      <div className="mt-2 flex items-center gap-3">
        <Button type="button" size="sm" disabled={pending} onClick={save}>
          {pending ? "Saving…" : "Save note"}
        </Button>
        {saved && !pending && (
          <span className="text-xs text-muted-foreground" role="status">
            Saved.
          </span>
        )}
      </div>
    </section>
  );
}
