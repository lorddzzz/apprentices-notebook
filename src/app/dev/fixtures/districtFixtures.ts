import { DISTRICT_IDS, type DistrictId } from '$data';
import { newSave, type SaveData } from '$engine';
import { inkRoom } from '$engine/drawing/generate';
import { setOut } from '../../flow';
import type { Fixture } from '../fixtures';
import { fightSave, inkedPagesProfile, lowerProfile, openProfile } from '../recipes';

/**
 * UF-15d: one fight per district at its real board size (the first room, from `setOut`, then the
 * Combat screen's own `startBattle`). The Seam and the canals reuse `fight-seam` and
 * `fight-lampwater` (UF-15c); the other seven are here. Own file; registered in `fixtures.ts`
 * with one spread. Engine calls only, like every recipe.
 */

export type DistrictFixtureId = `fight-${Exclude<DistrictId, 'seam' | 'canals'>}`;

/** The first room of `district`; every other district is open, the lower Seam's heart is won, the inked page has a drawn page. */
function districtSave(district: DistrictId): SaveData {
  if (district === 'inkedPage') {
    const profile = inkedPagesProfile();
    const out = setOut({ ...newSave(1), profile }, district, { page: 0 });
    // A drawn trip's room is generated outside `encounter` and stored in the trip (P31).
    if (out.trip === null) throw new Error('The inked page did not set out');
    return { ...out, trip: inkRoom(profile, out.trip) };
  }
  if (district === 'lowerSeam') return fightSave(district, lowerProfile());
  return fightSave(district, openProfile(DISTRICT_IDS.filter((d) => d !== 'seam')));
}

const entry = (district: DistrictId): Fixture => ({
  id: `fight-${district}` as Fixture['id'],
  route: 'trip',
  save: () => districtSave(district),
  expect: 'end-turn',
  note: `${district}, first fight, at its real board size: idle, the party to move.`,
});

export const DISTRICT_FIGHT_FIXTURES = Object.fromEntries(
  DISTRICT_IDS.filter((d) => d !== 'seam' && d !== 'canals').map((d) => {
    const f = entry(d);
    return [f.id, f];
  }),
) as Record<DistrictFixtureId, Fixture>;
