import { DISTRICT_IDS, type DistrictId, type Drawing } from '$data';
import { newSave, type Profile, pickLoot, type SaveData, type Trip, takeChoice } from '$engine';
import { KIT } from '$engine/districts';
import type { RuleId } from '$engine/districts/types';
import { inkRoom } from '$engine/drawing/generate';
import { BOIL_OVER } from '$engine/drawing/kits/bathhouses';
import { WRITS } from '$engine/drawing/kits/inkQuarter';
import { choicesAt } from '$engine/trip/choices';
import { setOut, startBattle } from '../../flow';
import type { Fixture } from '../fixtures';
import { fightSave, inkedPagesProfile, midProfile, openProfile, winRoom } from '../recipes';

/**
 * UF follow-up: the boards the district evidence still lacked. The drawn page's lent hearts at the
 * three sizes a heart has (7×7 the Marginalia frame, 7×8 the Steward, 7×9 the rest) and a mid size
 * of the district rooms whose gate names one. Own file; registered in `fixtures.ts` with one
 * spread. Engine calls only. `fight-lowerSeam-*` keep the id the plan named; the board they stage
 * is the drawn page's heart (the Underjoin's own rooms are 6×8 and 7×8: `fight-lowerSeam`).
 */

export type LentFixtureId =
  | 'fight-lowerSeam-7x7'
  | 'fight-lowerSeam-7x8'
  | 'fight-lowerSeam-7x9'
  | 'fight-inkedPage-mid'
  | 'fight-bridges-mid'
  | 'fight-inkQuarter-stamps'
  | 'pocket-readonly';

/** The rule a heart's frame needs on the page (the table greys the heart without it). */
const RULE_OF: Partial<Record<Drawing['heart'], RuleId>> = {
  bathSteward: BOIL_OVER,
  postmaster: WRITS,
};

const HEART_PAGE = (heart: Drawing['heart'], length: Drawing['length'] = 3): Drawing => ({
  name: 'Lent heart',
  rule: RULE_OF[heart] ?? null,
  foes: ['rat', 'familiar', 'sentry'],
  pieces: [],
  shape: 'plain',
  length,
  heart,
});

/** The palette lists a master once its district's heart is won (heard ⊇ open ⊇ hearts). */
function pageProfile(page: Drawing): Profile {
  const base = inkedPagesProfile();
  const won: DistrictId[] = ['seam', 'canals', 'inkQuarter', 'bathhouses'];
  // Every rule met, so the table offers the lent rules.
  const met = Object.values(KIT.rules).flatMap((r) => (r.met === undefined ? [] : [r.met]));
  return {
    ...base,
    met: [...new Set([...base.met, ...met])] as Profile['met'],
    city: { ...base.city, heard: won, open: won, hearts: won },
    drawings: [page, null, null],
  };
}

/** Takes every pick, never a doorway (it would leave the trip in the doorway, not the next fight). */
function takePicks(t: Trip): Trip {
  let trip = t;
  for (let guard = 0; guard < 12 && trip.status === 'looting'; guard++) {
    const plain = trip.offers.findIndex((o) => o.kind !== 'doorway');
    trip = pickLoot(trip, Math.max(plain, 0));
  }
  return trip;
}

/**
 * The save's trip walked to `room` the way a player gets there (win, take the picks, push on), so
 * the Crossroads choices a save must carry are there. A drawn trip's rooms are stored first (P31).
 */
export function walkTo(save: SaveData, room: number, drawn = false, prefer?: string): SaveData {
  const p = save.profile;
  let t = save.trip;
  if (t === null) throw new Error('No trip to walk');
  const stored = (trip: Trip): Trip => (drawn ? inkRoom(p, trip) : trip);
  while (t.encounter < room) {
    t = takePicks(winRoom(p, stored(t)));
    if (t.status === 'crossroads') {
      // A module names its ways on (the Fog Arches' spans); `prefer` names one, else the first plain one.
      const ways = choicesAt(t).filter(
        (c) => c.kind !== 'return' && c.kind !== 'through' && !c.disabled,
      );
      const way = ways.find((c) => c.id === prefer) ?? ways[0];
      if (!way) throw new Error('No way on from the crossroads');
      t = takeChoice(t, way.id);
    }
  }
  return { ...save, trip: stored(t) };
}

/** A drawn trip standing in its last room, the heart, with the room stored (P31). */
export function lentHeartSave(heart: Drawing['heart']): SaveData {
  const profile = pageProfile(HEART_PAGE(heart));
  const out = setOut({ ...newSave(1), profile }, 'inkedPage', { page: 0 });
  if (out.trip === null) throw new Error('The drawn page did not set out');
  return walkTo(out, 2, true);
}

