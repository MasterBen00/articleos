"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Highlight } from "@/lib/db/schema";
import { addHighlight } from "@/lib/highlights/actions";
import { decorateArticleHtml } from "@/lib/highlights/inline";
import {
  HIGHLIGHT_COLORS,
  highlightSwatchClass,
} from "@/lib/highlights/colors";
import { defineUrl, translateUrl } from "@/lib/reader/lookup";

export function Highlighter({
  articleId,
  html,
  highlights,
}: {
  articleId: string;
  html: string;
  highlights: Highlight[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [popup, setPopup] = useState<{ x: number; y: number; text: string } | null>(
    null,
  );
  const [pending, start] = useTransition();
  const router = useRouter();

  const decoratedHtml = useMemo(() => {
    if (typeof window === "undefined") return html;
    return decorateArticleHtml(html, highlights);
  }, [highlights, html]);

  function onMouseUp() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      setPopup(null);
      return;
    }

    const text = selection.toString().trim();
    const node = selection.anchorNode;
    if (!text || !node || !containerRef.current?.contains(node)) {
      setPopup(null);
      return;
    }

    const rect = selection.getRangeAt(0).getBoundingClientRect();
    setPopup({ x: rect.left + rect.width / 2, y: rect.top, text });
  }

  function save(color: string) {
    if (!popup) return;
    const quote = popup.text;

    start(async () => {
      const result = await addHighlight(articleId, quote, color);
      setPopup(null);
      window.getSelection()?.removeAllRanges();
      if (result.ok) router.refresh();
    });
  }

  return (
    <>
      <div
        ref={containerRef}
        className="article-content"
        onMouseUp={onMouseUp}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: decoratedHtml }}
      />

      {popup && (
        <div
          onMouseDown={(event) => event.preventDefault()}
          style={{
            position: "fixed",
            top: Math.max(8, popup.y - 44),
            left: popup.x,
            transform: "translateX(-50%)",
            zIndex: 50,
          }}
          className="flex items-center gap-1 rounded-md border bg-popover px-2 py-1.5 shadow-md"
        >
          <span className="mr-1 text-xs text-muted-foreground">
            {pending ? "Saving…" : "Highlight"}
          </span>
          {HIGHLIGHT_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              disabled={pending}
              aria-label={`Highlight ${color}`}
              title={color}
              onClick={() => save(color)}
              className={`h-4 w-4 rounded-full ring-1 ring-border ${highlightSwatchClass(color)}`}
            />
          ))}
          <span className="mx-1 h-4 w-px bg-border" aria-hidden />
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              const url = defineUrl(popup.text);
              if (url) window.open(url, "_blank", "noopener,noreferrer");
            }}
          >
            Define
          </button>
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              const url = translateUrl(popup.text);
              if (url) window.open(url, "_blank", "noopener,noreferrer");
            }}
          >
            Translate
          </button>
        </div>
      )}
    </>
  );
}
