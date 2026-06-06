"use client";

import { useActionState } from "react";
import { refreshFeedsAction } from "@/lib/feeds/actions";
import { Button } from "@/components/ui/button";

export function RefreshAllButton() {
  const [state, run, pending] = useActionState(refreshFeedsAction, null);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => run(new FormData())}
      >
        {pending ? "Refreshing…" : "Refresh all"}
      </Button>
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
    </div>
  );
}
