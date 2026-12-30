import { depthOf, type RoomCard, type RoomDiff } from './cards';
import { alike, fitIn } from './fit';
import { confirm, type Finding, inert, type Pair, type RoomWatch, suspects } from './judge';
import type { PlayerId } from './players';
import type { FightRecord } from './watch';

export interface Numbers {
  who: PlayerId;
  won: number;
  rounds: number;
  hurt: number;
  rivals: number;
  chains: number;
}
export interface RoomVerdict {
  key: string;
  name: string;
  how: 'added' | 'changed' | 'rules';
  loadout: string;
  layout: string;
  was?: string;
  /** Rounds, wins and so on per kind of player, and the same for what it is held against. */
  now: Numbers[];
  old: Numbers[];
  /** Seen in one look only; it needs a second one on other seeds before it counts. */
  sure: boolean;
  found: Finding[];
  /** Complaints about the old version that the new one no longer earns. */
  better: Finding[];
  /** What happens here clearly more, or less, often than in what it is held against. */
  about: { what: string; now: number; old: number }[];
  /** The most similar other room at this depth, when it is nearly the same board. */
  twin?: { name: string; share: number };
}

const mean = (f: readonly FightRecord[], m: keyof FightRecord): number =>
  f.length ? f.reduce((n, r) => n + Number(r[m]), 0) / f.length : 0;
const SHOWN: readonly PlayerId[] = ['novice', 'greedy', 'careful', 'tinkerer'];
export function numbers(rooms: readonly RoomWatch[]): Numbers[] {
  return SHOWN.map((who) => {
    const f = rooms.flatMap((w) => w.sessions.find((s) => s.who === who && !s.trick)?.fights ?? []);
    return {
      who,
      won: mean(f, 'won'),
      rounds: mean(f, 'rounds'),
      hurt: mean(f, 'hurt'),
      rivals: mean(f, 'rivals'),
      chains: mean(f, 'chains'),
    };
  });
}

/** Share of fights in which each telling thing happened. */
export function aboutRoom(
  now: readonly RoomWatch[],
  old: readonly RoomWatch[],
): RoomVerdict['about'] {
  const share = (rooms: readonly RoomWatch[]): Map<string, number> => {
    const f = rooms.flatMap((w) =>
      w.sessions.filter((s) => !s.trick && SHOWN.includes(s.who)).flatMap((s) => s.fights),
    );
    const n = new Map<string, number>();
    for (const x of f) for (const w of x.saw) n.set(w, (n.get(w) ?? 0) + 1 / f.length);
    return n;
  };
  const a = share(now);
  const b = share(old);
  return [...new Set([...a.keys(), ...b.keys()])]
    .map((what) => ({ what, now: a.get(what) ?? 0, old: b.get(what) ?? 0 }))
    .filter((x) => Math.abs(x.now - x.old) >= 0.2)
    .sort((x, y) => Math.abs(y.now - y.old) - Math.abs(x.now - x.old))
    .slice(0, 4);
}

const turned = (p: Pair): Pair => ({ before: p.after, after: p.before });

/** A new board this close to an old one is the old one again. Real siblings score far lower. */
export const TWIN = 0.7;

export type Watched = Record<string, RoomWatch>;
/** Judges every touched room. `rules` rooms are untouched boards whose fights still changed. */
export function compare(
  diff: RoomDiff,
  loadout: string,
  first: { before: Watched; after: Watched },
  second: { before: Watched; after: Watched } | null,
  cards: readonly RoomCard[],
): RoomVerdict[] {
  const { before, after } = first;
  const look = (b: string, a: string): { first: Pair; second?: Pair } | null => {
    const one = before[b] && after[a] ? { before: before[b], after: after[a] } : null;
    const x = second?.before[b];
    const y = second?.after[a];
    return one && { first: one, ...(x && y ? { second: { before: x, after: y } } : {}) };
  };
  const out: RoomVerdict[] = [];
  for (const c of diff.added) {
    const me = after[c.key];
    const near = cards.filter((x) => depthOf(x.key) === depthOf(c.key));
    const played = near.flatMap((x) => before[x.key] ?? []);
    if (!me) continue;
    const twin = near
      .map((x) => ({ name: x.name, share: alike(x.layout, c.layout) }))
      .sort((a, b) => b.share - a.share)[0];
    out.push({
      key: c.key,
      name: c.name,
      how: 'added',
      loadout,
      layout: c.layout,
      now: numbers([me]),
      old: numbers(played),
      sure: second?.after[c.key] !== undefined,
      found: fitIn(near.flatMap((x) => look(x.key, c.key) ?? [])),
      better: [],
      about: aboutRoom([me], played),
      ...(twin && twin.share >= TWIN ? { twin } : {}),
    });
  }
  const pair = (b: RoomCard, a: RoomCard, how: 'changed' | 'rules'): void => {
    const seen = look(b.key, a.key);
    if (!seen) return;
    const { before: x, after: y } = seen.first;
    if (how === 'rules' && inert(x, y)) return;
    out.push({
      key: a.key,
      name: a.name,
      how,
      loadout,
      layout: a.layout,
      ...(how === 'changed' ? { was: b.layout } : {}),
      now: numbers([y]),
      old: numbers([x]),
      sure: seen.second !== undefined,
      found: seen.second ? confirm(seen.first, seen.second) : suspects(seen.first),
      better: (seen.second
        ? confirm(turned(seen.first), turned(seen.second))
        : suspects(turned(seen.first))
      ).filter((f) => !['harder', 'easier'].includes(f.what)),
      about: aboutRoom([y], [x]),
    });
  };
  for (const { before: b, after: a } of diff.changed) pair(b, a, 'changed');
  for (const { before: b, after: a } of diff.same) pair(b, a, 'rules');
  return out;
}
