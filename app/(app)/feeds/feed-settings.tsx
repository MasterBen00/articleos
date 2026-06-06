"use client";

import { useActionState, useState } from "react";
import {
  toggleFeedMuteAction,
  updateFeedRulesAction,
  type FeedActionResult,
} from "@/lib/feeds/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function FeedSettings({
  feedId,
  isMuted,
  include,
  exclude,
}: {
  feedId: string;
  isMuted: boolean;
  include: string;
  exclude: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FeedActionResult, FormData>(
    updateFeedRulesAction,
    null,
  );

  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <form action={toggleFeedMuteAction}>
          <input type="hidden" name="feedId" value={feedId} />
          <button
            type="submit"
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {isMuted ? "Unmute" : "Mute"}
          </button>
        </form>
        <button
          type="button"
          className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Hide rules" : "Save rules"}
        </button>
        {isMuted && (
          <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
            Muted
          </span>
        )}
        {(include || exclude) && !open && (
          <span className="text-muted-foreground">
            {include && `only "${include}"`}
            {include && exclude && " · "}
            {exclude && `not "${exclude}"`}
          </span>
        )}
      </div>

      {open && (
        <form action={action} className="flex flex-col gap-2">
          <input type="hidden" name="feedId" value={feedId} />
          <label className="text-xs text-muted-foreground">
            Only import items whose title contains (comma-separated)
            <Input
              name="include"
              defaultValue={include}
              placeholder="e.g. rust, typescript"
              className="mt-1 h-8 text-sm"
            />
          </label>
          <label className="text-xs text-muted-foreground">
            Skip items whose title contains
            <Input
              name="exclude"
              defaultValue={exclude}
              placeholder="e.g. sponsored, webinar"
              className="mt-1 h-8 text-sm"
            />
          </label>
          <div className="flex items-center gap-2">
            <Button type="submit" size="xs" disabled={pending}>
              {pending ? "Saving…" : "Save rules"}
            </Button>
            {state?.ok === true && (
              <span className="text-xs text-muted-foreground" role="status">
                {state.message}
              </span>
            )}
            {state?.ok === false && (
              <span className="text-xs text-destructive" role="alert">
                {state.error}
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
