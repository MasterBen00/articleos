"use client";

import { useState, useTransition } from "react";
import {
  createComposeShareAction,
  revokeComposeShareAction,
  saveComposeDocumentAction,
} from "@/lib/compose/document-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ComposeEditor({
  id,
  initialTitle,
  initialContent,
  initialSharePath,
}: {
  id: string;
  initialTitle: string;
  initialContent: string;
  initialSharePath: string | null;
}) {
  const [sharePath, setSharePath] = useState(initialSharePath);
  const [pending, start] = useTransition();
  const shareUrl =
    sharePath && typeof window !== "undefined"
      ? `${window.location.origin}${sharePath}`
      : sharePath;

  return (
    <div className="flex flex-col gap-4">
      <form action={saveComposeDocumentAction} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={id} />
        <Input name="title" defaultValue={initialTitle} />
        <textarea
          name="content"
          defaultValue={initialContent}
          rows={18}
          className="w-full rounded-md border bg-background p-3 text-sm leading-relaxed"
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm">
            Save version
          </Button>
        </div>
      </form>

      <div className="rounded-md border p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">Public share</span>
          {sharePath ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await revokeComposeShareAction(id);
                  setSharePath(null);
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
                  setSharePath(await createComposeShareAction(id));
                })
              }
            >
              Create link
            </Button>
          )}
        </div>
        {shareUrl && (
          <input
            readOnly
            value={shareUrl}
            className="mt-3 w-full rounded-md border bg-background px-2 py-1 text-xs"
            onFocus={(event) => event.currentTarget.select()}
          />
        )}
      </div>
    </div>
  );
}
