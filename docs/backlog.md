# ArticleOS - Backlog

Slices **1-18** are complete. The original product backlog (items 1-10 below)
shipped across Slices 15-18. A new round of **open work** is proposed below to
make ArticleOS more robust and feature-rich; after that come the deliberately
deferred and out-of-scope items.

## Open work (proposed next)

Grouped by theme. ★ marks high-leverage items. "Reuses …" notes the existing
seam each can build on.

> The **📥 Capture** group (items 13-17) shipped in **Slice 19** and the
> **📖 Reading experience** group (items 18-21) shipped in **Slice 20** — see
> `docs/features/capture.md` and `docs/features/reading-experience.md`. Both are
> listed under "Shipped" below.

### 🗂️ Organization

22. **★ Collections / reading lists** — manual grouping beyond tags ("To read
    this week", "Project X"). A `collections` table + join table; the cleanest
    gap in the current data model.
23. **Bulk multi-select actions** in the library (archive / tag / delete).
    Builds on the existing `j`/`k` keyboard navigation by adding selection.
24. **Trash + undo (soft delete)** — deletes are permanent today; a `deleted_at`
    column plus a Trash view makes the app feel safe.

### 🧠 Intelligence (the "AI Information OS" differentiator)

25. **★ Spaced-repetition flashcards from highlights** — turn highlights into
    review cards. Pairs with the highlight workspace and makes the app sticky
    for learners.
26. **Adjustable summary length / "ELI5"** — reuse the summarize seam with a
    length / reading-level knob.
27. **Scheduled digest + briefing** — the durable `jobs` table and cron already
    exist; the only blocker was email delivery (ADR-0027). Even without email, a
    persisted "this week's briefing" page is easy.
28. **Knowledge connections** — surface cross-article links using the embeddings
    already stored (related-articles logic generalized into a graph view).

### 🔗 Sharing & output

29. **★ Public share links** — share a read-only article / summary / composition
    via a token. Makes the app social and is a strong demo feature.
30. **Notion / Obsidian / Readwise export** — beyond the Markdown/CSV already
    shipped.

## Shipped (was "Open work")

1. **Reader settings** — Slice 15 (font size, line height, column width;
   persisted per-user). See `docs/features/reader-settings.md`.
2. **Browse pages** — Slice 15 (tags, categories, sources). See
   `docs/features/browse-pages.md`.
3. **Persistent Ask history** — Slice 16 (reopen / continue / rename / delete).
   See `docs/features/persistent-ask-history.md`.
4. **Highlight workspace** — Slice 16 (colors, library-wide view, export). See
   `docs/features/highlight-workspace.md`.
5. **Digest upgrades** — Slice 17 (window, scope, tag/category/source). See
   `docs/features/digest-upgrades.md`.
6. **Recommendation feedback** — Slice 17 (more / less / not interested). See
   `docs/features/recommendation-feedback.md`.
7. **Feed quality-of-life** — Slice 17 (mute, keyword save rules, feed view).
   See `docs/features/feed-quality-of-life.md`.
8. **Search upgrades** — Slice 18 (relevance ranking, snippets, saved searches).
   See `docs/features/search-upgrades.md`.
9. **Writing and output** — Slice 18 (`/compose`: outline / synthesis / compare).
   See `docs/features/writing-output.md`.
10. **Sharing and export** — Slice 18 (library Markdown/CSV). See
    `docs/features/sharing-export.md`.

### 📥 Capture (Slice 19) — see `docs/features/capture.md`

13. **Import from Pocket / Instapaper / Readwise** — Pocket HTML + CSV parsers,
    ingested via `saveArticleForUser`.
14. **PDF / EPUB ingestion** — upload + extract (unpdf / fflate) via
    `saveExtractedArticle`.
15. **Browser extension** — MV3 extension under `extension/`, reuses `/save`.
16. **Save-by-email** — secret-gated `POST /api/ingest/email` webhook
    (provider-wired).
17. **YouTube transcripts** — transcript → article, with a pasted-transcript
    fallback. (Podcast audio transcription deferred — needs a transcription
    provider.)

### 📖 Reading experience (Slice 20) — see `docs/features/reading-experience.md`

18. **Listen mode** — browser text-to-speech (play/pause/stop + rate).
19. **Reader themes & fonts** — font family + sepia theme, persisted prefs.
20. **Manual tags + article notes** — user-editable `articles.tags` + a freeform
    `articles.note`.
21. **Focus mode + selection tools** — distraction-free reading; Define/Translate
    from the highlight popup.

## Deferred on purpose

11. **OAuth and email flows**
    - Explicitly deferred. Includes social login, password-reset email, magic
      links, and related flows. They need provider credentials that cannot be
      provisioned unattended (see ADR-0009, ADR-0029).

## Out of scope for now

12. **Deployment work**
    - Vercel/Neon deployment is intentionally not part of the slice plan.

## Possible future directions

These are smaller ideas / scale work beyond the open-work list above, not
commitments:

- Richer dashboard charts (axes, tooltips) — currently CSS bars (ADR-0032).
- Streaming `/compose` output and saved/versioned compositions.
- Highlight colors as a filter; "ask about my highlights".
- Full-text search index (tsvector column + GIN) if the library grows large.
- pgvector + ANN if the corpus outgrows in-app cosine (ADR-0018).
- Robustness/ops: PWA + offline reading, a jobs/observability view, E2E
  (Playwright) tests, accessibility/mobile audit, error monitoring.
