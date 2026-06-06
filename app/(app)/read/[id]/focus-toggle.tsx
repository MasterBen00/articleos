"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

function isTyping(el: EventTarget | null): boolean {
  const node = el as HTMLElement | null;
  if (!node) return false;
  return (
    node.tagName === "INPUT" ||
    node.tagName === "TEXTAREA" ||
    node.isContentEditable
  );
}

/**
 * Distraction-free reading toggle (Slice 20). Sets
 * `documentElement.dataset.readerFocus` so CSS can hide the chrome, and so the
 * reader shortcuts yield Escape to it. `f` toggles, `Esc` exits.
 */
export function FocusToggle() {
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (focused) root.dataset.readerFocus = "1";
    else delete root.dataset.readerFocus;
    return () => {
      delete document.documentElement.dataset.readerFocus;
    };
  }, [focused]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "f" && !isTyping(e.target)) {
        e.preventDefault();
        setFocused((v) => !v);
      } else if (e.key === "Escape" && document.documentElement.dataset.readerFocus) {
        e.stopPropagation();
        setFocused(false);
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-pressed={focused}
      onClick={() => setFocused((v) => !v)}
    >
      {focused ? "Exit focus (Esc)" : "Focus"}
    </Button>
  );
}
