# Account & Discovery

## Status

Completed (Slice 11) — OAuth deferred (see Known Issues)

## Purpose

Account self-service (profile/settings), faster saving (quick-save & bulk), and
feeds polish (OPML import/export, full-extraction fallback, error surfacing).

## Requirements

- `/profile`: display identity, reading/workspace stats, change display name,
  change password.
- `/settings`: reader preferences, quick save, exports, account deletion.
- `/admin`: admin-only user management, role changes, disable/enable, delete.
- Quick-save: bookmarklet + `?url=` save + bulk paste.
- Feeds: OPML import/export; record & show fetch errors; fill content-less items.

## Technical Design

- **Shared ingestion core:** `lib/ingest/save.ts` → `saveArticleForUser(userId,
  url)` (normalize → extract → sanitize → insert → schedule `after()` enrichment).
  `addArticle` (form action), `/save?url=`, and `bulkSaveArticles` all call it.
- **Account:** `lib/auth/account-actions.ts` — `updateNameAction`,
  `changePasswordAction` (verify current via `verifyPassword`, min 8, re-hash),
  `deleteAccountAction` (delete user → cascade → `signOut`). UI in
  `app/(app)/settings/{page,settings-forms,bookmarklet}.tsx`.
- **Quick-save:** `app/(app)/save/{page,bulk-save}.tsx`; bookmarklet builds
  `…/save?url=<location>`.
- **Feeds: OPML:** `lib/feeds/opml.ts` — `buildOpml` / `parseOpml` (jsdom, finds
  nested `outline[xmlUrl]`). Export route `app/api/feeds/opml/route.ts`; import
  `importOpmlAction` + `feeds/opml-import.tsx`.
- **Feeds: errors:** `feeds.last_error`/`last_error_at`; `refreshFeed` records on
  failure (then rethrows), clears on success; shown on the feeds page.
- **Feeds: full extract:** `refreshFeed` best-effort Readability for content-less
  items (capped at 5/refresh).

## Completed Work

- Profile (name/password/stats); settings (reader/export/delete); quick-save
  (`/save`, bookmarklet, bulk);
  admin panel (user list, data counts, promote/demote, disable/enable/delete);
  OPML import/export; feed error surfacing; content-less full extraction.
- Unit: `lib/feeds/opml.test.ts` (build/parse round-trip, escaping, nesting).
- E2E (`scripts/verify-slice11.ts`): save core (dedupe/scope), change-password,
  delete-account cascade, feed error recorded then cleared.

## Remaining Work

- OAuth (deferred — needs external provider credentials we can't provision).

## Database Changes

`feeds`: `last_error text`, `last_error_at timestamptz`
(migration `drizzle/0009_friendly_wilson_fisk.sql`).
`users`: `role text default 'user'`, `disabled_at timestamptz`
(migration `drizzle/0019_aromatic_odin.sql`).

## API Changes

- Server Actions: `updateNameAction`, `changePasswordAction`,
  `deleteAccountAction`, `bulkSaveArticles`, `importOpmlAction`.
- Routes: `GET /save` (?url=), `GET /api/feeds/opml` (download).
- `addArticle` refactored onto `saveArticleForUser`.

## Files Created / Modified

- Created: `lib/ingest/save.ts`, `lib/auth/account-actions.ts`,
  `lib/feeds/opml.ts` (+ test), `app/(app)/profile/page.tsx`,
  `app/(app)/settings/*`, `app/(app)/save/*`,
  `app/(app)/feeds/opml-import.tsx`, `app/api/feeds/opml/route.ts`,
  `scripts/verify-slice11.ts`
- Modified: `lib/db/schema.ts`, `lib/ingest/actions.ts`,
  `lib/feeds/{actions,queries,refresh}.ts`, `app/(app)/feeds/page.tsx`,
  `app/(app)/layout.tsx`

## Known Issues

- **OAuth not implemented** — Credentials remains the only provider; OAuth needs
  client IDs/secrets that can't be provisioned unattended (ADR-0009). The provider
  list is the seam to add it.
- No email verification / password-reset flow.

## Future Improvements

- OAuth (Google/GitHub) + the Drizzle adapter; password reset; PWA share-target.
