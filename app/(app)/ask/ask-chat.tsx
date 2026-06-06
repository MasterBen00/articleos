"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { askLibraryAction, type ChatSource } from "@/lib/chat/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Turn {
  question: string;
  answer: string;
  sources: ChatSource[];
}

export function AskChat() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const question = String(new FormData(form).get("question") ?? "").trim();
    if (!question) return;
    setError(null);
    start(async () => {
      const res = await askLibraryAction(null, formDataFrom(question));
      if (res.ok) {
        setTurns((t) => [...t, { question, answer: res.answer, sources: res.sources }]);
        form.reset();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={onSubmit} className="flex gap-2">
        <Input
          name="question"
          placeholder="Ask anything about your saved reading…"
          autoFocus
          disabled={pending}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Thinking…" : "Ask"}
        </Button>
      </form>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {turns.length === 0 && !error && (
        <p className="text-sm text-muted-foreground">
          Answers are grounded in your library and cite the articles they came
          from.
        </p>
      )}

      <div className="flex flex-col gap-6">
        {turns
          .slice()
          .reverse()
          .map((t, i) => (
            <div key={turns.length - i} className="flex flex-col gap-2">
              <p className="font-medium">{t.question}</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {t.answer}
              </p>
              {t.sources.length > 0 && (
                <ol className="mt-1 flex flex-col gap-1 text-xs text-muted-foreground">
                  {t.sources.map((s, idx) => (
                    <li key={s.id}>
                      [{idx + 1}]{" "}
                      <Link
                        href={`/read/${s.id}`}
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        {s.title}
                      </Link>{" "}
                      · {s.source}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}

function formDataFrom(question: string): FormData {
  const fd = new FormData();
  fd.set("question", question);
  return fd;
}
