# Station Widgets + Retro Theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add two Radio-Milwaukee-fed bento cards (live **Now Playing** + **Artists coming to town / Touring**) to openbio microsites, plus a selectable neo-brutalist **Retro** theme.

**Architecture:** Two new entries in the `BentoSchema` union render through the existing `card.tsx` dispatcher and the existing `react-grid-layout` engine (untouched — drag/sizing unchanged). The cards read a *second, read-only* Convex client pointed at the separate rm-playlist-v2 deployment (`precise-fish-444`); its queries are already public, so no changes are needed in that repo. The Retro theme extends `ThemePreset` with optional structural tokens (radius / border-width / shadow) and a `[data-theme='retro']` cascade so it restyles all cards without rewriting them.

**Tech Stack:** Next.js 16 / React, TypeScript (strict), Bun (`bun test` for pure-logic units — no other test runner exists), Convex (`convex/react`, `makeFunctionReference`), Zod (boundary validation), Tailwind v4, Biome/Ultracite.

**Design doc:** `docs/plans/2026-05-28-station-widgets-retro-theme-design.md`

**Conventions reminder:** `bun` for everything. Verify each task with `bun run typecheck` and `bunx biome check --write <files>`. Quote `[bracket]` paths in shell (zsh globs them).

---

## File Structure

**Create:**
- `src/lib/rm-playlist.ts` — env-keyed singleton read-only Convex client for the rm-playlist deployment + `makeFunctionReference` query refs + Zod boundary schemas/parsers.
- `src/lib/rm-playlist.test.ts` — `bun test` units for the boundary parsers.
- `src/components/bento/rm-playlist-provider.tsx` — scoped `ConvexProvider` wrapping the new cards with the rm client.
- `src/components/bento/now-playing.tsx` — live Now Playing card.
- `src/components/bento/touring.tsx` — org-wide Touring card.
- `src/lib/themes.test.ts` — `bun test` units for the theme surface-token default.

**Modify:**
- `src/env.mjs` — add `NEXT_PUBLIC_RM_PLAYLIST_CONVEX_URL`.
- `src/types.ts` — add `NowPlayingBentoSchema`, `TouringBentoSchema`, extend `BentoSchema`.
- `src/components/bento/card.tsx` — dispatch the two new types (dynamic, `ssr:false`).
- `src/app/[link]/_components/action-bar.tsx` — add-card menu entries.
- `src/lib/themes.ts` — `surface` field on `ThemePreset`, `getThemeSurface()` helper, `retro` preset.
- `src/app/[link]/_components/theme-wrapper.tsx` — emit `data-theme` + surface CSS vars.
- `src/styles/globals.css` — `[data-theme='retro']` cascade block.

---

## Task 0: rm-playlist Convex client + provider

**Files:**
- Modify: `src/env.mjs`
- Create: `src/lib/rm-playlist.ts`
- Create: `src/components/bento/rm-playlist-provider.tsx`

- [ ] **Step 1: Add the env var.** In `src/env.mjs`, in the `client` object (next to `NEXT_PUBLIC_CONVEX_URL` at ~line 37) add:

```js
    NEXT_PUBLIC_RM_PLAYLIST_CONVEX_URL: z.string().url(),
```

In the `runtimeEnv` object (~line 48) add:

```js
    NEXT_PUBLIC_RM_PLAYLIST_CONVEX_URL:
      process.env.NEXT_PUBLIC_RM_PLAYLIST_CONVEX_URL,
```

- [ ] **Step 2: Add the value to `.env.local`** (dev deployment for now — see plan open items):

```bash
echo 'NEXT_PUBLIC_RM_PLAYLIST_CONVEX_URL=https://precise-fish-444.convex.cloud' >> .env.local
```

- [ ] **Step 3: Create the client + query refs** `src/lib/rm-playlist.ts`:

