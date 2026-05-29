import { env } from '@/env.mjs';
import { ConvexReactClient } from 'convex/react';
import { makeFunctionReference } from 'convex/server';
import { z } from 'zod';

/** Radio Milwaukee org slug — rm-playlist events queries are org-keyed. */
export const RM_ORG_SLUG = 'radiomilwaukee';

/** Stations the rm-playlist backend accepts. */
export const RM_STATIONS = [
  'hyfin',
  '88nine',
  '414music',
  'rhythmlab',
] as const;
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
    const url = env.NEXT_PUBLIC_RM_PLAYLIST_CONVEX_URL;
    if (!url) {
      throw new Error('NEXT_PUBLIC_RM_PLAYLIST_CONVEX_URL is not set');
    }
    rmClient = new ConvexReactClient(url);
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

// ---------------------------------------------------------------------------
// Boundary parsers — validate untrusted data returned by rm-playlist queries
// ---------------------------------------------------------------------------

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
