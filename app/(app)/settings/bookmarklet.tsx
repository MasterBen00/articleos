"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function Bookmarklet() {
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only origin read on mount
    setOrigin(window.location.origin);
  }, []);

  const href = origin
    ? `javascript:window.open('${origin}/save?url='+encodeURIComponent(location.href),'_blank')`
    : "#";

  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="text-muted-foreground">
        Drag this button to your bookmarks bar to save the page you&apos;re on:
      </p>
      <a
        href={href}
        onClick={(e) => e.preventDefault()}
        className="inline-block w-fit cursor-grab rounded-md border bg-secondary px-3 py-1.5 font-medium"
      >
        + Save to ArticleOS
      </a>
      <p className="text-muted-foreground">
        Or{" "}
        <Link href="/save" className="text-primary underline-offset-4 hover:underline">
          paste several URLs at once
        </Link>
        .
      </p>
    </div>
  );
}