```ts
import { env } from '@/env.mjs';
import { ConvexReactClient } from 'convex/react';
import { makeFunctionReference } from 'convex/server';

/** Radio Milwaukee org slug — rm-playlist events queries are org-keyed. */
export const RM_ORG_SLUG = 'radiomilwaukee';

/** Stations the rm-playlist backend accepts. */
export const RM_STATIONS = ['hyfin', '88nine', '414music', 'rhythmlab'] as const;
export type RmStationSlug = (typeof RM_STATIONS)[number];

export const RM_STATION_LABEL: Record<RmStationSlug, string> = {
  hyfin: 'HYFIN',
  '88nine': '88Nine',
  '414music': '414 Music',
  rhythmlab: 'Rhythm Lab',
};

/**
 * Lazy singleton read-only client for the SEPARATE rm-playlist-v2 Convex
 * deployment. Distinct from openbio's own Convex client. Browser-only;
 * instantiated on first use inside client components.
 */
let rmClient: ConvexReactClient | null = null;
export function getRmPlaylistClient(): ConvexReactClient {
  if (rmClient === null) {
    rmClient = new ConvexReactClient(env.NEXT_PUBLIC_RM_PLAYLIST_CONVEX_URL);
  }
  return rmClient;
}

/**
 * Untyped references to rm-playlist's public queries — openbio cannot import
 * that repo's generated `api`, so we reference by "module:function" path and
 * validate the returned data with Zod at the boundary (see parsers below).
 */
export const rmQueries = {
  currentByStation: makeFunctionReference<'query'>('plays:currentByStation'),
  upcomingFromRotation: makeFunctionReference<'query'>(
    'events:upcomingFromRotation'
  ),
} as const;
```

- [ ] **Step 4: Create the scoped provider** `src/components/bento/rm-playlist-provider.tsx`:

```tsx
'use client';

import { getRmPlaylistClient } from '@/lib/rm-playlist';
import { ConvexProvider } from 'convex/react';
import type { ReactNode } from 'react';

/**
 * Overrides the Convex client for its subtree so `useQuery` inside the
 * now-playing / touring cards talks to the rm-playlist deployment instead
 * of openbio's own. Nests safely inside openbio's ConvexProviderWithClerk.
 */
export function RmPlaylistProvider({ children }: { children: ReactNode }) {
  return <ConvexProvider client={getRmPlaylistClient()}>{children}</ConvexProvider>;
}
```

- [ ] **Step 5: Verify typecheck.** Run: `bun run typecheck`
Expected: PASS (no errors).

- [ ] **Step 6: Commit.**

```bash
git add src/env.mjs src/lib/rm-playlist.ts src/components/bento/rm-playlist-provider.tsx
git commit -m "feat: add read-only rm-playlist convex client + scoped provider"
```

---

## Task 1: Boundary Zod schemas + parsers (TDD)

**Files:**
- Modify: `src/lib/rm-playlist.ts`
- Test: `src/lib/rm-playlist.test.ts`

Only the fields the cards actually render are validated; unknown extra fields are ignored (external data is a system boundary — never trust shape).

- [ ] **Step 1: Write the failing test** `src/lib/rm-playlist.test.ts`:

```ts
import { expect, test } from 'bun:test';
import { parseCurrentPlay, parseTouringMatches } from './rm-playlist';

test('parseCurrentPlay extracts the fields the card renders', () => {
  const raw = {
    _id: 'abc',
    artist: 'Sault',
    title: 'Wildfires',
    album: 'Untitled',
    artworkUrl: 'https://img/x.jpg',
    playedAt: 1_700_000_000_000,
    extraIgnored: true,
  };
  expect(parseCurrentPlay(raw)).toEqual({
    artist: 'Sault',
    title: 'Wildfires',
    album: 'Untitled',
    artworkUrl: 'https://img/x.jpg',
  });
});

test('parseCurrentPlay returns null for null/garbage', () => {
  expect(parseCurrentPlay(null)).toBeNull();
  expect(parseCurrentPlay({ artist: 123 })).toBeNull();
});

test('parseTouringMatches keeps valid rows and drops invalid ones', () => {
  const raw = [
    {
      eventId: 'e1',
      artistName: 'Flying Lotus',
      venueName: 'The Pabst',
      city: 'Milwaukee',
      startsAtMs: 1_800_000_000_000,
      dateOnly: false,
      ticketUrl: 'https://t/x',
      imageUrl: null,
    },
    { eventId: 'e2' }, // missing required fields → dropped
  ];
  const out = parseTouringMatches(raw);
  expect(out).toHaveLength(1);
  expect(out[0]?.artistName).toBe('Flying Lotus');
});

test('parseTouringMatches returns [] for non-arrays', () => {
  expect(parseTouringMatches(null)).toEqual([]);
  expect(parseTouringMatches({})).toEqual([]);
});
```

