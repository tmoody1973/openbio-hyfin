# Station Widgets + Retro Theme — Design

**Date:** 2026-05-28
**Status:** Design validated (brainstorming) — ready for implementation plan
**Repo:** `openbio-hyfin` (the link-in-bio / microsite builder)
**Reference (not a dependency target):** `rm-playlist-v2` monorepo — the separate Radio Milwaukee playlist app. Its `apps/embed` widgets and Convex queries are the *design reference* and the *data source* for these cards. We do not modify that repo.

---

## Goal

Add two new bento card types to openbio microsites, fed live by the rm-playlist-v2
backend, plus a selectable neo-brutalist "Retro" theme (RetroUI-inspired):

1. **Now Playing** — the track currently on air for a chosen station, live-updating.
2. **Artists coming to town ("Touring")** — rotation artists who have upcoming local
   shows (the signature plays × events cross-reference).

Both must remain fully **draggable** within the existing bento grid; the retro theme
restyles cards without touching drag/sizing behavior.

---

## Section 1 — Scope & layering

**Decision: Option 2** — add a *selectable* "retro" theme (opt-in per profile, like the
10+ existing themes), plus the two new cards. Not a full UI replacement (option 3).

Three independent layers — we touch only two:

| Layer | File(s) | Change |
|---|---|---|
| Grid engine (drag/position/breakpoints) | `src/app/[link]/_components/bento-layout.tsx` (`react-grid-layout`) | **Untouched** |
| Card visuals (per-type render) | `src/components/bento/card.tsx` + `bento/*.tsx` | **Add** 2 cards |
| Theme/skin (color + structural tokens) | `src/lib/themes.ts` + `src/styles/globals.css` | **Add** retro theme + structural tokens |

**Verified:** `bento-layout.tsx` is the *only* consumer of `react-grid-layout` and is
visual-agnostic. `card.tsx` is a pure dispatcher with no grid logic. Cards are currently
draggable (owner-only; `isDraggable={profileLink?.isOwner && !preview}`) but **not**
drag-resizable (`isResizable={false}`) — sizing is config-driven via `sizes.ts`. RetroUI
styling lives entirely in the visual + theme layers, so drag/sizing are unaffected.

**Neo-brutalism, concretely:** thick border (`border-3/4`), hard offset drop-shadow (no
blur, e.g. `4px 4px 0 #000`), near-zero radius, flat saturated blocks, bold type.

---

## Section 2 — The two new cards (data shape + station identity)

Two new entries in the `BentoSchema` discriminated union (`src/types.ts`), rendered
through `card.tsx` like every other card:

```ts
// now-playing — live current track for one station
{ type: 'now-playing', station: 'hyfin'|'88nine'|'414music'|'rhythmlab', ...base }
// touring — "artists we play, coming to town"
{ type: 'touring', station?: <same enum>, limit?: number, ...base }
```

**Station identity → per-card config field** (not a global/profile setting):
- Matches openbio's existing config-driven card pattern (every card carries its own config).
- Lets one page show more than one station if ever needed.
- Avoids inventing a profile-level "station" concept mid Clerk/Convex migration.
- `now-playing` **requires** a station (single track). `touring` makes it **optional** —
  omitted = org-wide rotation; set = filter returned matches whose `stationIds` include it.

**Backing queries (already public on `precise-fish-444`):**
- `plays.currentByStation({ stationSlug })` → `PublicPlay | null` (station-scoped, reactive).
- `events.upcomingFromRotation({ orgSlug })` → array, **org-wide** (each match carries
  `stationIds`, so station filtering is post-hoc, not a query arg).

**Cross-app data path:** this data lives in a *different* Convex deployment than openbio's.
openbio gets a **second, read-only Convex client** pointed at rm-playlist's URL (new env
`NEXT_PUBLIC_RM_PLAYLIST_CONVEX_URL`). Queries are already public — `apps/embed` calls them
from arbitrary partner origins — so **zero changes in rm-playlist**. Now-playing uses a
live subscription (mirrors `apps/embed/src/use-current-play.ts`); touring fetches per load.

