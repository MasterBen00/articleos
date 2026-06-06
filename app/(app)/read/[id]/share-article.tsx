"use client";

import { useState, useTransition } from "react";
import { createShareLinkAction, revokeShareLinkAction } from "@/lib/sharing/actions";
import { Button } from "@/components/ui/button";

export function ShareArticle({
  articleId,
  initialPath,
}: {
  articleId: string;
  initialPath: string | null;
}) {
  const [path, setPath] = useState(initialPath);
  const [pending, start] = useTransition();
  const url =
    path && typeof window !== "undefined" ? `${window.location.origin}${path}` : path;

  return (
    <div className="rounded-md border p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">Public share</span>
        {path ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await revokeShareLinkAction(articleId);
                setPath(null);
              })
            }
          >
            Revoke
          </Button>
        ) : (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() =>
              start(async () => {
                setPath(await createShareLinkAction(articleId));
              })
            }
          >
            Create link
          </Button>
        )}
      </div>
      {url && (
        <input
          readOnly
          value={url}
          className="mt-3 w-full rounded-md border bg-background px-2 py-1 text-xs"
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </div>
  );
}
