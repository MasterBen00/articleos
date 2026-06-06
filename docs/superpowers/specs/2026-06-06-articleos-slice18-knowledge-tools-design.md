# Slice 18 Design - Knowledge Tools

Date: 2026-06-06
Status: Approved for implementation

## Why this slice

Backlog items #8, #9, #10 — the remaining open product work. Search is plain
substring; there is no way to turn reading into new output; and nothing can be
exported in bulk.

## Scope

1. **Search upgrades** — relevance ranking + result snippets for library search,
   and saved searches.
2. **Writing & output** — a `/compose` workspace that turns selected articles
   into an outline, a multi-article topic synthesis, or a comparison.
3. **Sharing & export** — export the library (with summaries, tags, status) as
   Markdown and CSV.

## Decisions

### 1. Postgres full-text for ranking + snippets, ilike kept for matching

Substring `ilike` still decides *what* matches (forgiving for partial words);
when a query is present and the sort is the default, results are ordered by
`ts_rank` over a `to_tsvector` of title/excerpt/text, and a `ts_headline`
snippet is selected. No new index is required at personal scale. See ADR-0039.

### 2. Saved searches store the query string

`saved_searches` stores a name + the library query string. A pure
`filtersToSearchParams` (unit-tested) serializes the active filters; restoring a
search is just navigating to `/?<query>`. No new filter engine.

### 3. Compose builds prompts over selected article text

`lib/compose/prompt.ts` (pure, unit-tested) builds outline / synthesis / compare
prompts from selected articles' text via the existing `lib/ai` provider. The
`/compose` page is a multi-select over the library; output renders as text. No
persistence of generated output (copy/paste), consistent with on-demand AI.

### 4. Export mirrors the highlights exporter

`lib/articles/export.ts` (pure, unit-tested) renders the library to Markdown and
CSV; `GET /api/library/export?format=md|csv` streams it with download headers,
reusing the Slice 16 export pattern.

## Non-goals

- Vector/semantic search in the library list (Ask already does retrieval)
- Saving or versioning composed output, or collaborative docs
- Third-party integrations (Notion/Obsidian) beyond Markdown/CSV files
