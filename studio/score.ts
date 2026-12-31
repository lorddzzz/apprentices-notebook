import { confirm, type Finding, inert, type Pair, type RoomWatch, suspects } from './judge';
import type { Plant } from './plants';
import { type LoadoutId, roomFrom } from './room';
import { type Ask, type Crew, watchAll } from './run';

export interface Verdict {
  id: string;
  size: number;
  harmless: boolean;
  room: string;
  /** Not one fight changed. */
  inert: boolean;
  found: Finding[];
  named: boolean;
}
export const line = (f: Finding): string =>
  `${f.what}(${f.evidence.map((e) => `${e.who}.${e.metric} ${e.before.toFixed(2)}>${e.after.toFixed(2)}`).join('; ')})`;

/** Plants every known problem in its rooms and records what the judge said about each. */
export async function scorePlants(
  plants: readonly (Plant & { rooms?: string[] })[],
  fallback: readonly string[],
  loadout: LoadoutId,
  crew: Crew,
): Promise<Verdict[]> {
  const pairs = plants.flatMap((p) => (p.rooms ?? fallback).map((room) => ({ p, room })));
  const rooms = [...new Set(pairs.map((x) => x.room))];
  const ask = (plant: string, room: string): Ask => ({ plant, ref: roomFrom(room), loadout });
  const base = await watchAll(
    rooms.map((r) => ask('none', r)),
    crew,
  );
  const seen = await watchAll(
    pairs.map((x) => ask(x.p.id, x.room)),
    crew,
  );
  const fresh = (list: Ask[], firstSeed: number) => watchAll(list, { ...crew, firstSeed });
  // The same room against itself on other seeds: anything said here is noise.
  const again = await fresh(
    rooms.map((r) => ask('none', r)),
    501,
  );
  const noise = rooms.map((room, i) => ({
    room,
    first: { before: base[i] as RoomWatch, after: again[i] as RoomWatch } as Pair,
  }));
  const loud = noise.filter((x) => suspects(x.first).length > 0);
  const c = await fresh(
    loud.map((x) => ask('none', x.room)),
    1001,
  );
  const d = await fresh(
    loud.map((x) => ask('none', x.room)),
    1501,
  );
  const out: Verdict[] = noise.map((x) => {
    const i = loud.indexOf(x);
    return {
      id: 'other-seeds',
      size: 1,
      harmless: true,
      room: x.room,
      inert: false,
      found: i < 0 ? [] : confirm(x.first, { before: c[i] as RoomWatch, after: d[i] as RoomWatch }),
      named: false,
    };
  });
  const first = pairs.map(
    ({ room }, i): Pair => ({
      before: base[rooms.indexOf(room)] as RoomWatch,
      after: seen[i] as RoomWatch,
    }),
  );
  const odd = pairs.map((_, i) => i).filter((i) => suspects(first[i] as Pair).length > 0);
  const oddRooms = [...new Set(odd.map((i) => pairs[i]?.room as string))];
  const base2 = await fresh(
    oddRooms.map((r) => ask('none', r)),
    101,
  );
  const seen2 = await fresh(
    odd.map((i) => ask(pairs[i]?.p.id as string, pairs[i]?.room as string)),
    101,
  );
  pairs.forEach(({ p, room }, i) => {
    const one = first[i] as Pair;
    const k = odd.indexOf(i);
    const found =
      k < 0
        ? []
        : confirm(one, {
            before: base2[oddRooms.indexOf(room)] as RoomWatch,
            after: seen2[k] as RoomWatch,
          });
    out.push({
      id: p.id,
      size: p.size,
      harmless: p.expect === 'none',
      room,
      inert: inert(one.before, one.after),
      found,
      named: p.expect !== 'none' && found.some((f) => p.expect.includes(f.what)),
    });
  });
  return out;
}

/** A plant counts once: caught if any of its rooms showed it, not felt if no fight changed anywhere. */
export function tally(v: readonly Verdict[]): string[] {
  const rows: string[] = [];
  const ids = (harmless: boolean) => [
    ...new Set(v.filter((x) => x.harmless === harmless && x.id !== 'other-seeds').map((x) => x.id)),
  ];
  const of = (id: string) => v.filter((x) => x.id === id);
  const live = ids(false).filter((id) => of(id).some((x) => !x.inert));
  const hit = (list: string[], f: (x: Verdict) => boolean) => list.filter((id) => of(id).some(f));
  for (const size of [1, 2, 3]) {
    const l = live.filter((id) => of(id)[0]?.size === size);
    rows.push(
      `size ${size}: named ${hit(l, (x) => x.named).length}, noticed ${hit(l, (x) => x.found.length > 0).length}, of ${l.length}`,
    );
  }
  rows.push(
    `all: named ${hit(live, (x) => x.named).length}, noticed ${hit(live, (x) => x.found.length > 0).length}, of ${live.length}`,
  );
  const named = hit(live, (x) => x.named);
  rows.push(`never named: ${live.filter((id) => !named.includes(id)).join(', ') || 'none'}`);
  const harmless = ids(true);
  const wronged = hit(harmless, (x) => x.found.length > 0);
  rows.push(
    `harmless edits called out: ${wronged.length} of ${harmless.length} ${wronged.join(', ')}`,
  );
  const seeds = of('other-seeds');
  rows.push(
    `same room, new seeds: ${seeds.filter((x) => x.found.length).length} of ${seeds.length} called out`,
  );
  const pairs = v.filter((x) => !x.harmless && !x.inert);
  const clean = v.filter((x) => x.harmless);
  rows.push(
    `by room: named ${pairs.filter((x) => x.named).length}/${pairs.length}, false alarms ${clean.filter((x) => x.found.length).length}/${clean.length}`,
  );
  return rows;
}
export const verdictLine = (x: Verdict): string => {
  const word = x.harmless
    ? x.found.length
      ? 'FALSE'
      : 'quiet'
    : x.inert
      ? 'INERT'
      : x.named
        ? 'NAMED'
        : x.found.length
          ? 'NOTICED'
          : 'MISSED';
  return `${word} ${x.room} ${x.id} [${x.size}] ${x.found.map(line).join(' ')}`;
};