/**
 * The first fight of `district` whose board is `w`×`h`: tries each room of one trip, then fresh
 * seeds (a room's size is drawn from the seed). Throws when none turns up.
 */
export function sizedSave(
  district: DistrictId,
  profile: Profile,
  w: number,
  h: number,
  build: (district: DistrictId, p: Profile, seed: number) => SaveData,
  /** A drawn trip's room is generated and stored first (P31). */
  store = false,
): SaveData {
  for (let seed = 1; seed <= 120; seed++) {
    const base = build(district, profile, seed);
    if (base.trip === null) continue;
    for (let room = 0; room < 6; room++) {
      try {
        for (const prefer of [undefined, 'crumbling']) {
          const save = walkTo(base, room, store, prefer);
          const { state } = startBattle(save);
          if (state.width === w && state.height === h) return save;
        }
      } catch {
        break; // a room this trip does not have
      }
    }
  }
  throw new Error(`No ${district} room is ${w}×${h}`);
}

const seeded = (district: DistrictId, p: Profile, seed: number): SaveData => {
  const open = [...new Set([...p.city.open, district])];
  const heard = [...new Set([...p.city.heard, district])];
  const save = { ...newSave(seed), profile: { ...p, city: { ...p.city, heard, open } } };
  return setOut(save, district);
};

const heart = (id: LentFixtureId, hearts: Drawing['heart'], size: string): Fixture => ({
  id,
  route: 'trip',
  save: () => lentHeartSave(hearts),
  expect: 'end-turn',
  note: `A drawn page's heart room (${hearts}'s frame), ${size}, borrowed rule and pieces: idle, the party to move.`,
});

/** The Verloren Corner's fourth room (6×9): a forwarding and a standing order on one board (seed 1, room 3). */
function inkQuarterStamps(): SaveData {
  const base = seeded('inkQuarter', openProfile(DISTRICT_IDS.filter((d) => d !== 'seam')), 1);
  if (base.trip === null) throw new Error('The Verloren Corner did not set out');
  return walkTo(base, 3);
}

export const LENT_FIXTURES: Record<LentFixtureId, Fixture> = {
  'pocket-readonly': {
    id: 'pocket-readonly',
    route: 'trip',
    save: () => fightSave('seam', midProfile()),
    expect: 'end-turn',
    taps: ['pocket', 'pocket-tab-lattices'],
    note: 'The pocket notebook open on its Lattices tab over the Seam fight: the pages in read-only mode (no tap, hold or lift edits a rune; seats switch). Idle fight behind.',
  },
  'fight-inkQuarter-stamps': {
    id: 'fight-inkQuarter-stamps',
    route: 'trip',
    save: inkQuarterStamps,
    expect: 'end-turn',
    note: 'The Verloren Corner, fourth room at 6×9: Forwarding and a Standing Order beside Return to Sender, the stamps told apart. Idle, the party to move.',
  },
  'fight-lowerSeam-7x7': heart('fight-lowerSeam-7x7', 'marginalia', '7×7'),
  'fight-lowerSeam-7x8': heart('fight-lowerSeam-7x8', 'bathSteward', '7×8'),
  'fight-lowerSeam-7x9': heart('fight-lowerSeam-7x9', 'postmaster', '7×9'),
  'fight-inkedPage-mid': {
    id: 'fight-inkedPage-mid',
    route: 'trip',
    save: () => sizedSave('inkedPage', longPage(), 6, 7, seededDrawn, true),
    expect: 'end-turn',
    note: 'A drawn page, a mid-size room (6×7): borrowed pieces keep their look. Idle, the party to move.',
  },
  'fight-bridges-mid': {
    id: 'fight-bridges-mid',
    route: 'trip',
    save: () =>
      sizedSave('bridges', openProfile(DISTRICT_IDS.filter((d) => d !== 'seam')), 5, 7, seeded),
    expect: 'end-turn',
    note: 'The Fog Arches, a 5×7 room (the narrow end of the district): idle, the party to move.',
  },
};

function seededDrawn(district: DistrictId, p: Profile, seed: number): SaveData {
  const out = setOut({ ...newSave(seed), profile: p }, district, { page: 0 });
  if (out.trip === null) throw new Error('The drawn page did not set out');
  return out;
}

/** A drawn page six rooms long, so the trip has mid rooms to size. */
function longPage(): Profile {
  return pageProfile(HEART_PAGE('marginalia', 5));
}
