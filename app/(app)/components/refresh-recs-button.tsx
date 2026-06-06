"use client";

import { useActionState } from "react";
import { refreshRecommendationsAction } from "@/lib/recommend/actions";
import { Button } from "@/components/ui/button";

export function RefreshRecsButton() {
  const [state, run, pending] = useActionState(
    refreshRecommendationsAction,
    null,
  );

  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => run()}
      >
        {pending ? "Analyzing…" : "Refresh recommendations"}
      </Button>
      {state?.ok === true && (
        <p className="text-xs text-muted-foreground" role="status">
          {state.embedded > 0
            ? `Analyzed ${state.embedded} article${state.embedded === 1 ? "" : "s"}.`
            : "Everything's up to date."}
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
