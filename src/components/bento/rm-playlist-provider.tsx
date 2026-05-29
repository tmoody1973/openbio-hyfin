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
