"use client";

import { useActionState } from "react";
import { generateDigestAction } from "@/lib/digest/actions";
import type { DigestFilters } from "@/lib/digest/filters";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function DigestOverview({
  filters,
  disabled,
}: {
  filters: DigestFilters;
  disabled: boolean;
}) {
  const [state, run, pending] = useActionState(
    generateDigestAction.bind(null, filters),
    null,
  );

  return (
    <div className="mb-8">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={pending || disabled}
        onClick={() => run()}
      >
        {pending ? "Writing digest…" : "Generate AI overview"}
      </Button>
      {state?.ok === true && (
        <Card className="mt-3 bg-muted/40">
          <CardContent className="text-sm leading-relaxed">
            {state.overview}
            <p className="mt-3 text-xs text-muted-foreground">
              Saved to Briefings.
            </p>
          </CardContent>
        </Card>
      )}
      {state?.ok === false && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}
    </div>
  );
}
