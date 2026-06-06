"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addHighlight } from "@/lib/highlights/actions";

/**
 * Renders the (already-sanitized) article content and lets the reader highlight a
 * selected passage. Selecting text shows a floating "Highlight" button; saving
 * persists the quote (shown in the Highlights panel after the RSC refresh).
 */
export function Highlighter({
  articleId,
  html,
}: {
  articleId: string;
  html: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [popup, setPopup] = useState<{ x: number; y: number; text: string } | null>(
    null,
  );
  const [pending, start] = useTransition();
  const router = useRouter();

  function onMouseUp() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      setPopup(null);
      return;
    }
    const text = sel.toString().trim();
    const node = sel.anchorNode;
    if (!text || !node || !containerRef.current?.contains(node)) {
      setPopup(null);
      return;
    }
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    setPopup({ x: rect.left + rect.width / 2, y: rect.top, text });
  }

  function save() {
    if (!popup) return;
    const text = popup.text;
    start(async () => {
      const res = await addHighlight(articleId, text);
      setPopup(null);
      window.getSelection()?.removeAllRanges();
      if (res.ok) router.refresh();
    });
  }

  return (
    <>
      <div
        ref={containerRef}
        className="article-content"
        onMouseUp={onMouseUp}
        // Content was sanitized at ingestion time (lib/ingest/sanitize.ts).
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {popup && (
        <button
          type="button"
          disabled={pending}
          onMouseDown={(e) => e.preventDefault()} // keep the selection
          onClick={save}
          style={{
            position: "fixed",
            top: Math.max(8, popup.y - 40),
            left: popup.x,
            transform: "translateX(-50%)",
            zIndex: 50,
          }}
          className="rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground shadow-md"
        >
          {pending ? "Saving…" : "Highlight"}
        </button>
      )}
    </>
  );
}
