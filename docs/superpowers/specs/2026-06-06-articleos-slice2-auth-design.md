# ArticleOS — Slice 2 Design (Authentication)

**Date:** 2026-06-06
**Status:** Approved (user delegated all decisions: "build slice 2 fully, don't ask")

## Goal

Add user accounts so the library and reading memory belong to a logged-in user.
Fulfils the per-user migration promised in ADR-0002.

## Decisions (made autonomously, with rationale)

| Area | Decision | Why |
|------|----------|-----|
| Library | Auth.js v5 (`next-auth@beta`) | App Router native; in the target stack |
| Strategy | Credentials (email + password) | Only fully self-contained option (zero budget, no external service, local-first). OAuth needs credentials we can't provision unattended |
| Session | JWT | Required by Auth.js when using Credentials |
| Hashing | `bcryptjs` | Pure JS — no native build issues on Windows/Vercel serverless |
| Adapter | **None yet** | Credentials+JWT don't need a DB adapter. Add `@auth/drizzle-adapter` + accounts/sessions tables when OAuth arrives (YAGNI) |
| Protection | Server-side `auth()` in a protected route-group layout **and** in every Server Action | Next 16 docs: proxy matchers can silently skip Server Actions; verify auth in each action. Avoids Edge/proxy complexity |
| Per-user data | Add `articles.user_id` FK; unique on `(user_id, url)`; reading-memory stays on the row | Simplest correct per-user model. Shared/deduped articles + join table is a later optimization |

> Tradeoff noted: Auth.js discourages Credentials for large production apps. For a
> zero-budget local-first MVP it is the pragmatic choice; the provider list is the
> seam where OAuth/email providers slot in later.

## Architecture

```
auth.ts                      NextAuth config: Credentials + JWT + callbacks;
                             exports { handlers, auth, signIn, signOut }
app/api/auth/[...nextauth]/route.ts   export const { GET, POST } = handlers
types/next-auth.d.ts         module augmentation: session.user.id, token.id

lib/auth/
  password.ts                hashPassword / verifyPassword (bcryptjs)
  users.ts                   createUser, getUserByEmail (Drizzle)
  actions.ts                 signUp() server action (validate + create + sign in)

app/(auth)/signin/page.tsx   public sign-in page + form (signIn server action)
app/(auth)/signup/page.tsx   public sign-up page + form (signUp server action)
app/(app)/layout.tsx         auth guard (redirect to /signin) + header w/ sign-out
app/(app)/page.tsx           library (moved from app/page.tsx), scoped to user
app/(app)/read/[id]/...      reader (moved), scoped to user
```

`app/layout.tsx` (root) stays. Route groups `(auth)` and `(app)` don't change URLs.

## Database changes

New `users` table:

| Column | Type | Notes |
|--------|------|-------|
| id | uuid pk | defaultRandom |
| email | text unique not null | lowercased |
| name | text | optional display name |
| password_hash | text not null | bcrypt |
| created_at | timestamptz | default now() |

`articles` table changes:
- add `user_id uuid not null references users(id) on delete cascade`
- drop unique on `url`; add unique on `(user_id, url)`

Migration note: adding a NOT NULL `user_id` to a populated table fails; the dev
`articles` table holds only throwaway demo data, so it is cleared before the
migration. Production (Neon) is empty.

## Auth flow

- **Sign up**: `signUp(formData)` — validate email/password (min length, email
  shape, password >= 8), reject duplicate email, hash password, insert user, then
  `signIn("credentials", ...)` to start a session, redirect to `/`.
- **Sign in**: form posts to a `signIn("credentials", formData)` server action;
  `authorize()` looks up by email and verifies the bcrypt hash; returns
  `{ id, email, name }` or null.
- **Session**: `jwt` callback stores `token.id = user.id`; `session` callback
  exposes `session.user.id`.
- **Sign out**: form posting `signOut()` in the header.
- **Guard**: `(app)/layout.tsx` calls `auth()`; redirects to `/signin` if no
  session. Each Server Action re-checks `auth()` and uses `session.user.id`.

## Data scoping

- `listArticles(userId)`, `getArticle(id, userId)` filter by `user_id`.
- `addArticle` inserts with the session `user_id`; duplicate is now per-user.
- `markOpened(id)` resolves `user_id` from `auth()` and updates only the row owned
  by that user.

## Testing

- Unit: `password.ts` (hash != plaintext; verify true/false), signup validation
  (bad email, short password, duplicate).
- E2E (`scripts/verify-slice2.ts`): create user, verify password, insert
  per-user article, confirm cross-user isolation (user B cannot see/markOpened
  user A's article), duplicate-per-user rejection.
- HTTP: unauthenticated `/` redirects to `/signin`; `/signin` and `/signup` return 200.

## Out of scope (Slice 2)

OAuth/social login, email verification, password reset, the Drizzle adapter,
roles/permissions, rate limiting.
