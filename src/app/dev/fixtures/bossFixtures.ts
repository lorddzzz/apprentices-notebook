import { DISTRICT_IDS, type DistrictId } from '$data';
import { pushOn, type SaveData } from '$engine';
import type { Fixture } from '../fixtures';
import { fightSave, openProfile, tripAfter } from '../recipes';

/**
 * Pack D fixtures (FT-21..FT-23): a boss room, two rival rooms, and the fight's two endings. Own
 * file; registered in `fixtures.ts` with one spread. Built from engine calls only, like every
 * recipe: the trip is walked to the room with the engine's own wins, then pushed on.
 */

export type BossFixtureId =
  | 'fight-boss'
  | 'fight-rival'
  | 'fight-rival-boss'
  | 'fight-won'
  | 'fight-lost'
  | 'fight-lab-won';

/** The save standing at room `index` (0-based) of `district`, status `fight`, every district open. */
function roomSave(district: DistrictId, index: number): SaveData {
  const profile = openProfile(DISTRICT_IDS.filter((d) => d !== 'seam'));
  const base = fightSave(district, profile);
  const trip = index === 0 ? base.trip : pushOn(tripAfter(profile, district, index));
  return { ...base, trip };
}

/** The room's intro would still be playing when the fixture mounts: skip it, so the fight is idle. */
const idle: Fixture['setup'] = (game) => {
  game.ensureBattle();
  game.battle?.skip();
};

export const BOSS_FIXTURES: Record<BossFixtureId, Fixture> = {
  'fight-boss': {
    id: 'fight-boss',
    route: 'trip',
    save: () => roomSave('seam', 3),
    setup: idle,
    expect: 'boss-header',
    note: "The Seam heart (room 4, the arena): the marginalia, a true boss. Its name and HP in the header's second line, the large figure on its one outlined cell, headroom above the top row.",
  },
  'fight-rival': {
    id: 'fight-rival',
    route: 'trip',
    save: () => roomSave('canals', 3),
    setup: idle,
    expect: 'boss-header',
    note: "Lampwater room 4: Lamplighter, a rival that is not boss-flagged. The rival header (tap opens the rival sheet) and its tricks over the board's top edge.",
  },
  'fight-rival-boss': {
    id: 'fight-rival-boss',
    route: 'trip',
    save: () => roomSave('inkQuarter', 4),
    setup: idle,
    expect: 'boss-header',
    note: 'Verloren Corner heart: the Postmaster, a boss-flagged rival. It gets the rival header, not the boss one, on the normal 128×176 figure.',
  },
  'fight-won': {
    id: 'fight-won',
    route: 'trip',
    save: () => roomSave('seam', 3),
    setup: (game) => {
      game.ensureBattle();
      game.battle?.forceEnd('won');
    },
    expect: 'end-overlay',
    note: 'The Seam heart, ended as a win (dev forceEnd: the foes are set to 0 HP, no real chain): the end overlay in the bottom stack\'s place, the board whole above it, "Gather the spoils".',
  },
  'fight-lost': {
    id: 'fight-lost',
    route: 'trip',
    save: () => roomSave('seam', 1),
    setup: (game) => {
      game.ensureBattle();
      game.battle?.forceEnd('lost');
    },
    expect: 'end-overlay',
    note: 'The Seam, room 2, ended as a loss (dev forceEnd, so no fatal hit to name): the end overlay, "See what is lost" (the Wiped screen follows, not Home).',
  },
  'fight-lab-won': {
    id: 'fight-lab-won',
    route: 'lab',
    params: { scenario: 'oil-then-spark', demo: '1' },
    save: () => roomSave('seam', 0),
    expect: 'end-overlay',
    note: 'The Lab: Oil then Spark played to its end (the authored demo wins it). The same end overlay, no trip lines, the primary says "Play again".',
  },
};
