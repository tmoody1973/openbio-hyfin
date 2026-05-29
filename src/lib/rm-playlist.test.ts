import { expect, test } from 'bun:test';
import { parseCurrentPlay, parseTouringMatches } from './rm-playlist-parsers';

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
