"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteCollection,
  renameCollection,
} from "@/lib/articles/collection-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CollectionHeader({
  id,
  name,
  count,
}: {
  id: string;
  name: string;
  count: number;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <header className="mb-8 flex items-start justify-between gap-3">
      <div className="min-w-0">
        {editing ? (
          <div className="flex gap-2">
            <Input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setEditing(false);
                  start(async () => {
                    await renameCollection(id, draft);
                    router.refresh();
                  });
                }
                if (e.key === "Escape") setEditing(false);
              }}
            />
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() => {
                setEditing(false);
                start(async () => {
                  await renameCollection(id, draft);
                  router.refresh();
                });
              }}
            >
              Save
            </Button>
          </div>
        ) : (
          <h1 className="text-2xl font-semibold tracking-tight">
            {name}{" "}
            <span className="text-base font-normal text-muted-foreground">
              ({count})
            </span>
          </h1>
        )}
      </div>
      <div className="flex shrink-0 gap-2">
        {!editing && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setDraft(name);
              setEditing(true);
            }}
          >
            Rename
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => {
            if (!confirm("Delete this collection? The articles are kept.")) return;
            start(() => void deleteCollection(id));
          }}
        >
          Delete
        </Button>
      </div>
    </header>
  );
}
