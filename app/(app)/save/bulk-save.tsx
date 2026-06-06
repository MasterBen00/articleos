"use client";

import { useActionState } from "react";
import { bulkSaveArticles } from "@/lib/ingest/actions";
import { Button } from "@/components/ui/button";

export function BulkSave() {
  const [state, action, pending] = useActionState(bulkSaveArticles, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="urls" className="text-sm font-medium">
        Paste URLs (one per line, up to 20)
      </label>
      <textarea
        id="urls"
        name="urls"
        rows={6}
        className="w-full rounded-md border border-input bg-background p-2 text-sm"
        placeholder={"https://example.com/a\nhttps://example.com/b"}
      />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save all"}
        </Button>
      </div>
      {state?.ok === true && (
        <p className="text-sm text-muted-foreground" role="status">
          Saved {state.saved}
          {state.failed > 0 ? `, ${state.failed} failed (duplicates or unreachable)` : ""}.
        </p>
      )}
      {state?.ok === false && (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
