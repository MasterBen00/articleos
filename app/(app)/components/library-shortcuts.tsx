"use client";

import { useEffect } from "react";

function isTypingTarget(target: EventTarget | null) {
  const element = target as HTMLElement | null;
  if (!element) return false;
  return (
    element.tagName === "INPUT" ||
    element.tagName === "TEXTAREA" ||
    element.isContentEditable
  );
}

export function LibraryShortcuts() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key !== "j" && event.key !== "k") return;
      if (isTypingTarget(event.target)) return;

      const links = Array.from(
        document.querySelectorAll<HTMLAnchorElement>("[data-library-link='true']"),
      );
      if (links.length === 0) return;

      event.preventDefault();

      const currentIndex = links.findIndex((link) => link === document.activeElement);
      let nextIndex = currentIndex;

      if (event.key === "j") {
        nextIndex = currentIndex < 0 ? 0 : Math.min(links.length - 1, currentIndex + 1);
      } else {
        nextIndex = currentIndex < 0 ? links.length - 1 : Math.max(0, currentIndex - 1);
      }

      const next = links[nextIndex];
      next?.focus();
      if (typeof next?.scrollIntoView === "function") {
        next.scrollIntoView({ block: "nearest" });
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <p className="mb-4 text-xs text-muted-foreground">
      Shortcuts: <kbd>j</kbd> next article, <kbd>k</kbd> previous article,{" "}
      <kbd>Enter</kbd> open focused card.
    </p>
  );
}