- [ ] **Step 2: Run to verify it fails.** Run: `bun test src/lib/rm-playlist.test.ts`
Expected: FAIL — `parseCurrentPlay`/`parseTouringMatches` not exported.

- [ ] **Step 3: Implement parsers.** Append to `src/lib/rm-playlist.ts`:

```ts
import { z } from 'zod';

const currentPlaySchema = z.object({
  artist: z.string(),
  title: z.string(),
  album: z.string().nullish().transform((v) => v ?? null),
  artworkUrl: z.string().nullish().transform((v) => v ?? null),
});
export type RmCurrentPlay = z.infer<typeof currentPlaySchema>;

/** Validate `plays.currentByStation` output. Returns null when loading-empty or malformed. */
export function parseCurrentPlay(raw: unknown): RmCurrentPlay | null {
  if (raw === null || raw === undefined) {
    return null;
  }
  const r = currentPlaySchema.safeParse(raw);
  return r.success ? r.data : null;
}

const touringMatchSchema = z.object({
  eventId: z.string(),
  artistName: z.string(),
  venueName: z.string(),
  city: z.string(),
  startsAtMs: z.number(),
  dateOnly: z.boolean(),
  ticketUrl: z.string().nullish().transform((v) => v ?? null),
  imageUrl: z.string().nullish().transform((v) => v ?? null),
});
export type RmTouringMatch = z.infer<typeof touringMatchSchema>;

/** Validate `events.upcomingFromRotation` output; drop malformed rows. */
export function parseTouringMatches(raw: unknown): RmTouringMatch[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const out: RmTouringMatch[] = [];
  for (const row of raw) {
    const r = touringMatchSchema.safeParse(row);
    if (r.success) {
      out.push(r.data);
    }
  }
  return out;
}
```

- [ ] **Step 4: Run to verify it passes.** Run: `bun test src/lib/rm-playlist.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit.**

```bash
git add src/lib/rm-playlist.ts src/lib/rm-playlist.test.ts
git commit -m "feat: add zod boundary parsers for rm-playlist query data"
```

---

## Task 2: Extend BentoSchema with now-playing + touring

**Files:**
- Modify: `src/types.ts`

Note: `touring` carries only `limit` in v1 — per-station filtering is deferred (the query returns Convex station `_id`s, not slugs, so slug-based filtering needs a mapping we don't build yet). `now-playing` requires a `station`.

- [ ] **Step 1: Add the two schemas.** In `src/types.ts`, after `ViewsBentoSchema` (line ~156) add:

```ts
export const NowPlayingBentoSchema = z.object({
  id: z.string(),
  type: z.literal('now-playing'),

  station: z.enum(['hyfin', '88nine', '414music', 'rhythmlab']),

  size: SizeSchema,
  position: PositionSchema,
});

export const TouringBentoSchema = z.object({
  id: z.string(),
  type: z.literal('touring'),

  limit: z.number().int().positive().max(20).optional(),

  size: SizeSchema,
  position: PositionSchema,
});
```

- [ ] **Step 2: Add both to the union.** Replace the `BentoSchema` chain (line ~158) tail so it ends:

```ts
  .or(CalendarBentoSchema)
  .or(ViewsBentoSchema)
  .or(NowPlayingBentoSchema)
  .or(TouringBentoSchema);
```

- [ ] **Step 3: Verify typecheck.** Run: `bun run typecheck`
Expected: PASS. (`card.tsx`'s `return null` fallback covers the new union members until Task 4 adds dispatch — no exhaustiveness error because it isn't a discriminated switch.)

- [ ] **Step 4: Commit.**

```bash
git add src/types.ts
git commit -m "feat: add now-playing + touring bento card schemas"
```

---

## Task 3: Now Playing card component

**Files:**
- Create: `src/components/bento/now-playing.tsx`

Renders inside `RmPlaylistProvider` so `useQuery` hits rm-playlist. Three states mirror Convex: `undefined` loading → skeleton, `null` no track → idle, value → track.

- [ ] **Step 1: Create the component** `src/components/bento/now-playing.tsx`:

```tsx
'use client';

import CardOverlay from '@/components/bento/overlay';
import { RmPlaylistProvider } from '@/components/bento/rm-playlist-provider';
import {
  parseCurrentPlay,
  RM_STATION_LABEL,
  rmQueries,
} from '@/lib/rm-playlist';
import { cn } from '@/lib/utils';
import type { NowPlayingBentoSchema } from '@/types';
import { useQuery } from 'convex/react';
import { Radio } from 'lucide-react';
import Image from 'next/image';
import type * as z from 'zod';

