'use client';

import CardOverlay from '@/components/bento/overlay';
import { RmPlaylistProvider } from '@/components/bento/rm-playlist-provider';
import {
  RM_STATION_LABEL,
  parseCurrentPlay,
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
        <p className="font-semibold text-[11px] text-muted-foreground uppercase tracking-[0.14em]">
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
          <p className="text-muted-foreground text-xs">
            Nothing playing right now
          </p>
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
            <p className="truncate font-semibold text-sm leading-tight">
              {play.title}
            </p>
            <p className="truncate text-muted-foreground text-xs">
              {play.artist}
            </p>
            {play.album && (
              <p className="truncate text-[11px] text-muted-foreground/70">
                {play.album}
              </p>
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
      {editable && (
        <CardOverlay bento={bento} allowedSizes={NOW_PLAYING_CARD_SIZES} />
      )}
      <RmPlaylistProvider>
        <NowPlayingInner station={bento.station} />
      </RmPlaylistProvider>
    </div>
  );
}
