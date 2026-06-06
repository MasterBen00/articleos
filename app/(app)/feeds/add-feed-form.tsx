"use client";

import { useActionState, useEffect, useRef } from "react";
import { addFeedAction } from "@/lib/feeds/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AddFeedForm() {
  const [state, formAction, pending] = useActionState(addFeedAction, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          type="url"
          name="url"
          placeholder="https://example.com/feed.xml"
          required
          aria-label="Feed URL"
          disabled={pending}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Subscribing…" : "Subscribe"}
        </Button>
      </div>
      {state?.ok === false && (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}
      {state?.ok === true && (
        <p className="text-sm text-muted-foreground" role="status">
          {state.message}
        </p>
      )}
    </form>
  );
}
