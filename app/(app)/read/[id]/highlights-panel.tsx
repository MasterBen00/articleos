"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Highlight } from "@/lib/db/schema";
import { updateHighlightNote, deleteHighlight } from "@/lib/highlights/actions";
import { highlightSwatchClass } from "@/lib/highlights/colors";
import { Button } from "@/components/ui/button";

function HighlightRow({ h }: { h: Highlight }) {
  const [note, setNote] = useState(h.note ?? "");
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <li className="rounded-md border p-3">
      <blockquote className="flex gap-2 border-l-2 border-border pl-3 text-sm italic text-muted-foreground">
        <span
          className={`mt-1 h-3 w-3 shrink-0 rounded-full ${highlightSwatchClass(h.color)}`}
          aria-hidden
        />
        <span>{h.quote}</span>
      </blockquote>

      {editing ? (
        <div className="mt-2 flex flex-col gap-2">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            className="w-full rounded-md border border-input bg-background p-2 text-sm"
            placeholder="Add a note…"
          />
          <div className="flex gap-2">
            <Button
              type="button"
              size="xs"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await updateHighlightNote(h.id, note);
                  setEditing(false);
                  router.refresh();
                })
              }
            >
              Save note
            </Button>
            <Button type="button" variant="ghost" size="xs" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex items-center justify-between gap-2">
          {h.note ? (
            <p className="text-sm">{h.note}</p>
          ) : (
            <span className="text-xs text-muted-foreground">No note</span>
          )}
          <div className="flex shrink-0 gap-1">
            <Button type="button" variant="ghost" size="xs" onClick={() => setEditing(true)}>
              {h.note ? "Edit note" : "Add note"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={pending}
              onClick={() => {
                if (!confirm("Delete this highlight?")) return;
                start(async () => {
                  await deleteHighlight(h.id);
                  router.refresh();
                });
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

export function HighlightsPanel({ highlights }: { highlights: Highlight[] }) {
  if (highlights.length === 0) return null;
  return (
    <section className="mt-12 border-t pt-6">
      <h2 className="mb-3 text-sm font-medium text-muted-foreground">
        Highlights ({highlights.length})
      </h2>
      <ul className="flex flex-col gap-3">
        {highlights.map((h) => (
          <HighlightRow key={h.id} h={h} />
        ))}
      </ul>
    </section>
  );
}
