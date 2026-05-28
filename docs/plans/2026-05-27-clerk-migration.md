> ⚠️ **SUPERSEDED (2026-05-27).** This plan assumed Postgres/Drizzle/tRPC stays and Convex comes "later." We then discovered the app is **greenfield** (no provisioned backends, no users), which removed the reason to do Postgres-first. Decision revised to **Convex now**. See `2026-05-27-hyfin-bio-convex-clerk.md`. Kept for decision history — the Clerk frontend/middleware sections (Phase 1) still apply.

# Migration Plan: Better Auth → Clerk

**Date:** 2026-05-27
**Scope:** Replace Better Auth with Clerk for identity. Keep Neon/Postgres, Drizzle, and tRPC. Re-home Polar billing off the Better Auth plugin into standalone routes. Convex is explicitly **out of scope** (deferred to a later, separate migration).
**Status:** Planned — not started. No code written yet.

## Locked decisions

1. **Auth UI:** Keep the existing custom-designed sign-in/sign-up pages, driven by Clerk hooks (`useSignIn` / `useSignUp`) — not the prebuilt `<SignIn/>`/`<SignUp/>` components.
2. **Identity key:** Add a `clerkId` (unique text) column to the `user` table. Keep the existing UUID primary key so `link.userId` and all other FKs stay untouched.
3. **User migration:** Bulk-import existing password hashes into Clerk so users sign in seamlessly. **Caveat VERIFIED (2026-05-27): feasible via `scrypt_werkzeug` reformatting — see Phase 6 for the recipe and the one remaining empirical gate.**

## End-state architecture

- **Clerk** owns identity + sessions (JWT/cookie). The `session`, `account`, and `verification` tables are dropped.
- The **`user` table survives** as the app-data row (`plan`, `aiCredits`, `aiCreditsResetAt`, `polarCustomerId`, `subscriptionId`, `subscriptionEndsAt`), linked to Clerk via `clerkId` and kept in sync by a Clerk webhook.
- **Polar** runs via its own checkout/portal route handlers + a `/api/webhook/polar` route. The subscription logic is lifted verbatim from the current Better Auth plugin handlers.
- **tRPC context** resolves the Clerk `userId` → loads the app `user` row by `clerkId`.
- Public profile pages (subdomains + custom domains) remain auth-free; Clerk only guards the root-domain `/app` and `/create-link`.

## Current-state reference (what touches Better Auth today)

- `src/lib/auth.ts` — Better Auth server config **+ the Polar plugin** (`createCustomerOnSignUp`, checkout, portal, webhooks). Subscription handlers at lines ~134–253; `getPlanFromProductId` at ~14–20.
- `src/lib/auth-client.ts` — React client + `polarClient()`; exports `signIn/signUp/signOut/useSession/forgetPassword/resetPassword`.
- `src/app/api/auth/[...all]/route.ts` — Better Auth + Polar catch-all handler.
- `src/server/api/trpc.ts:9-17` — `createTRPCContext` calls `auth.api.getSession`; `enforceUserIsAuthed` at ~40–47.
- `src/proxy.ts` — `getSessionCookie()` guard at ~101–113; subdomain/custom-domain rewrites at ~22–98 (raw SQL lookup at ~55–66).
- App surfaces importing auth-client: `app/app/(auth)/{sign-in,sign-up,reset-password}/page.tsx`, `components/dashboard/user-menu.tsx`, `components/navbar/home.tsx`, `components/pricing.tsx`.
- Schema: `src/server/db/schema/user.ts` defines `user`, `session`, `account`, `verification`.
- 8 server-side `auth.api.getSession` callsites.

---

## Phase 0 — Clerk project + dependencies

