"use client";

import { useTransition } from "react";
import Link from "next/link";
import type { SavedSearch } from "@/lib/db/schema";
import {
  deleteSavedSearchAction,
  saveSearchAction,
} from "@/lib/articles/saved-search-actions";

export function SavedSearches({
  searches,
  currentQuery,
  canSave,
}: {
  searches: SavedSearch[];
  currentQuery: string;
  canSave: boolean;
}) {
  const [pending, start] = useTransition();

  if (searches.length === 0 && !canSave) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
      {searches.length > 0 && (
        <span className="text-xs text-muted-foreground">Saved:</span>
      )}
      {searches.map((s) => (
        <span
          key={s.id}
          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs"
        >
          <Link
            href={s.query ? `/?${s.query}` : "/"}
            className="hover:text-foreground"
          >
            {s.name}
          </Link>
          <button
            type="button"
            aria-label={`Delete saved search ${s.name}`}
            disabled={pending}
            className="text-muted-foreground hover:text-destructive"
            onClick={() => start(() => deleteSavedSearchAction(s.id))}
          >
            ×
          </button>
        </span>
      ))}

      {canSave && (
        <button
          type="button"
          disabled={pending}
          className="rounded-full border border-dashed px-2.5 py-1 text-xs text-muted-foreground hover:border-ring hover:text-foreground"
          onClick={() => {
            const name = prompt("Name this search:");
            if (name?.trim()) {
              start(() => saveSearchAction(name, currentQuery));
            }
          }}
        >
          + Save this search
        </button>
      )}
    </div>
  );
}
