# Build Plan: hyfin-bio on Convex + Clerk (greenfield)

**Date:** 2026-05-27
**Supersedes:** `2026-05-27-clerk-migration.md` (which assumed Postgres stays).
**Context:** `openbio-hyfin` is a greenfield stand-up of a rebranded OpenBio fork — no provisioned backends, no users, never deployed. Because it's greenfield, we go straight to the destination stack instead of building on Postgres and migrating later.
**Stack decision:** **Clerk** (auth) + **Convex** (database + backend functions), the blessed `ConvexProviderWithClerk` pairing. Keep Next.js 16 App Router, the React frontend, Tailwind/shadcn, Polar (billing), Resend (email), Vercel Blob (uploads), AI SDK (via Vercel AI Gateway).
**Status:** Planned — not started.

## What survives vs what gets rewritten

- **Survives (backend-agnostic):** `components/*` (bento system, ui, dashboard, forms, emails), pages under `app/*`, `lib/themes.ts`, `lib/utils.ts`, styling, the redesigned profile-creation UI, OG image route.
- **Rewritten:** `server/api/*` (tRPC routers → Convex functions), `server/db/*` (Drizzle schema → `convex/schema.ts`), the proxy custom-domain SQL lookup (→ Convex query), and component data-fetching (`useTRPC`/tRPC hooks → Convex `useQuery`/`useMutation`).
- **Removed:** Better Auth, Drizzle/Neon, tRPC, Upstash Redis *caching* (Convex queries are reactive — no manual cache needed).
- **Already done (reusable):** `<ClerkProvider>` in `app/layout.tsx`, `clerkMiddleware` in `proxy.ts` — Clerk's frontend/edge layer is identical under Convex.

## Target architecture

- **Auth:** Clerk issues JWTs; Convex validates them via `convex/auth.config.ts` (Clerk JWT template named `convex`). In Convex functions, `ctx.auth.getUserIdentity()` gives the Clerk identity (`subject` = Clerk userId).
- **Providers:** `<ClerkProvider>` → `<ConvexProviderWithClerk client={convex} useAuth={useAuth}>` wraps the app (replaces the tRPC provider).
- **Data:** Convex tables replace the 8 Drizzle tables. `session`/`account`/`verification` are dropped (Clerk owns identity).
- **Functions:** Convex queries/mutations replace tRPC `profileLink` + `user` routers; Convex actions (`"use node"`) replace the `ai` router (external AI calls) and any external fetches.
- **Secrets:** server-side secrets live in Convex's env store (`npx convex env set`); `NEXT_PUBLIC_CONVEX_URL` + Clerk publishable key live in `.env` for the client.

## Convex schema sketch (`convex/schema.ts`)

- `users` — `clerkId` (indexed, unique), `email`, `name`, `image`, `plan` ('free'|'pro'|'business'), `polarCustomerId`, `subscriptionId`, `subscriptionEndsAt`, `aiCredits`, `aiCreditsResetAt`.
- `links` — `slug` (indexed, unique), `userId` (ref users, indexed), `name`, `bio`, `image`, `bento` (array), `customDomain` (indexed), `theme`, `accentColor`, `darkMode`, `customFooter`, `isPublic`.
- `linkViews` — `linkId` (indexed), `at`, geo/device fields.
- `linkClicks` — `linkId` (indexed), `bentoId`, `at`.
- `emailSubscribers` — `linkId` (indexed), `email`.
- Reuse the Zod bento shapes in `src/types.ts` for validation at the function boundary.

---

## Phases

### Phase 1 — Convex + Clerk foundation (validate the pairing early)
- `bun add convex`; run `npx convex dev` (interactive — creates the deployment + `convex/` dir). **Requires your Convex login (handoff).**
- Create a Clerk **JWT template named `convex`**; add `convex/auth.config.ts` pointing at the Clerk issuer domain.
- Swap providers: wrap app in `<ConvexProviderWithClerk>` (inside `<ClerkProvider>`); remove the Better Auth client provider path. Keep `clerkMiddleware` in `proxy.ts`.
- Add a trivial Convex query gated on `ctx.auth.getUserIdentity()` and call it from a page to prove auth flows end-to-end.
- **Verify:** an authenticated request reaches a Convex function and sees the Clerk identity.

