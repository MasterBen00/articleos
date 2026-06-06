# ArticleOS - Backlog

Slices **1-23** are complete. The original backlog, Capture, Reading
experience, Organization, Intelligence, Sharing/output, and Research workspace
operations groups have shipped.

The only remaining committed backlog items are deliberately deferred because
they need external credentials, provider setup, or production infrastructure that
should not be provisioned unattended.

## Remaining Deferred Work

11. **OAuth and email flows**
   - Includes social login, password reset email, magic links, and related
     account recovery flows.
   - Deferred because they require provider credentials and email delivery setup
     that cannot be created safely inside an unattended implementation pass.
   - See ADR-0009 and ADR-0029 in `docs/decisions.md`.

12. **Deployment work**
   - Vercel/Neon deployment is intentionally outside the local slice plan.
   - The app remains designed for Vercel and PostgreSQL/Neon, but production
     provisioning, secrets, domains, and monitoring are separate release work.

## Shipped Work

### Original Product Backlog (Slices 15-18)

1. **Reader settings** - Slice 15: font size, line height, column width, persisted
   per user. See `docs/features/reader-settings.md`.
2. **Browse pages** - Slice 15: tags, categories, sources. See
   `docs/features/browse-pages.md`.
3. **Persistent Ask history** - Slice 16: reopen, continue, rename, delete.
   See `docs/features/persistent-ask-history.md`.
4. **Highlight workspace** - Slice 16: colors, library-wide view, export. See
   `docs/features/highlight-workspace.md`.
5. **Digest upgrades** - Slice 17: window, scope, tag/category/source filters.
   See `docs/features/digest-upgrades.md`.
6. **Recommendation feedback** - Slice 17: more, less, not interested. See
   `docs/features/recommendation-feedback.md`.
7. **Feed quality-of-life** - Slice 17: mute, keyword save rules, feed view. See
   `docs/features/feed-quality-of-life.md`.
8. **Search upgrades** - Slice 18: relevance ranking, snippets, saved searches.
   See `docs/features/search-upgrades.md`.
9. **Writing and output** - Slice 18: `/compose` outline, synthesis, compare.
   See `docs/features/writing-output.md`.
10. **Sharing and export** - Slice 18: library Markdown/CSV. See
    `docs/features/sharing-export.md`.

### Capture (Slice 19)

13. **Import from Pocket / Instapaper / Readwise**
    - Pocket HTML and CSV parsers, ingested via `saveArticleForUser`.
14. **PDF / EPUB ingestion**
    - Upload and extract via `saveExtractedArticle`.
15. **Browser extension**
    - MV3 extension under `extension/`, reusing `/save`.
16. **Save-by-email**
    - Secret-gated `POST /api/ingest/email` webhook.
17. **YouTube transcripts**
    - Transcript-to-article ingestion with a pasted-transcript fallback.

See `docs/features/capture.md`.

### Reading Experience (Slice 20)

18. **Listen mode**
    - Browser text-to-speech with play, pause, stop, and rate controls.
19. **Reader themes and fonts**
    - Font family and sepia theme, persisted in reader preferences.
20. **Manual tags and article notes**
    - User-editable `articles.tags` plus `articles.note`.
21. **Focus mode and selection tools**
    - Distraction-free reading plus selection Define/Translate.

See `docs/features/reading-experience.md`.

### Organization (Slice 21)

22. **Collections / reading lists**
    - `collections` and `collection_articles` tables; `/collections`; reader
      collection membership control.
23. **Bulk multi-select actions**
    - Library selection toolbar for archive, mark read/unread, trash, and add to
      collection.
24. **Trash + undo**
    - `articles.deleted_at` soft delete, Trash view, restore, and delete forever.

See `docs/features/organization.md`.

### Intelligence (Slice 22)

25. **Spaced-repetition flashcards from highlights**
    - `/review` builds due cards from highlights and schedules follow-up review.
26. **Adjustable summary length / ELI5**
    - Reader streaming summaries support `Brief`, `Detailed`, and `ELI5` styles.
27. **Scheduled digest + briefing**
    - Digest-generated overviews are persisted as saved briefings at `/briefing`.
    - Email delivery remains deferred with the email-provider work above.
28. **Knowledge connections**
    - `/connections` surfaces cross-article links from stored embeddings.

See `docs/features/intelligence-os.md`.

### Sharing & Output (Slice 22)

29. **Public share links**
    - Reader can create and revoke public read-only article links backed by
      `share_links` tokens and served at `/share/[token]`.
30. **Notion / Obsidian / Readwise export**
    - Settings offers Obsidian Markdown, Notion CSV, and Readwise CSV library
      exports in addition to Markdown/CSV.

See `docs/features/sharing-export.md`.

### Research Operations & Knowledge Workspace (Slice 23)

31. **Jobs and observability dashboard**
    - `/jobs` shows queue counts, recent jobs, failures, retry controls, stale
      lock rescue, and manual due-job draining.
32. **Saved/versioned Compose outputs**
    - `/compose` generations can be saved as editable documents with immutable
      version history and public composition share links.
33. **Ask over highlights and notes**
    - Ask retrieval can target the full library, highlights, or article notes,
      scoped by collection, tag, category, or source.
34. **Better knowledge graph**
    - `/connections` includes graph visualization, filters, relationship
      explanations, and cluster-to-collection creation.

See `docs/features/research-ops.md`.

## Possible Future Directions

These are optional polish or scale ideas, not committed backlog:

- Richer dashboard charts with axes and tooltips.
- Streaming `/compose` output and saved/versioned compositions.
- Highlight colors as a filter; "ask about my highlights".
- Full-text search index with a `tsvector` column and GIN index if the library
  grows large.
- pgvector + ANN if the corpus outgrows in-app cosine scoring.
- PWA and offline reading.
- End-to-end tests, accessibility/mobile audit, and error monitoring.
