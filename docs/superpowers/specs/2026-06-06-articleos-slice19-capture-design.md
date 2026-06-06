# Slice 19 Design - Capture (get more in)

Date: 2026-06-06
Status: Approved for implementation

## Why this slice

Backlog items #13-17. ArticleOS can only ingest URLs + RSS. Widening intake is
the biggest richness lever, so this slice adds five capture paths.

## Scope & decisions

All paths funnel into the existing ingestion core (ADR-0030). For URL-bearing
sources we reuse `saveArticleForUser` (fetch + Readability). For sources that
*already carry content* (uploads, transcripts) we add a sibling
`saveExtractedArticle(userId, fields)` that inserts pre-extracted, sanitized
content and enqueues enrichment the same way. See ADR-0040.

### #13 Import from Pocket / Instapaper / Readwise

Pure parsers (`lib/ingest/import-parsers.ts`): `parsePocketExport` (HTML
`<a href… >`) and `parseCsvImport` (detects URL/Title columns — covers
Instapaper, Readwise, and generic CSV). The `importArticlesAction` saves each
URL via `saveArticleForUser` (capped, `bulkIngest` rate limit). UI on `/save`.

### #14 PDF / EPUB ingestion

`lib/ingest/documents.ts` extracts text + title from an uploaded file: PDF via
**unpdf** (pdf.js under the hood, serverless-friendly), EPUB via **fflate**
unzip + jsdom text extraction. A synthetic `upload://<sha1>` URL dedupes
identical files. `uploadDocumentAction` (Server Action, accepts the `File`)
ingests via `saveExtractedArticle`. UI on `/save`.

### #15 Browser extension

A Manifest V3 extension under `extension/` whose popup opens
`<appUrl>/save?url=<current tab>` — reusing the session-authenticated quick-save
flow (no new backend, no tokens). `appUrl` is configurable in the popup and
remembered. Selection text is appended as a note hint. Documented for loading
unpacked.

### #16 Save-by-email

A secret-gated webhook `POST /api/ingest/email` accepts a provider's inbound
payload (generic shape). Pure helpers (`lib/ingest/email.ts`):
`extractUrls(text)` and `parseInboundEmail(payload)`. The sender address is
matched to a registered user; URLs in the body are ingested. The external
inbound-email provider (SendGrid Inbound Parse / Postmark / Cloudflare Email
Worker) is wired by config (`INGEST_EMAIL_SECRET`) and documented — that part is
not buildable unattended.

### #17 YouTube transcripts

`lib/ingest/youtube.ts`: pure `parseYoutubeId(url)` + `transcriptXmlToText(xml)`,
and a fetcher that pulls the video's timed-text track and title. `saveYoutubeAction`
ingests it via `saveExtractedArticle` keyed on the canonical watch URL.
**Podcast audio transcription is deferred** — it needs a Whisper-class
transcription provider, out of the zero-budget MVP. Documented.

## Non-goals

- Hosting/operating the inbound-email provider (config only)
- Audio→text transcription for podcasts (needs a model/provider)
- Publishing the extension to web stores (load-unpacked is enough)
