import { env } from '@/env.mjs';
import { ConvexReactClient } from 'convex/react';
import { makeFunctionReference } from 'convex/server';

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

// Boundary parsers live in an env-free module so they run under plain
// `bun test` (this file imports @/env.mjs). Re-exported here to keep the
// existing `@/lib/rm-playlist` import surface intact.
export {
  parseCurrentPlay,
  parseTouringMatches,
  type RmCurrentPlay,
  type RmTouringMatch,
} from './rm-playlist-parsers';
