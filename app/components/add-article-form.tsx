"use client";

import { useActionState, useEffect, useRef } from "react";
import { addArticle } from "@/lib/ingest/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AddArticleForm() {
  const [state, formAction, pending] = useActionState(addArticle, null);
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the field after a successful save.
  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          type="url"
          name="url"
          placeholder="Paste an article URL…"
          required
          aria-label="Article URL"
          disabled={pending}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
      {state?.ok === false && (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}
      {state?.ok === true && (
        <p className="text-sm text-muted-foreground" role="status">
          Saved. It&apos;s in your library below.
        </p>
      )}
    </form>
  );
}
