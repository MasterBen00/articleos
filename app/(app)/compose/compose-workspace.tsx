"use client";

import { useState, useTransition } from "react";
import { composeAction, type ComposeResult } from "@/lib/compose/actions";
import { createComposeDocument } from "@/lib/compose/document-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Option {
  id: string;
  title: string;
  source: string;
}

const ACTIONS: { kind: string; label: string; needsTwo: boolean }[] = [
  { kind: "outline", label: "Outline", needsTwo: false },
  { kind: "synthesis", label: "Synthesize", needsTwo: true },
  { kind: "compare", label: "Compare", needsTwo: true },
];

export function ComposeWorkspace({ options }: { options: Option[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<ComposeResult | null>(null);
  const [title, setTitle] = useState("");
  const [pending, start] = useTransition();
  const [savePending, saveStart] = useTransition();
  const [savedId, setSavedId] = useState<string | null>(null);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function run(kind: string) {
    const ids = Array.from(selected);
    setResult(null);
    setSavedId(null);
    start(async () => setResult(await composeAction(kind, ids)));
  }

  function save() {
    if (!result?.ok) return;
    saveStart(async () => {
      const id = await createComposeDocument({
        title: title || `${result.kind} composition`,
        kind: result.kind,
        articleIds: result.articleIds,
        content: result.output,
      });
      setSavedId(id);
    });
  }

  const count = selected.size;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        {ACTIONS.map((a) => (
          <Button
            key={a.kind}
            type="button"
            size="sm"
            variant="secondary"
            disabled={
              pending || count === 0 || (a.needsTwo && count < 2)
            }
            onClick={() => run(a.kind)}
          >
            {pending ? "Working…" : a.label}
          </Button>
        ))}
        <span className="text-xs text-muted-foreground">
          {count} selected
        </span>
      </div>

      <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-md border p-2">
        {options.map((o) => (
          <li key={o.id}>
            <label className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent/50">
              <input
                type="checkbox"
                className="mt-1"
                checked={selected.has(o.id)}
                onChange={() => toggle(o.id)}
              />
              <span className="min-w-0">
                <span className="block truncate">{o.title}</span>
                {o.source && (
                  <span className="block text-xs text-muted-foreground">
                    {o.source}
                  </span>
                )}
              </span>
            </label>
          </li>
        ))}
      </ul>

      {result?.ok === false && (
        <p className="text-sm text-destructive" role="alert">
          {result.error}
        </p>
      )}

      {result?.ok === true && (
        <div className="rounded-md border bg-muted/40 p-4">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row">
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Composition title"
            />
            <Button
              type="button"
              size="sm"
              disabled={savePending}
              onClick={save}
            >
              {savePending ? "Saving..." : "Save"}
            </Button>
          </div>
          {savedId && (
            <p className="mb-3 text-xs text-muted-foreground">
              Saved. Open it from the saved compositions list.
            </p>
          )}
          <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">
            {result.output}
          </pre>
        </div>
      )}
    </div>
  );
}
