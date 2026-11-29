import { expect, test } from 'vitest';
import { newSave, startTrip, type Trip, type TripStatus } from '$engine';
import {
  isDevScreenAllowed,
  resolveScreen,
  type Screen,
  type WipeSummary,
} from '../../src/app/flow';
import type { Route } from '../../src/app/routes';

const tripAt = (status: TripStatus): Trip => ({
  ...startTrip(newSave(1).profile, 1),
  status,
});
const wipe: WipeSummary = { encounter: 'Three rats', lost: [], learned: [] };

test('isDevScreenAllowed: only the gallery is dev-only', () => {
  expect(isDevScreenAllowed('gallery', false)).toBe(false);
  expect(isDevScreenAllowed('gallery', true)).toBe(true);
  const others: Screen[] = ['study', 'lab', 'codex', 'battle', 'map', 'credits'];
  for (const s of others) {
    expect(isDevScreenAllowed(s, false)).toBe(true);
    expect(isDevScreenAllowed(s, true)).toBe(true);
  }
});

test('gallery with dev on opens whatever is active', () => {
  expect(resolveScreen('gallery', null, null, null, null, true)).toEqual({
    screen: 'gallery',
    redirect: null,
  });
  expect(resolveScreen('gallery', tripAt('fight'), null, null, null, true).screen).toBe('gallery');
});

test('gallery with dev off and nothing active resolves to the Study', () => {
  expect(resolveScreen('gallery', null, null, null, null, false)).toEqual({
    screen: 'study',
    redirect: 'study',
  });
});

test('gallery with dev off follows an active trip', () => {
  const expected: [TripStatus, Screen][] = [
    ['fight', 'battle'],
    ['looting', 'loot'],
    ['crossroads', 'crossroads'],
    ['cleared', 'cleared'],
    ['doorway', 'study'],
  ];
  for (const [status, screen] of expected) {
    expect(resolveScreen('gallery', tripAt(status), null, null, null, false)).toEqual({
      screen,
      redirect: 'trip',
    });
  }
});

test('gallery with dev off follows a pending wipe', () => {
  expect(resolveScreen('gallery', null, wipe, null, null, false)).toEqual({
    screen: 'wiped',
    redirect: 'trip',
  });
});

test('lab opens with dev on and off, with or without a trip or wipe', () => {
  for (const dev of [true, false]) {
    const open = { screen: 'lab', redirect: null };
    expect(resolveScreen('lab', null, null, null, null, dev)).toEqual(open);
    expect(resolveScreen('lab', tripAt('fight'), null, null, null, dev)).toEqual(open);
    expect(resolveScreen('lab', null, wipe, null, null, dev)).toEqual(open);
  }
});

test('study, trip and codex resolve the same with dev on and off', () => {
  const routes: Route[] = ['study', 'trip', 'codex', 'bench', 'map'];
  const trips: (Trip | null)[] = [null, tripAt('fight')];
  for (const route of routes) {
    for (const trip of trips) {
      expect(resolveScreen(route, trip, null, null, null, false)).toEqual(
        resolveScreen(route, trip, null, null, null, true),
      );
    }
  }
});

test('the default adapter allows the gallery under vitest (a dev build)', () => {
  expect(resolveScreen('gallery', null, null).screen).toBe('gallery');
});
