import { DISTRICT_IDS, DISTRICTS, type DistrictId } from '$data';
import { newSave, type TripRecap } from '$engine';
import { wipeFixture } from '../../tripUx';
import type { Fixture } from '../fixtures';
import { midProfile, RECIPE_SEED, rumourRecap } from '../recipes';

/**
 * UH-14 / UH-13 fixtures: the homecoming page, and a Wiped screen whose "Read the trip" lands on
 * a real trip page (the trip page needs a `lastTrip`; `wiped-seam` has none, so its Read the
 * trip is refused). Own file; registered in `fixtures.ts` with one spread.
 */

export type HomecomingFixtureId =
  | DistrictHomecomingId
  | 'homecoming-first'
  | 'homecoming-quiet'
  | 'homecoming-repeat'
  | 'wiped-read-trip';

type DistrictHomecomingId = `homecoming-${DistrictId}`;

const stats = (over: Partial<TripRecap['stats']>): TripRecap['stats'] => ({
  fights: 3,
  spells: [],
  biggestChain: null,
  discoveries: [],
  proofCasts: 0,
  elegance: [],
  heard: [],
  ...over,
});

const recap = (over: Partial<TripRecap>): TripRecap => ({
  district: 'canals',
  outcome: 'returned',
  encounter: 2,
  place: 'The lock keeper’s yard',
  stats: stats({}),
  ...over,
});

const onTripPage = (lastTrip: TripRecap) => () => ({
  ...newSave(RECIPE_SEED),
  profile: midProfile(),
  lastTrip,
});

const districtHomecomings = Object.fromEntries(
  DISTRICT_IDS.map((district) => {
    const id: DistrictHomecomingId = `homecoming-${district}`;
    return [
      id,
      {
        id,
        route: 'trip-page',
        save: onTripPage(recap({ district, place: DISTRICTS[district].name })),
        expect: 'homecoming-motif',
        note: `A return from ${DISTRICTS[district].name} showing its hero wash and motif.`,
      } satisfies Fixture,
    ];
  }),
) as Record<DistrictHomecomingId, Fixture>;

export const HOMECOMING_FIXTURES: Record<HomecomingFixtureId, Fixture> = {
  ...districtHomecomings,
  'homecoming-first': {
    id: 'homecoming-first',
    route: 'trip-page',
    save: onTripPage(
      recap({
        stats: stats({
          discoveries: ['compound:stain', 'idiom:bonfire', 'compound:steam'],
          biggestChain: { member: 'draughtsman', spell: '0,1', name: 'Shove', reactions: 4 },
        }),
      }),
    ),
    expect: 'trip-page',
    note: 'A canals trip with three verified firsts: the gold bar writes them in turn (a tap shows all); the biggest chain is in the plain ledger.',
  },
  'homecoming-quiet': {
    id: 'homecoming-quiet',
    route: 'trip-page',
    save: onTripPage(recap({ district: 'seam', place: 'The Seam', stats: stats({ fights: 1 }) })),
    expect: 'trip-page',
    note: 'A trip with nothing to report: no gold bar, no ledger box, only "Nothing stood out this time".',
  },
  'homecoming-repeat': {
    id: 'homecoming-repeat',
    route: 'trip-page',
    save: onTripPage(
      recap({
        district: 'seam',
        place: 'The Seam',
        stats: stats({
          biggestChain: { member: 'stoker', spell: '0,1', name: 'Spark', reactions: 3 },
        }),
      }),
    ),
    expect: 'trip-page',
    note: 'A repeated trip with no new firsts: no gold; the chain sits in the plain ledger (Nearly proven joins it when the notebook has a near-proven pattern).',
  },
  'wiped-read-trip': {
    id: 'wiped-read-trip',
    route: 'trip',
    save: () => ({
      ...newSave(RECIPE_SEED),
      lastTrip: { ...rumourRecap(), outcome: 'wiped', place: 'The Seam' },
    }),
    wipe: () => wipeFixture('seam'),
    expect: 'wiped',
    taps: [],
    note: 'The Seam wipe with the trip recap saved, as the real game leaves it: Read the trip plays the low-lamp plate and lands on the trip page.',
  },
};
