# Capture (get more in)

## Status

Completed

## Goal

Widen how content gets into ArticleOS beyond manual URLs and RSS. Slice 19 adds
five capture paths, all funneling into the shared ingestion core.

## Sub-features

### Import from Pocket / Instapaper / Readwise (#13)

Paste/upload an export file. `lib/ingest/import-parsers.ts` parses Pocket HTML
exports and CSV exports (Instapaper, Readwise, generic — URL/Title columns are
detected case-insensitively). `importArticlesAction` saves each URL via
`saveArticleForUser` (capped, `bulkIngest` rate limit). UI on `/save`.

### PDF / EPUB ingestion (#14)

Upload a document; `lib/ingest/documents.ts` extracts title + text (PDF via
`unpdf`, EPUB via `fflate` unzip + jsdom). Stored through `saveExtractedArticle`
with a synthetic `upload://<sha1>` URL (dedupes identical files). Highlights,
summary, and Ask then work over it like any article. UI on `/save`.

### Browser extension (#15)

A Manifest V3 extension under `extension/`. Its popup opens
`<appUrl>/save?url=<current tab>`, reusing the session-authenticated quick-save
flow — no backend changes. Load unpacked (see `extension/README.md`).

### Save-by-email (#16)

`POST /api/ingest/email` is a secret-gated webhook (`INGEST_EMAIL_SECRET`) that
maps the sender to a registered user and ingests URLs found in the body. Pure
parsing in `lib/ingest/email.ts`. Wire an inbound-email provider (SendGrid
Inbound Parse / Postmark / Cloudflare Email Worker) to this endpoint — that
external setup is config, documented in `docs/setup.md`.

### YouTube transcripts (#17)

`lib/ingest/youtube.ts` parses the video id, fetches the timed-text transcript +
title, and stores it via `saveExtractedArticle` keyed on the watch URL.
**Podcast audio transcription is deferred** (needs a Whisper-class provider).

## Design

See ADR-0040 and `docs/superpowers/specs/2026-06-06-articleos-slice19-capture-design.md`.
URL-bearing sources reuse `saveArticleForUser`; content-bearing sources use the
new `saveExtractedArticle`.

## Verification

- Unit tests for all pure parsers (import, email URL extraction, YouTube id +
  transcript XML)
- `scripts/verify-slice19.ts` (content ingestion + dedupe against the DB)
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`
