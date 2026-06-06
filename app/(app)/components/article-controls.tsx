"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  setFavorite,
  setArchived,
  deleteArticle,
  markRead,
  markUnread,
} from "@/lib/articles/actions";
import { Button } from "@/components/ui/button";

export function ArticleControls({
  id,
  isFavorite,
  isArchived,
  showReadControls = false,
  redirectOnDelete = false,
}: {
  id: string;
  isFavorite: boolean;
  isArchived: boolean;
  showReadControls?: boolean;
  redirectOnDelete?: boolean;
}) {
  const [pending, start] = useTransition();
  const router = useRouter();

  const run = (fn: () => Promise<void>) => start(() => void fn());

  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="xs"
        disabled={pending}
        aria-pressed={isFavorite}
        title={isFavorite ? "Unstar" : "Star"}
        onClick={() => run(() => setFavorite(id, !isFavorite))}
      >
        {isFavorite ? "★" : "☆"}
      </Button>

      {showReadControls && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={pending}
            onClick={() => run(() => markRead(id))}
          >
            Mark read
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={pending}
            onClick={() => run(() => markUnread(id))}
          >
            Mark unread
          </Button>
        </>
      )}

      <Button
        type="button"
        variant="ghost"
        size="xs"
        disabled={pending}
        onClick={() => run(() => setArchived(id, !isArchived))}
      >
        {isArchived ? "Unarchive" : "Archive"}
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="xs"
        disabled={pending}
        onClick={() => {
          if (!confirm("Delete this article permanently?")) return;
          start(async () => {
            await deleteArticle(id);
            if (redirectOnDelete) router.push("/");
          });
        }}
      >
        Delete
      </Button>
    </div>
  );
}