type BentoData = z.infer<typeof NowPlayingBentoSchema>;

export const NOW_PLAYING_CARD_SIZES = ['2x2', '4x2'] as const;

function NowPlayingInner({ station }: { station: BentoData['station'] }) {
  const raw = useQuery(rmQueries.currentByStation, { stationSlug: station });
  const play = parseCurrentPlay(raw);
  const loading = raw === undefined;

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
        </span>
        <p className="font-semibold text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          On air · {RM_STATION_LABEL[station]}
        </p>
      </div>

      {loading && (
        <div className="flex flex-1 items-center gap-3">
          <div className="h-14 w-14 shrink-0 animate-pulse rounded-lg bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          </div>
        </div>
      )}

      {!loading && play === null && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <Radio className="h-7 w-7 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">Nothing playing right now</p>
        </div>
      )}

      {!loading && play !== null && (
        <div className="flex flex-1 items-center gap-3">
          {play.artworkUrl ? (
            <Image
              src={play.artworkUrl}
              alt={play.title}
              width={56}
              height={56}
              className="h-14 w-14 shrink-0 rounded-lg border border-border object-cover"
              unoptimized
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
              <Radio className="h-6 w-6 text-muted-foreground" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-sm leading-tight">{play.title}</p>
            <p className="truncate text-muted-foreground text-xs">{play.artist}</p>
            {play.album && (
              <p className="truncate text-[11px] text-muted-foreground/70">{play.album}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function NowPlayingCard({
  bento,
  editable,
}: {
  bento: BentoData;
  editable?: boolean;
}) {
  return (
    <div
      className={cn(
        'group relative z-0 h-full w-full select-none rounded-2xl border border-border bg-card shadow-sm',
        editable && 'md:cursor-move'
      )}
    >
      {editable && <CardOverlay bento={bento} allowedSizes={NOW_PLAYING_CARD_SIZES} />}
      <RmPlaylistProvider>
        <NowPlayingInner station={bento.station} />
      </RmPlaylistProvider>
    </div>
  );
}
```

- [ ] **Step 2: Verify typecheck + lint.** Run: `bun run typecheck && bunx biome check --write src/components/bento/now-playing.tsx`
Expected: PASS. (If `CardOverlay`'s `allowedSizes` prop type rejects the `as const` tuple, widen with `allowedSizes={[...NOW_PLAYING_CARD_SIZES]}` — confirm against `src/components/bento/overlay/index.tsx`.)

- [ ] **Step 3: Commit.**

```bash
git add src/components/bento/now-playing.tsx
git commit -m "feat: add live now-playing bento card"
```

---

## Task 4: Touring card + dispatcher + add-card menu

**Files:**
- Create: `src/components/bento/touring.tsx`
- Modify: `src/components/bento/card.tsx`
- Modify: `src/app/[link]/_components/action-bar.tsx`

- [ ] **Step 1: Create the touring card** `src/components/bento/touring.tsx`:

```tsx
'use client';

import CardOverlay from '@/components/bento/overlay';
import { RmPlaylistProvider } from '@/components/bento/rm-playlist-provider';
import { parseTouringMatches, RM_ORG_SLUG, rmQueries } from '@/lib/rm-playlist';
import { cn } from '@/lib/utils';
import type { TouringBentoSchema } from '@/types';
import { useQuery } from 'convex/react';
import { Ticket } from 'lucide-react';
import type * as z from 'zod';

type BentoData = z.infer<typeof TouringBentoSchema>;

export const TOURING_CARD_SIZES = ['2x4', '4x2', '4x4'] as const;

function formatEventDate(ms: number, dateOnly: boolean): string {
  const d = new Date(ms);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(dateOnly ? {} : { hour: 'numeric', minute: '2-digit' }),
  });
}

function TouringInner({ limit }: { limit: number }) {
  const raw = useQuery(rmQueries.upcomingFromRotation, {
    orgSlug: RM_ORG_SLUG,
    limit,
  });
  const loading = raw === undefined;
  const matches = parseTouringMatches(raw);

  return (
    <div className="flex h-full w-full flex-col gap-3 overflow-hidden p-4">
      <p className="font-semibold text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        Artists we play, coming to town
      </p>

      {loading && (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      )}

      {!loading && matches.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <Ticket className="h-7 w-7 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">No upcoming shows yet</p>
        </div>
      )}

      {!loading && matches.length > 0 && (
        <ul className="flex flex-col gap-2 overflow-y-auto">
          {matches.map((m) => {
            const row = (
              <div className="flex flex-col gap-0.5 rounded-lg border border-border bg-background/40 p-2.5">
                <p className="truncate font-semibold text-sm leading-tight">{m.artistName}</p>
                <p className="truncate text-muted-foreground text-xs">
                  {formatEventDate(m.startsAtMs, m.dateOnly)} · {m.venueName}, {m.city}
                </p>
              </div>
            );
            return (
              <li key={m.eventId}>
                {m.ticketUrl ? (
                  <a href={m.ticketUrl} target="_blank" rel="noreferrer">
                    {row}
                  </a>
                ) : (
                  row
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function TouringCard({
  bento,
  editable,
}: {
  bento: BentoData;
  editable?: boolean;
}) {
  return (
    <div
      className={cn(
        'group relative z-0 h-full w-full select-none rounded-2xl border border-border bg-card shadow-sm',
        editable && 'md:cursor-move'
      )}
    >
      {editable && <CardOverlay bento={bento} allowedSizes={TOURING_CARD_SIZES} />}
      <RmPlaylistProvider>
        <TouringInner limit={bento.limit ?? 6} />
      </RmPlaylistProvider>
    </div>
  );
}
```

- [ ] **Step 2: Wire the dispatcher.** In `src/components/bento/card.tsx`, add to the dynamic-import block (after the `TwitterCard` line ~17):

```ts
const NowPlayingCard = dynamic(() => import('./now-playing'), { ssr: false });
const TouringCard = dynamic(() => import('./touring'), { ssr: false });
```

Then, just before the final `return null;`, add:

```tsx
  if (bento.type === 'now-playing') {
    return <NowPlayingCard bento={bento} editable={editable} />;
  }

  if (bento.type === 'touring') {
    return <TouringCard bento={bento} editable={editable} />;
  }
```

- [ ] **Step 3: Add the menu entries.** In `src/app/[link]/_components/action-bar.tsx`, add `Radio` and `Ticket` to the `lucide-react` import. Inside the `PopoverContent`, before the `views` conditional (line ~265), add:

```tsx
              <button
                type="button"
                className={menuItemClass}
                onClick={() =>
                  addCard({
                    id: crypto.randomUUID(),
                    type: 'now-playing',
                    station: 'hyfin',
                  })
                }
              >
                <Radio size={14} className="shrink-0" />
                Now Playing
              </button>
              <button
                type="button"
                className={menuItemClass}
                onClick={() =>
                  addCard({
                    id: crypto.randomUUID(),
                    type: 'touring',
                  })
                }
              >
                <Ticket size={14} className="shrink-0" />
                Coming to Town
              </button>
```

- [ ] **Step 4: Verify typecheck + lint.** Run: `bun run typecheck && bunx biome check --write 'src/components/bento/touring.tsx' 'src/components/bento/card.tsx' 'src/app/[link]/_components/action-bar.tsx'`
Expected: PASS.

- [ ] **Step 5: Commit.**

```bash
git add src/components/bento/touring.tsx src/components/bento/card.tsx 'src/app/[link]/_components/action-bar.tsx'
git commit -m "feat: add touring card + dispatch + add-card menu entries"
```

---

## Task 5: Retro theme — surface tokens (TDD) + preset

**Files:**
- Modify: `src/lib/themes.ts`
- Test: `src/lib/themes.test.ts`

- [ ] **Step 1: Write the failing test** `src/lib/themes.test.ts`:

```ts
import { expect, test } from 'bun:test';
import { DEFAULT_SURFACE, getThemeSurface } from './themes';

test('non-retro theme falls back to the default surface', () => {
  expect(getThemeSurface('default')).toEqual(DEFAULT_SURFACE);
  expect(getThemeSurface('ocean')).toEqual(DEFAULT_SURFACE);
});

test('retro theme returns brutalist surface tokens', () => {
  const s = getThemeSurface('retro');
  expect(s.radius).toBe('0px');
  expect(s.borderWidth).toBe('3px');
  expect(s.shadow).not.toBe(DEFAULT_SURFACE.shadow);
});

test('unknown theme falls back to the default surface', () => {
  expect(getThemeSurface('does-not-exist')).toEqual(DEFAULT_SURFACE);
});
```

- [ ] **Step 2: Run to verify it fails.** Run: `bun test src/lib/themes.test.ts`
Expected: FAIL — `DEFAULT_SURFACE`/`getThemeSurface` not exported.

- [ ] **Step 3: Extend `ThemePreset` + add the helper + retro preset.** In `src/lib/themes.ts`:

(a) Add `surface` to the type:

```ts
export type ThemeSurface = {
  radius: string;
  borderWidth: string;
  borderColor: string; // CSS color or var()
  shadow: string;
};

export type ThemePreset = {
  name: string;
  label: string;
  pro: boolean;
  colors: {
    light: Record<string, string>;
    dark: Record<string, string>;
  };
  surface?: ThemeSurface;
};

/** Reproduces today's look — applied to every theme that omits `surface`. */
export const DEFAULT_SURFACE: ThemeSurface = {
  radius: '1rem',
  borderWidth: '1px',
  borderColor: 'var(--border)',
  shadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
};
```

(b) Append the `retro` preset to the `THEME_PRESETS` array (before the closing `];`):

```ts
  {
    name: 'retro',
    label: 'Retro',
    pro: false,
    colors: {
      light: {
        '--background': 'oklch(0.96 0.03 95)',
        '--foreground': 'oklch(0.15 0 0)',
        '--card': 'oklch(0.92 0.12 95)',
        '--card-foreground': 'oklch(0.15 0 0)',
        '--border': 'oklch(0.15 0 0)',
        '--muted': 'oklch(0.88 0.04 95)',
        '--muted-foreground': 'oklch(0.3 0 0)',
        '--primary': 'oklch(0.15 0 0)',
        '--primary-foreground': 'oklch(0.97 0.05 95)',
        '--accent': 'oklch(0.72 0.18 25)',
        '--accent-foreground': 'oklch(0.15 0 0)',
      },
      dark: {
        '--background': 'oklch(0.18 0.02 95)',
        '--foreground': 'oklch(0.97 0.02 95)',
        '--card': 'oklch(0.28 0.08 95)',
        '--card-foreground': 'oklch(0.97 0.02 95)',
        '--border': 'oklch(0.97 0.02 95)',
        '--muted': 'oklch(0.24 0.03 95)',
        '--muted-foreground': 'oklch(0.75 0.02 95)',
        '--primary': 'oklch(0.97 0.02 95)',
        '--primary-foreground': 'oklch(0.18 0.02 95)',
        '--accent': 'oklch(0.72 0.18 25)',
        '--accent-foreground': 'oklch(0.15 0 0)',
      },
    },
    surface: {
      radius: '0px',
      borderWidth: '3px',
      borderColor: 'var(--border)',
      shadow: '4px 4px 0 0 var(--border)',
    },
  },
```

(c) Add the helper at the bottom (after `getThemePreset`):

```ts
export function getThemeSurface(name: string): ThemeSurface {
  return getThemePreset(name).surface ?? DEFAULT_SURFACE;
}
```

- [ ] **Step 4: Run to verify it passes.** Run: `bun test src/lib/themes.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit.**

```bash
git add src/lib/themes.ts src/lib/themes.test.ts
git commit -m "feat: add retro theme + structural surface tokens"
```

---

## Task 6: Emit surface tokens + retro cascade

**Files:**
- Modify: `src/app/[link]/_components/theme-wrapper.tsx`
- Modify: `src/styles/globals.css`

- [ ] **Step 1: Emit `data-theme` + surface vars.** In `theme-wrapper.tsx`:

(a) Import the helper:

```ts
import { getThemePreset, getThemeSurface } from '@/lib/themes';
```

(b) After `const colors = ...` (line ~19) add:

```ts
  const surface = getThemeSurface(themeName ?? 'default');
```

(c) Replace the `style` construction (line ~21) so surface vars are included:

```ts
  const style: CSSProperties = {
    ...colors,
    '--card-radius': surface.radius,
    '--card-border-width': surface.borderWidth,
    '--card-border-color': surface.borderColor,
    '--card-shadow': surface.shadow,
  } as CSSProperties;
```

(d) Add `data-theme` to the returned wrapper `<div>` (line ~51):

```tsx
    <div
      data-theme={themeName ?? 'default'}
      className={`${isDark ? 'dark ' : ''}w-full bg-background text-foreground`}
      style={style}
    >
```

- [ ] **Step 2: Add the cascade block to `src/styles/globals.css`** (append at end). This restyles every card under the retro theme without touching card code. Specificity of `[data-theme='retro'] .react-grid-item > *` beats single Tailwind utilities, so no `!important` needed:

```css
/* Retro (neo-brutalist) theme: restyle every bento card surface.
   react-grid-item is the grid wrapper; its direct child is the card root. */
[data-theme='retro'] .react-grid-item > * {
  border-radius: var(--card-radius) !important;
  border-width: var(--card-border-width);
  border-color: var(--card-border-color);
  box-shadow: var(--card-shadow);
}

[data-theme='retro'] {
  --radius: 0px;
}
```

(`border-radius` keeps `!important` because some cards set `rounded-2xl` on nested elements too; the grid-item child override is the visible surface.)

- [ ] **Step 3: Verify typecheck + lint.** Run: `bun run typecheck && bunx biome check --write 'src/app/[link]/_components/theme-wrapper.tsx'`
Expected: PASS.

- [ ] **Step 4: Commit.**

```bash
git add 'src/app/[link]/_components/theme-wrapper.tsx' src/styles/globals.css
git commit -m "feat: emit surface css vars + retro cascade for all cards"
```

---

## Task 7: Manual verification (dev server + visual)

No automated browser tests exist; verify against the running app. **Do not assert success without viewing the result.**

- [ ] **Step 1: Confirm units + static checks pass.**

```bash
bun test && bun run typecheck && bun run lint
```
Expected: all PASS.

- [ ] **Step 2: Start the dev server** (skip if already running on :3000):

```bash
bun dev
```

- [ ] **Step 3: As an owner, add both cards.** Open your profile in edit mode (`/<your-slug>`), click **＋ Add card → Now Playing** and **＋ Add card → Coming to Town**. Confirm they appear, are draggable, and resize via the size control.

- [ ] **Step 4: Verify live data.** Confirm the Now Playing card shows a real HYFIN track (or the idle state) and Touring lists upcoming shows (or the empty state). Take a screenshot and **Read the PNG** to confirm rendering — never assert blind.

- [ ] **Step 5: Verify the retro theme.** Open **Palette → Retro**. Confirm: cards gain thick borders + hard offset shadows + square corners; the now-playing/touring cards read correctly. Switch to another theme (e.g. Ocean) and confirm cards render with the **original** soft look (no regression). Screenshot + Read both states.

- [ ] **Step 6: Document open items in the PR description** (see plan footer) and commit any lint fixes.

```bash
git add -A && git commit -m "chore: verification pass for station widgets + retro theme" || echo "nothing to commit"
```

---

## Self-Review (completed during authoring)

- **Spec coverage:** Section 1 (scope/layering) → Tasks 2,4,6 keep the engine untouched. Section 2 (cards + station identity + 2nd client) → Tasks 0,1,2,3,4. Section 3 (retro theme structural tokens) → Tasks 5,6. Section 4 (build order, risks, testing) → task order + Task 7. ✅
- **Deviation from design (flagged):** touring's optional per-station filter is **deferred** — the query returns Convex station `_id`s, not slugs, so slug filtering needs an unbuilt mapping. v1 touring is org-wide. Recorded in open items.
- **Type consistency:** `rmQueries`, `parseCurrentPlay`/`parseTouringMatches`, `getThemeSurface`/`DEFAULT_SURFACE`, `RmPlaylistProvider`, card prop shape `{ bento, editable }`, and `api.links.createBento`/`updateBento` arg `{ slug, bento }` are used identically across tasks. ✅
- **No Convex schema change:** `links.bento` is `v.any()`/array-of-any; new card types need no migration. ✅

## Open items (carry into PR / before prod)

1. `NEXT_PUBLIC_RM_PLAYLIST_CONVEX_URL` currently points at the **dev** deployment `precise-fish-444`. Production needs rm-playlist's **prod** deployment URL.
2. Per-station **touring** filter deferred (needs station slug→`_id` mapping, e.g. a small rm-playlist query or a static map).
3. Per-card multi-color block styling (deferred enhancement from the design).
4. Confirm `CardOverlay`'s `allowedSizes` prop accepts the readonly tuples (Task 3 Step 2 note).
