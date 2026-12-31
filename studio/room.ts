import { type ApprenticeId, type DistrictId, encountersOf, RUNE_IDS } from '$data';
import {
  type BattleState,
  joinHousehold,
  newProfile,
  newSave,
  type Profile,
  parseLattice,
  type SaveData,
  type SlotIndex,
  setMemberLattice,
  setSlot,
  startTrip,
} from '$engine';
import { variantFor } from '$engine/trip/place';
import { markCheckpoint } from '$engine/trip/shape';
import { startBattle } from '../src/app/flow';

/** One authored room as the studio plays it: a fresh party, one fixed layout. */
export interface RoomRef {
  district: DistrictId;
  /** 0-based depth. */
  room: number;
  /** Index into the room's layouts. */
  layout: number;
}
export type LoadoutId = 'starter' | 'mid';

export const PAIR: readonly ApprenticeId[] = ['draughtsman', 'stoker'];

/**
 * `starter` is the pages a new notebook opens with. `mid` gives each of the pair two spells, so a
 * player has something to choose between: with one spell each every room looks repetitive.
 */
const PAGES: Record<LoadoutId, Partial<Record<ApprenticeId, string>>> = {
  starter: {},
  mid: {
    draughtsman: 'Bolt> Ink Strike\n. . .\nSplash> Oil .',
    stoker: 'Bolt> Oil Spark\n. . .\nTouch> Shove .',
  },
};

export const DISTRICTS_OPEN: readonly DistrictId[] = [
  'seam',
  'canals',
  'inkQuarter',
  'bathhouses',
  'bridges',
  'foundry',
  'cartographers',
];

export function profileWith(loadout: LoadoutId, who: readonly ApprenticeId[] = PAIR): Profile {
  const base = newProfile();
  let p: Profile = {
    ...base,
    ink: 20,
    known: [...RUNE_IDS],
    city: { ...base.city, heard: [...DISTRICTS_OPEN], open: [...DISTRICTS_OPEN] },
  };
  for (const id of who) p = joinHousehold(p, id);
  for (const slot of [0, 1, 2] as SlotIndex[]) p = setSlot(p, slot, null);
  who.forEach((id, i) => {
    p = setSlot(p, i as SlotIndex, id);
    const page = PAGES[loadout][id];
    if (page) p = setMemberLattice(p, id, parseLattice(page));
  });
  return p;
}

/**
 * A save the game itself accepts, standing at the door of a room, with every earlier Crossroads
 * pushed through. The seed draws the layout, as in a real trip.
 */
export function saveOfTrip(
  district: DistrictId,
  room: number,
  seed: number,
  loadout: LoadoutId = 'starter',
): SaveData {
  const profile = profileWith(loadout);
  const t = { ...startTrip(profile, seed, district), encounter: room };
  const choices = Array.from({ length: room }, (_, after) => ({ after, id: 'push' }));
  if (t.kit) t.kit = { ...t.kit, choices };
  return { ...newSave(seed), profile, trip: markCheckpoint(t) };
}

/** The same for one fixed layout: the first seed that draws it. */
export function saveAt(ref: RoomRef, loadout: LoadoutId = 'starter'): SaveData {
  for (let seed = 1; seed < 500; seed++) {
    const save = saveOfTrip(ref.district, ref.room, seed, loadout);
    if (save.trip && variantFor(save.trip, ref.room) === ref.layout) return save;
  }
  throw new Error(`No trip draws ${roomKey(ref)}`);
}

/** The opening position of a room for a seed. Pure: the same inputs give the same fight. */
export function openRoom(ref: RoomRef, seed: number, loadout: LoadoutId = 'starter'): BattleState {
  const profile = profileWith(loadout);
  const t = { ...startTrip(profile, seed, ref.district), encounter: ref.room };
  const kit = t.kit ?? { state: null, choices: [], checkpoint: false, bonuses: [] };
  t.kit = {
    ...kit,
    choices: [
      ...kit.choices.filter((c) => c.after !== ref.room - 1),
      { after: ref.room - 1, id: 'studio', pool: [ref.layout] },
    ],
  };
  return startBattle({ ...newSave(seed), profile, trip: t }).state;
}

export const roomKey = (r: RoomRef): string => `${r.district}/${r.room + 1}/${r.layout + 1}`;

export function roomFrom(text: string): RoomRef {
  const [district, room, layout] = text.split('/');
  const ref = {
    district: district as DistrictId,
    room: Number(room) - 1,
    layout: Number(layout) - 1,
  };
  if (!encountersOf(ref.district)?.[ref.room]?.variants[ref.layout]) {
    throw new Error(`No such room: ${text}`);
  }
  return ref;
}

export function roomName(r: RoomRef): string {
  return encountersOf(r.district)[r.room]?.variants[r.layout]?.name ?? roomKey(r);
}

/** Every layout of the ordinary rooms (hearts are scripted set pieces and judged by hand). */
export function ordinaryRooms(district: DistrictId): RoomRef[] {
  return encountersOf(district).flatMap((e, room) =>
    e.heart ? [] : e.variants.map((_, layout) => ({ district, room, layout })),
  );
}
