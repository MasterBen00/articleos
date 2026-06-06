"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { setFavorite, setArchived } from "@/lib/articles/actions";

function isTyping(el: EventTarget | null): boolean {
  const node = el as HTMLElement | null;
  if (!node) return false;
  const tag = node.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || node.isContentEditable;
}

/**
 * Keyboard shortcuts for the reader (Slice 10): u/Esc back, s star, e archive.
 * Ignored while typing. Renders a subtle hint line.
 */
export function ReaderShortcuts({
  id,
  isFavorite,
  isArchived,
}: {
  id: string;
  isFavorite: boolean;
  isArchived: boolean;
}) {
  const router = useRouter();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key) {
        case "u":
        case "Escape":
          router.push("/");
          break;
        case "s":
          void setFavorite(id, !isFavorite);
          break;
        case "e":
          void setArchived(id, !isArchived);
          break;
        default:
          return;
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [id, isFavorite, isArchived, router]);

  return (
    <p className="mt-8 text-xs text-muted-foreground">
      Shortcuts: <kbd>u</kbd> library · <kbd>s</kbd> star · <kbd>e</kbd> archive
    </p>
  );
}
