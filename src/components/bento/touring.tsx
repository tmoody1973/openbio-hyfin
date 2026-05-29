'use client';

import CardOverlay from '@/components/bento/overlay';
import { RmPlaylistProvider } from '@/components/bento/rm-playlist-provider';
import { RM_ORG_SLUG, parseTouringMatches, rmQueries } from '@/lib/rm-playlist';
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
      <p className="font-semibold text-[11px] text-muted-foreground uppercase tracking-[0.14em]">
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
                <p className="truncate font-semibold text-sm leading-tight">
                  {m.artistName}
                </p>
                <p className="truncate text-muted-foreground text-xs">
                  {formatEventDate(m.startsAtMs, m.dateOnly)} · {m.venueName},{' '}
                  {m.city}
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
      {editable && (
        <CardOverlay bento={bento} allowedSizes={TOURING_CARD_SIZES} />
      )}
      <RmPlaylistProvider>
        <TouringInner limit={bento.limit ?? 6} />
      </RmPlaylistProvider>
    </div>
  );
}
