import { z } from 'zod';

// ---------------------------------------------------------------------------
// Boundary parsers — validate untrusted data returned by rm-playlist queries.
// Kept env-free (no @/env.mjs import) so they run under plain `bun test`.
// ---------------------------------------------------------------------------

const currentPlaySchema = z.object({
  artist: z.string(),
  title: z.string(),
  album: z.string().nullable().default(null),
  artworkUrl: z.string().nullable().default(null),
});
export type RmCurrentPlay = z.infer<typeof currentPlaySchema>;

/** Validate `plays.currentByStation` output. Returns null when loading-empty or malformed. */
export function parseCurrentPlay(raw: unknown): RmCurrentPlay | null {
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
  ticketUrl: z.string().nullable().default(null),
  imageUrl: z.string().nullable().default(null),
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
