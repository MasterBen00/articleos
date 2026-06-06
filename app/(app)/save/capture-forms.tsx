"use client";

import { useActionState } from "react";
import {
  importArticlesAction,
  uploadDocumentAction,
  saveYoutubeAction,
  type ImportResult,
} from "@/lib/ingest/actions";
import type { SaveResult } from "@/lib/ingest/save";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ImportForm() {
  const [state, action, pending] = useActionState<ImportResult | null, FormData>(
    importArticlesAction,
    null,
  );
  return (
    <form action={action} className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        Paste a Pocket HTML export or an Instapaper/Readwise CSV — or choose the
        export file. Format is detected automatically.
      </p>
      <textarea
        name="content"
        rows={4}
        placeholder="Paste export contents here…"
        className="w-full rounded-md border border-input bg-background p-2 text-sm"
      />
      <input
        type="file"
        name="file"
        accept=".html,.htm,.csv,text/html,text/csv"
        className="text-sm"
      />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Importing…" : "Import"}
        </Button>
        {state?.ok === true && (
          <span className="text-sm text-muted-foreground" role="status">
            Imported {state.saved}, {state.failed} failed
            {state.truncated ? " (first 30 — import the rest again)" : ""}.
          </span>
        )}
        {state?.ok === false && (
          <span className="text-sm text-destructive" role="alert">
            {state.error}
          </span>
        )}
      </div>
    </form>
  );
}

export function UploadDocumentForm() {
  const [state, action, pending] = useActionState<SaveResult | null, FormData>(
    uploadDocumentAction,
    null,
  );
  return (
    <form action={action} className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        Upload a PDF or EPUB to read it like an article (15&nbsp;MB max).
      </p>
      <input
        type="file"
        name="file"
        accept=".pdf,.epub,application/pdf,application/epub+zip"
        required
        className="text-sm"
      />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Reading…" : "Upload"}
        </Button>
        {state?.ok === true && (
          <a
            href={`/read/${state.id}`}
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Saved — open it →
          </a>
        )}
        {state?.ok === false && (
          <span className="text-sm text-destructive" role="alert">
            {state.error}
          </span>
        )}
      </div>
    </form>
  );
}

export function YoutubeForm() {
  const [state, action, pending] = useActionState<SaveResult | null, FormData>(
    saveYoutubeAction,
    null,
  );
  return (
    <form action={action} className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        Paste a YouTube link to save its transcript as a readable article. If
        YouTube won&apos;t share the transcript, paste it in the box below
        (Show transcript → copy) and we&apos;ll use that.
      </p>
      <div className="flex gap-2">
        <Input name="url" placeholder="https://www.youtube.com/watch?v=…" required />
        <Button type="submit" disabled={pending}>
          {pending ? "Fetching…" : "Save"}
        </Button>
      </div>
      <textarea
        name="transcript"
        rows={3}
        placeholder="Optional: paste the transcript here if auto-fetch fails…"
        className="w-full rounded-md border border-input bg-background p-2 text-sm"
      />
      {state?.ok === true && (
        <a
          href={`/read/${state.id}`}
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          Saved — open it →
        </a>
      )}
      {state?.ok === false && (
        <span className="text-sm text-destructive" role="alert">
          {state.error}
        </span>
      )}
    </form>
  );
}
