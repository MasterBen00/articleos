"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";

const selectClass =
  "h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground";

export function LibraryControls({ categories }: { categories: string[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);

  // Press "/" anywhere to focus the search box (Slice 10).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "/") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      e.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function update(next: Record<string, string | null>) {
    const sp = new URLSearchParams(params.toString());
    sp.delete("page");
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    router.push(sp.toString() ? `/?${sp.toString()}` : "/");
  }

  const view = params.get("view") ?? "all";
  const status = params.get("status") ?? "";
  const category = params.get("category") ?? "";
  const sort = params.get("sort") ?? "newest";
  const q = params.get("q") ?? "";

  const tabClass = (active: boolean) =>
    `rounded-md px-2.5 py-1 text-sm ${
      active
        ? "bg-primary text-primary-foreground"
        : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1">
        {(["all", "favorites", "archive", "trash"] as const).map((v) => (
          <button
            key={v}
            type="button"
            className={tabClass(view === v)}
            onClick={() => update({ view: v === "all" ? null : v })}
          >
            {v === "all"
              ? "All"
              : v === "favorites"
                ? "Favorites"
                : v === "archive"
                  ? "Archive"
                  : "Trash"}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form
          className="flex-1 min-w-[180px]"
          onSubmit={(e) => {
            e.preventDefault();
            const value = new FormData(e.currentTarget).get("q");
            update({ q: typeof value === "string" && value.trim() ? value.trim() : null });
          }}
        >
          <Input
            ref={searchRef}
            name="q"
            defaultValue={q}
            placeholder="Search your library…  (press /)"
          />
        </form>

        <select
          className={selectClass}
          value={status}
          onChange={(e) => update({ status: e.target.value || null })}
          aria-label="Status"
        >
          <option value="">Any status</option>
          <option value="unread">Unread</option>
          <option value="reading">Reading</option>
          <option value="read">Read</option>
        </select>

        {categories.length > 0 && (
          <select
            className={selectClass}
            value={category}
            onChange={(e) => update({ category: e.target.value || null })}
            aria-label="Category"
          >
            <option value="">Any category</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}

        <select
          className={selectClass}
          value={sort}
          onChange={(e) => update({ sort: e.target.value === "newest" ? null : e.target.value })}
          aria-label="Sort"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="recent">Recently read</option>
          <option value="most-read">Most time read</option>
        </select>
      </div>
    </div>
  );
}
