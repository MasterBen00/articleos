"use client";

import { useActionState, useState } from "react";
import { importOpmlAction } from "@/lib/feeds/actions";
import { Button } from "@/components/ui/button";

export function OpmlImport() {
  const [state, action, pending] = useActionState(importOpmlAction, null);
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        Import OPML
      </Button>
    );
  }

  return (
    <form action={action} className="flex w-full flex-col gap-2">
      <textarea
        name="opml"
        rows={4}
        className="w-full rounded-md border border-input bg-background p-2 text-sm"
        placeholder="Paste OPML XML here…"
      />
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Importing…" : "Import"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
      {state?.ok === true && (
        <p className="text-xs text-muted-foreground" role="status">
          {state.message}
        </p>
      )}
      {state?.ok === false && (
        <p className="text-xs text-destructive" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
