# Authentication

## Status

Completed (Slice 2)

## Purpose

Give each user their own account so the library and reading memory are private and
per-user. Foundation for personalization.

## Requirements

- Email + password sign-up and sign-in (no external service required).
- Sessions that survive navigation/refresh.
- Protect all app routes; redirect unauthenticated users to `/signin`.
- Scope every data read/write to the signed-in user.
- Sign out.

## Technical Design

- **Auth.js v5** (`next-auth@beta`) with the **Credentials** provider and **JWT**
  sessions (required by Credentials). No DB adapter yet (added with OAuth later).
- **`bcryptjs`** for password hashing (pure JS — no native build on Windows/Vercel).
- **`auth.ts`** — `NextAuth({...})` exporting `{ handlers, auth, signIn, signOut }`.
  `trustHost: true` (needed for self-hosted / `next start`; automatic on Vercel).
  `authorize()` looks up the user by email and verifies the bcrypt hash. `jwt`
  callback stores `token.id`; `session` callback exposes `session.user.id`.
- **`app/api/auth/[...nextauth]/route.ts`** — `export const { GET, POST } = handlers`.
- **`types/next-auth.d.ts`** — module augmentation adding `session.user.id` / `JWT.id`.
- **`lib/auth/password.ts`** — `hashPassword` / `verifyPassword`.
- **`lib/auth/users.ts`** — `createUser`, `getUserByEmail` (case-insensitive), `normalizeEmail`.
- **`lib/auth/validate.ts`** — `validateSignUp` (kept out of the `"use server"`
  file because every export there must be an async function).
- **`lib/auth/actions.ts`** — `signUpAction` (validate → dedupe → hash → create →
  signIn) and `signInAction` (signIn + AuthError → friendly message).
- **Route protection**: `app/(app)/layout.tsx` calls `auth()` and redirects to
  `/signin`. Each page re-checks `session.user.id`, and every Server Action
  (`addArticle`, `markOpened`) re-verifies `auth()` (defense in depth — Next 16
  docs warn proxy matchers can silently skip Server Actions).

## Implementation Steps (done)

1. Install `next-auth@beta`, `bcryptjs`; generate `AUTH_SECRET`.
2. Add `users` table + `articles.user_id` (+ per-user unique) and migrate.
3. Write `auth.ts`, route handler, types, password/users/validate/actions.
4. Route groups: `(auth)` (signin/signup) and `(app)` (guarded library/reader).
5. Scope queries/actions to the session user.
6. Tests + e2e verification.

## Completed Work

- Email/password auth with JWT sessions; protected `(app)` group; sign-out.
- Per-user data scoping across queries and actions.
- Tests: `password.test.ts`, `validate.test.ts`.
- E2E (`scripts/verify-slice2.ts`): user creation, password verify, cross-user
  isolation, per-user duplicate, reading-memory scoping — all pass.
- HTTP verified: unauthenticated `/` and `/read/[id]` → 307 `/signin`; `/signin`
  & `/signup` 200; Auth.js endpoints 200; full CSRF→callback→session→protected-`/`
  login works; wrong password → `/signin?error=CredentialsSignin`.

## Remaining Work

- None for Slice 2.

## Database Changes

- New `users` table: `id`, `email` (unique), `name`, `password_hash`, `created_at`.
- `articles`: added `user_id` (FK → users, `on delete cascade`); replaced the
  unique on `url` with a unique on `(user_id, url)`.
- Migration `drizzle/0001_third_boomerang.sql`. (Dev `articles` rows were cleared
  before applying, since a NOT NULL `user_id` can't be added to populated rows.)

## API Changes

- Server Actions: `signUpAction`, `signInAction` (`lib/auth/actions.ts`); sign-out
  via inline action in `(app)/layout.tsx`.
- Route handler: `GET`/`POST` at `/api/auth/[...nextauth]`.
- `addArticle` / `markOpened` now require and use the session user.
- `listArticles(userId)`, `getArticle(id, userId)` now take a user id.

## Files Created / Modified

- Created: `auth.ts`, `types/next-auth.d.ts`,
  `app/api/auth/[...nextauth]/route.ts`, `lib/auth/{password,users,validate,actions}.ts`,
  `app/(auth)/{auth-form.tsx,signin/page.tsx,signup/page.tsx}`,
  `app/(app)/layout.tsx`, `scripts/verify-slice2.ts`,
  `lib/auth/{password,validate}.test.ts`
- Moved into `(app)`: library page, reader page, record-open
- Modified: `lib/db/schema.ts`, `lib/articles/{queries,actions}.ts`,
  `lib/ingest/actions.ts`, `.env.local` (AUTH_SECRET)

## Known Issues

- Credentials-only (no OAuth/social, no email verification or password reset).
- Auth.js officially discourages Credentials for large production apps; acceptable
  for a zero-budget local-first MVP. The provider list is the seam for adding
  OAuth/email providers.

## Future Improvements

- Add `@auth/drizzle-adapter` + accounts/sessions tables and OAuth providers.
- Email verification, password reset, rate limiting on auth endpoints.
- Move reading memory to a shared-article + per-user join table if articles get
  deduplicated across users.