- Create Clerk app. Enable Email/Password (+ required verification), GitHub, Google. Enable **account linking by verified email** (so OAuth users match existing accounts by email).
- `bun add @clerk/nextjs`. Webhook verification uses Clerk's built-in `verifyWebhook` from `@clerk/nextjs/webhooks` (no separate `svix` dep needed). (Removal of `better-auth` / `@polar-sh/better-auth` happens in Phase 7.)
- `env.mjs`: add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`, and sign-in/up URL vars. Keep all `POLAR_*`. Mark `BETTER_AUTH_SECRET` / `BETTER_AUTH_URL` for removal in Phase 7.
- **Verify:** app boots with both auth systems present; no type/lint errors.

## Phase 1 — Provider + middleware composition (highest risk)

- Wrap the tree in `<ClerkProvider>` in `src/app/client-providers.tsx`, alongside the existing tRPC/React Query providers.
- Rewrite `src/proxy.ts` as `export default clerkMiddleware(async (auth, req) => { ... })`:
  1. **First**, run the existing subdomain (`getSubdomain`) and custom-domain (`resolveCustomDomain`) rewrites and `return` early — public profile pages must stay auth-free.
  2. **Then**, replace the cookie guard with `auth.protect()` (or `(await auth()).userId` check + redirect to `/app/sign-up`) for paths under `/app` and `/create-link`.
  3. Keep the existing `config.matcher` (already includes `/(api|trpc)(.*)`).
- Note: Next.js 16 uses `proxy.ts` (not `middleware.ts`); Clerk's middleware lives here unchanged.
- **Verify:** `vanxh.localhost:3000` still rewrites to the profile page; a custom domain still resolves; `/app` redirects to sign-in when logged out; `/api` + `/trpc` pass through.

## Phase 2 — Auth UI (custom, via Clerk hooks)

- Load the `clerk-custom-ui` skill before building — the custom flows are multi-step and easy to get wrong.
- `sign-up/page.tsx`: `useSignUp()` → `create()` → `prepareEmailAddressVerification()` → `attemptEmailAddressVerification()`. OAuth via `authenticateWithRedirect()`.
- `sign-in/page.tsx`: `useSignIn()` → `signIn.create({ identifier, password })` → `setActive()`. OAuth via `authenticateWithRedirect()`.
- Add the SSO callback route Clerk redirects OAuth back to (e.g. `app/app/(auth)/sso-callback`).
- `reset-password/page.tsx`: Clerk's reset flow (`signIn.create({ strategy: 'reset_password_email_code' })` → verify → new password). The old `forgetPassword`/`resetPassword` exports go away.
- Preserve the current visual design — only swap the underlying auth calls.
- **Verify:** sign-up → email verify → sign-in → sign-out → password reset all work end-to-end against Clerk, including GitHub + Google.

## Phase 3 — Server session swap

- `src/server/api/trpc.ts`: `createTRPCContext` calls `await auth()` from `@clerk/nextjs/server` to get `userId`, then loads the app `user` row via `db.query.user.findFirst({ where: eq(user.clerkId, userId) })`. `enforceUserIsAuthed` checks that row (keep exposing `ctx.user`).
- Update the 8 server-side `getSession` callsites to `auth()` / `currentUser()`.
- Client swaps: `useSession` → `useUser`; `signOut` → `useClerk().signOut` in `user-menu.tsx`, `navbar/home.tsx`, `pricing.tsx`.
- **Verify:** `protectedProcedure` queries return correct per-user data; unauthenticated calls 401; sign-out clears session.

## Phase 4 — User table + Clerk webhook sync

- Drizzle: add `clerkId: text('clerk_id').unique()` to the `user` table. `bun run db:generate` → `bun run db:push`.
- New `src/app/api/webhook/clerk/route.ts` (verified with `svix` + `CLERK_WEBHOOK_SIGNING_SECRET`):
  - `user.created` → insert app `user` row (set `clerkId`, email, name, `plan: 'free'`) **and create a Polar customer**, storing `polarCustomerId`. Make it idempotent (upsert on `clerkId`).
  - `user.updated` → sync email/name.
  - `user.deleted` → cleanup / soft-delete.
- Register the endpoint in the Clerk dashboard.
- **Verify:** a fresh sign-up produces exactly one DB row and one Polar customer; re-delivery doesn't duplicate.

## Phase 5 — Re-home Polar (was the Better Auth plugin)

- **Confirm the exact Polar package/adapter at implementation** (likely `@polar-sh/nextjs` for `Checkout` / `CustomerPortal` / `Webhooks` route handlers; `@polar-sh/sdk` + `lib/polar.ts` already present). Do not assume the API without re-verifying.
- Checkout + customer portal: standalone route handlers using the confirmed Polar adapter/SDK. Pass the Polar customer (external id = `clerkId` or stored `polarCustomerId`).
- New `src/app/api/webhook/polar/route.ts`: validate `POLAR_WEBHOOK_SECRET`, then run the **exact handlers currently in `auth.ts` (~134–253)** — `onSubscriptionCreated/Active/Canceled/Revoked` set `user.plan`, `subscriptionId`, `subscriptionEndsAt`; `getPlanFromProductId` moves with them. Upgrade/cancel emails stay.
- Point the upgrade buttons in `components/pricing.tsx` at the new checkout route.
- **Verify (Polar sandbox):** a test purchase flips `plan` to `pro`/`business`; cancel/revoke reverts to `free`; the upgraded + cancelled emails still send.

## Phase 6 — Migrate existing users

**Hash format verified 2026-05-27** (`node_modules/better-auth/dist/crypto/password.mjs`):
- Better Auth uses scrypt (`@noble/hashes`), params **N=16384, r=16, p=1, dkLen=64**, password **NFKC-normalized**, salt = a 16-byte **hex string** fed to scrypt as-is. Stored format: `{saltHex}:{keyHex}` (32-char salt hex + `:` + 128-char key hex).
- Clerk supports `scrypt_werkzeug`, and Werkzeug's format embeds params and supports non-default `r`, so Better Auth's hashes can be reformatted into it.

**Migration recipe (credential / password users):**
1. Export `email` + the stored `password` hash from the `account` table (provider `credential`).
2. For each, split on `:` → `saltHex`, `keyHex`. Reformat to the Werkzeug digest:
   `password_digest = "scrypt:16384:16:1$" + saltHex + "$" + keyHex`
3. Create the Clerk user via the Backend API with `password_digest` + `password_hasher: 'scrypt_werkzeug'`.

**Remaining empirical gate (do this before the bulk run — requires the Clerk app from Phase 0):**
- Import ONE known test credential (known plaintext) using the recipe above, then attempt sign-in via Clerk. If it succeeds, the format is confirmed and the bulk import is safe.

**Known fallback cases (degrade to reset-password for the affected subset only):**
- **Non-ASCII passwords:** Better Auth NFKC-normalizes; Werkzeug does not. ASCII passwords are unaffected; non-ASCII ones may not match → those users reset.
- **If the gate test fails** (e.g. Clerk's werkzeug verifier rejects `r=16` or assumes a different `dkLen`): fall back to pre-create-by-email + password-reset-on-first-login for all credential users.
- **OAuth users:** unaffected in every case — Clerk links them by verified email on next sign-in.

- Backfill `clerkId` onto existing `user` rows by matching email.
- **Verify:** a migrated account signs in (old password where the gate passed, else reset flow) and its links/plan/credits are intact.

## Phase 7 — Cleanup

- Delete `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/app/api/auth/[...all]/route.ts`.
- `bun remove better-auth @polar-sh/better-auth`; remove `BETTER_AUTH_*` from `env.mjs`.
- Drop `session` / `account` / `verification` tables via a Drizzle migration — **destructive; only after migration is confirmed and a DB backup exists. Confirm with the user before running.**
- **Verify:** `bun run typecheck` + `bun run lint` clean; full smoke test (sign-up, OAuth, profile edit, upgrade, sign-out).

---

## Top risks

1. **Middleware composition (Phase 1):** the auth guard must not shadow the public profile rewrites. Mitigation: rewrites run and return first, auth guard last.
2. **Polar customer ↔ user linking:** Better Auth did `createCustomerOnSignUp` for free; that's now the Clerk webhook's job. A missed/failed webhook = no Polar customer. Mitigation: idempotent upsert + retry-safe handler.
3. **Password hash compatibility (Phase 6):** decides whether decision #3 (seamless import) actually holds. Verify before relying on it; reset-password is the documented fallback.
4. **Dual sources of truth during cutover:** keep Better Auth fully live until Phase 6 verifies, so rollback is always possible.

## Rollback

Each phase is independently revertable until Phase 7. Until Better Auth is deleted, reverting the `proxy.ts` + `ClerkProvider` + tRPC-context changes restores the working Better Auth flow. Do not run the destructive table drop (Phase 7) without a backup.

## Skills to load at execution time

- `clerk-setup` — initial install specifics (Phase 0).
- `clerk-custom-ui` — custom sign-in/up flows with hooks (Phase 2).
- `clerk-webhooks` — svix verification + user sync (Phase 4).