### Phase 2 — Schema + user sync
- Write `convex/schema.ts` (tables above).
- User sync via a **Clerk webhook → Convex HTTP action** (`convex/http.ts`) that upserts the `users` row on `user.created`/`updated`/`deleted`. (Polar customer creation is added in Phase 7.)
- **Verify:** a new Clerk sign-up creates exactly one `users` document.

### Phase 3 — Auth UI (custom, Clerk hooks)
- Carry over from the superseded plan: custom `sign-in`/`sign-up`/`reset-password` pages on `useSignIn`/`useSignUp` (+ SSO callback route). Load `clerk-custom-ui` skill.
- **Verify:** email/password + GitHub/Google sign-in, verification, reset all work.

### Phase 4 — Core data functions + frontend wiring
- `convex/links.ts` (get by slug, by user, public list for `/explore`, create/update/updateBento/claim) and `convex/users.ts` (current user, email prefs).
- Swap component data-fetching from tRPC hooks to Convex `useQuery`/`useMutation`; server reads via `fetchQuery`/`preloadQuery`.
- **Verify:** profile page, dashboard, explore, create-link all read/write through Convex.

### Phase 5 — Analytics
- `linkViews`/`linkClicks` mutations (called from the public profile render / a route handler) + dashboard aggregation queries.
- **Verify:** a profile visit + bento click increments counts shown in the dashboard.

### Phase 6 — AI features
- `convex/ai.ts` Node actions for `generateBio`/`buildProfile`/`generateNote` using the AI SDK + Vercel AI Gateway; credit consumption as mutations against `users.aiCredits` (monthly reset logic ported from `ai-credits.ts`).
- Set `AI_GATEWAY_API_KEY` in Convex env.
- **Verify:** generation works and decrements credits; free plan blocked.

### Phase 7 — Billing (Polar, standalone)
- Polar checkout + customer-portal route handlers (Polar SDK). Polar webhook route → Convex mutation sets `users.plan` etc. Clerk `user.created` webhook also creates the Polar customer.
- **Verify (sandbox):** purchase flips plan; cancel reverts; upgrade/cancel emails send.

### Phase 8 — Proxy + cleanup
- Replace the proxy custom-domain SQL lookup with a Convex query via `ConvexHttpClient` (`NEXT_PUBLIC_CONVEX_URL`).
- Swap the `proxy.ts` auth guard to Clerk `auth.protect()` for `/app` + `/create-link` (no more Better Auth cookie).
- Remove: `better-auth`, `@polar-sh/better-auth`, Drizzle/Neon, tRPC packages, Upstash *caching*; delete `lib/auth.ts`, `lib/auth-client.ts`, `server/db/*`, `server/api/*`, `api/auth/[...all]`, `api/trpc`. Clean `env.mjs`.
- **Verify:** `bun run typecheck` + `bun run lint` clean; full smoke test.

### Phase 9 — Deploy
- `npx convex deploy` (production deployment); create the **`hyfin-bio` Vercel project**; set Convex prod env + Clerk production instance; configure domains.
- **Verify:** production sign-in + profile flow works.

---

## Open decisions (recommended defaults, confirm before the relevant phase)

1. **Rate limiting** (was Upstash on subscribe/external-fetch tRPC procedures): use the **Convex rate-limiter component** for consistency. *(Alt: keep Upstash in route handlers.)*
2. **File storage** (uploads): **keep Vercel Blob** (less rewrite). *(Alt: Convex file storage.)*
3. **Email** (Resend): **keep as Next.js server actions / route calls** initially. *(Alt: move sends into Convex actions.)*
4. **User sync**: **Clerk webhook → Convex** (robust; needed for Polar customer creation). *(Alt: lazy store-on-first-authenticated-call.)*

## Risks
1. **Scope** — this rewrites the entire data/API layer; sequence strictly by phase and keep the app booting per phase where possible.
2. **Convex + Clerk JWT template** — the `convex` JWT template + `auth.config.ts` issuer must match exactly, or `getUserIdentity()` returns null. Validate in Phase 1 before building on it.
3. **Edge proxy → Convex** — the custom-domain lookup adds a Convex round-trip at the edge; measure latency, cache if needed.
4. **Analytics write volume** — model `linkViews`/`linkClicks` with appropriate indexes; consider aggregation patterns if volume is high.

## Handoffs (need you)
- **Convex login** for `npx convex dev` (Phase 1).
- **Clerk JWT template `convex`** created in the Clerk dashboard (Phase 1).
- Polar org + products, Resend domain, OAuth apps — as their phases arrive.
