# ArticleOS — Slice 11 Design (Account & Discovery)

**Date:** 2026-06-06
**Status:** Approved (user delegated all decisions)

## Goal

Account self-service (settings), faster saving (quick-save & bulk), and feeds
polish (OPML import/export, full extraction fallback, error surfacing).

## Decisions

| Area | Decision | Why |
|------|----------|-----|
| Account | `/settings`: change name, change password, delete account | Self-contained, no external services |
| OAuth | **Deferred** | Can't provision Google/GitHub client credentials unattended (ADR-0009). Credentials provider stays the seam |
| Quick-save | Shared `saveArticleForUser(userId, url)` core; `/save` route (`?url=` + bulk textarea); bookmarklet on settings | One ingestion path; reuse everywhere; auto-enrich preserved |
| Feeds: OPML | Import (parse via jsdom) + export (generate XML) | jsdom already a dep; standard interchange |
| Feeds: errors | `feeds.last_error`/`last_error_at`; refresh records + UI shows | Visibility into broken feeds |
| Feeds: full extract | Best-effort Readability fallback **only for content-less items** | Bounds cost; improves thin feeds |

## Database changes

- `feeds`: add `last_error text`, `last_error_at timestamptz`.
- (No user schema change.)

## Architecture

```
lib/ingest/save.ts        saveArticleForUser(userId, url) — normalize -> extract
                          -> sanitize -> insert -> schedule auto-enrich (after()).
                          addArticle (action) + /save + bulk all call this.
lib/auth/account.ts       changeName, changePassword, deleteAccount logic
lib/auth/account-actions.ts  server actions (auth-scoped)
app/(app)/settings/page.tsx  + client forms; bookmarklet snippet
app/(app)/save/page.tsx      quick-save: ?url= auto-save + bulk textarea

lib/feeds/opml.ts         buildOpml(feeds) + parseOpml(xml) (pure-ish; jsdom parse)
lib/feeds/actions.ts      importOpmlAction; export via route
app/(app)/feeds/opml-import.tsx  client paste/upload
app/api/feeds/opml/route.ts      GET -> OPML download
lib/feeds/refresh.ts      record last_error on failure; content-less full-extract
```

## Behavior

- **Settings:** change display name; change password (verify current, hash new,
  min 8); delete account (confirm → delete user, cascade removes articles/feeds/
  highlights/feeds → signOut). A bookmarklet to drag to the toolbar.
- **Quick-save:** `/save?url=…` saves and links to the article; `/save` also has a
  textarea (one URL per line) that saves many (capped), reporting per-line results.
- **Feeds:** OPML export downloads `articleos-feeds.opml`; OPML import subscribes
  to each `xmlUrl`. Refresh failures store `last_error`; the feeds page shows it.
  Content-less feed items get a best-effort Readability fetch (capped).

## Testing

- Unit: `lib/feeds/opml.ts` (build + parse round-trip); `lib/auth/validate` reused.
- E2E (`scripts/verify-slice11.ts`): saveArticleForUser dedupes/scopes; change
  password (verify old/new) + delete account cascade; OPML parse/build; feed
  error recorded; per-user scoping.
- Build/lint/typecheck; `/settings`, `/save` render; OPML export route returns XML.

## Out of scope

OAuth/social login, email verification/reset, share-target PWA, scheduled digest.
