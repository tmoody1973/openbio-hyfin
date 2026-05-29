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
