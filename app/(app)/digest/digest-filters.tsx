"use client";

import { useRouter } from "next/navigation";
import type { DigestFilters } from "@/lib/digest/filters";

const selectClass =
  "rounded-md border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

export function DigestFiltersBar({
  filters,
  categories,
}: {
  filters: DigestFilters;
  categories: string[];
}) {
  const router = useRouter();

  function update(patch: Partial<DigestFilters>) {
    const next = { ...filters, ...patch };
    const params = new URLSearchParams();
    if (next.days !== 7) params.set("days", String(next.days));
    if (next.scope !== "unread") params.set("scope", next.scope);
    if (next.category) params.set("category", next.category);
    if (next.tag) params.set("tag", next.tag);
    if (next.source) params.set("source", next.source);
    const qs = params.toString();
    router.push(qs ? `/digest?${qs}` : "/digest");
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Window</span>
        <select
          className={selectClass}
          value={String(filters.days)}
          onChange={(e) => update({ days: Number(e.target.value) })}
        >
          <option value="1">Last day</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="365">Last year</option>
        </select>
      </label>

      <label className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Scope</span>
        <select
          className={selectClass}
          value={filters.scope}
          onChange={(e) =>
            update({ scope: e.target.value as DigestFilters["scope"] })
          }
        >
          <option value="unread">Unread</option>
          <option value="favorites">Favorites</option>
          <option value="all">All</option>
        </select>
      </label>

      {categories.length > 0 && (
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Category</span>
          <select
            className={selectClass}
            value={filters.category ?? ""}
            onChange={(e) => update({ category: e.target.value || null })}
          >
            <option value="">Any</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      )}

      {(filters.category || filters.tag || filters.source) && (
        <button
          type="button"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          onClick={() => update({ category: null, tag: null, source: null })}
        >
          Clear facets
        </button>
      )}
    </div>
  );
}