---

## Section 3 — The retro theme

**Finding:** openbio's `ThemePreset` carries **only color tokens** (light + dark). There is
no token for border-width, shadow, or radius — but those are exactly what define
neo-brutalism. A color-only preset cannot express "retro."

**Decision: extend the theme schema with optional structural tokens** (rather than
special-casing retro in component code):

```ts
type ThemePreset = {
  name; label; pro;
  colors: { light; dark };
  surface?: {                    // NEW, optional → existing themes unaffected
    radius: string;              // '0px' retro vs '0.75rem' default
    borderWidth: string;         // '3px' retro vs '1px'
    shadow: string;              // '4px 4px 0 #000' retro vs soft/none
    font?: string;               // optional display font
  };
};
```

Existing themes omit `surface` → a default object reproduces today's exact look, so
**nothing changes for any current theme**. The `retro` preset sets brutalist values + a
punchy flat palette. The renderer emits these as CSS vars (`--radius`,
`--card-border-width`, `--card-shadow`) on the same wrapper that already injects color
vars; card surfaces consume them via Tailwind arbitrary values / globals.css.

**Why schema-extend over component special-casing:** a theme should describe a *complete*
look, not just hue. Keeps "retro" first-class and swappable; lets future themes tune shape
too; avoids scattering `if (theme === 'retro')` through components.

**Scope guard (YAGNI):** v1 = one shared card shape per theme. Per-card varied block colors
(the multi-color RetroUI grid look) is **deferred** — single accent + hard border/shadow
reads as neo-brutalist already.

---

## Section 4 — Build sequence, risks, testing

**Build order (each independently shippable):**

1. **Cross-deployment data client** — add `NEXT_PUBLIC_RM_PLAYLIST_CONVEX_URL` to
   `env.mjs`; create a read-only Convex client pointed at rm-playlist. Wrap *only* the new
   cards in a scoped `ConvexProvider client={rmClient}` so it never clashes with openbio's
   own provider.
2. **Card types + editor** — extend `BentoSchema` (`now-playing`, `touring`) in `types.ts`;
   add to `card.tsx` dispatcher, the add-card menu, and config forms (station dropdown +
   touring limit).
3. **Card components** — `NowPlaying` (client, live subscription) and `Touring` (one-shot
   fetch). Visuals ported from rm-playlist's embed variants as reference.
4. **Retro theme** — extend `ThemePreset` with optional `surface` + a look-preserving
   default; add the `retro` preset; emit structural CSS vars in renderer + globals.css;
   expose in the theme picker.

**Risks:**
- **No generated types for rm-playlist in openbio.** Can't import its `_generated/api` →
  call queries via `makeFunctionReference("plays:currentByStation")` and **zod-validate the
  returns at the boundary** (external data = untrusted).
- **rm-playlist is a *dev* deployment** (`dev:precise-fish-444`). Pointing openbio prod at
  it is fragile → **open item: need rm-playlist's prod deployment URL before openbio prod.**
- **Theme regression** — the `surface` default must reproduce current CSS exactly; verify a
  non-retro theme renders identical before/after.
- **Migration in flight** — base work on the current branch state; these cards read a
  *different* deployment and don't depend on openbio's auth, so collision risk is low.

**Testing (no test runner — repo verifies via typecheck/lint/dev server):**
- `bun run typecheck` + `bun run lint` per step.
- Seed a profile with both cards; load in dev server; **screenshot and read the PNG** to
  verify visually (never assert blind).
- Toggle retro vs. another theme on a test profile — confirm cards restyle AND the other
  theme renders unchanged.

---

## Open items (decide before prod)

1. rm-playlist **production** Convex deployment URL (current is dev `precise-fish-444`).
2. Whether the card station enum should be all 4 stations or just the microsite stations
   (`hyfin`, `88nine`, `rhythmlab` — `414music` has no microsite in rm-playlist's CMS).
3. Per-card multi-color block styling (deferred enhancement).
