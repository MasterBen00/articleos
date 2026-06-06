"use client";

import { useTransition } from "react";
import { setRecFeedbackAction } from "@/lib/recommend/actions";

const BUTTONS: { value: "more" | "less" | "hidden"; label: string; title: string }[] =
  [
    { value: "more", label: "More", title: "More like this" },
    { value: "less", label: "Less", title: "Less like this" },
    { value: "hidden", label: "Hide", title: "Not interested" },
  ];

export function RecFeedback({ articleId }: { articleId: string }) {
  const [pending, start] = useTransition();

  return (
    <div className="mt-2 flex gap-2 text-xs text-muted-foreground">
      {BUTTONS.map((b) => (
        <button
          key={b.value}
          type="button"
          title={b.title}
          disabled={pending}
          onClick={(e) => {
            // Buttons live inside a card-wrapping link; don't navigate.
            e.preventDefault();
            e.stopPropagation();
            start(() => setRecFeedbackAction(articleId, b.value));
          }}
          className="rounded-md border px-2 py-0.5 hover:border-ring hover:text-foreground disabled:opacity-50"
        >
          {b.label}
        </button>
      ))}
    </div>
  );
}
