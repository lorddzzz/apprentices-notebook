import { ATTACKS, type AttackId, ENEMIES, type EnemyId, encountersOf, TUNING } from '$data';
import { type BattleState, createRng, isAlive, members } from '$engine';
import type { RoomRef } from './room';
import type { Hooks } from './watch';

/**
 * Known problems, put into the rules on purpose, to find out what the players notice (and how much
 * of it there has to be). `none` plants are harmless edits: anything said about them is a false alarm.
 */
export type Complaint =
  | 'broken'
  | 'harder'
  | 'easier'
  | 'slog'
  | 'nothingToDo'
  | 'fewerChoices'
  | 'oneAnswer'
  | 'flatChemistry'
  | 'unfair';

export interface Plant {
  id: string;
  /** What a person would say about it. Any one of these counts as catching it; `none` = harmless. */
  expect: readonly Complaint[] | 'none';
  /** Rough size: 1 subtle, 2 clear, 3 glaring. */
  size: 1 | 2 | 3;
  /** Changes the rules or the room; returns the undo. */
  apply(ref: RoomRef): () => void;
  hooks?: Hooks;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };
function set<T extends object, K extends keyof T>(o: T, key: K, value: T[K]): () => void {
  const was = o[key];
  (o as Mutable<T>)[key] = value;
  return () => {
    (o as Mutable<T>)[key] = was;
  };
}
const all =
  (...undo: (() => void)[]) =>
  () => {
    for (const u of undo.reverse()) u();
  };

export const tuning = (key: keyof typeof TUNING, value: number) => () =>
  set(TUNING as unknown as Record<string, unknown>, key, value);
export const enemy = (id: EnemyId, key: 'hp' | 'move', value: number) => () =>
  set(ENEMIES[id] as unknown as Record<string, unknown>, key, value);
export const attack = (id: AttackId, key: 'damage' | 'range', value: number) => () =>
  set(ATTACKS[id] as unknown as Record<string, unknown>, key, value);
export const both =
  (...fs: ((ref: RoomRef) => () => void)[]) =>
  (ref: RoomRef) =>
    all(...fs.map((f) => f(ref)));

export type Grid = string[][];
export const gridOf = (layout: string): Grid =>
  layout.split('\n').map((row) => row.trim().split(/\s+/));
/** Rewrites this room's board. */
export const layout = (edit: (g: Grid) => Grid) => (ref: RoomRef) => {
  const v = encountersOf(ref.district)[ref.room]?.variants[ref.layout];
  if (!v) throw new Error('No such room');
  const next = edit(gridOf(v.layout))
    .map((r) => r.join(' '))
    .join('\n');
  return set(v as { layout: string }, 'layout', next);
};
export const mirror = (g: Grid): Grid => g.map((r) => [...r].reverse());

export const FOES = /^[a-zA-Z]$/;
const isFoe = (t: string): boolean => /^[a-z]$/i.test(t) && !['P', 'o', 'i'].includes(t);
/** Puts `n` more of a foe on the empty tiles farthest from any start point. */
export const addFoes = (token: string, n: number) =>
  layout((g) => {
    const starts: [number, number][] = [];
    const free: [number, number][] = [];
    g.forEach((row, y) => {
      row.forEach((t, x) => {
        if (t === 'P') starts.push([x, y]);
        if (t === '.') free.push([x, y]);
      });
    });
    const far = ([x, y]: [number, number]) =>
      Math.min(...starts.map(([a, b]) => Math.abs(a - x) + Math.abs(b - y)));
    free.sort((a, b) => far(b) - far(a));
    const out = g.map((r) => [...r]);
    for (const [x, y] of free.slice(0, n)) (out[y] as string[])[x] = token;
    return out;
  });
export const swapFoes = (from: string, to: string) =>
  layout((g) => g.map((r) => r.map((t) => (t === from ? to : t))));
export const dropFoes = (keep: number) =>
  layout((g) => {
    let seen = 0;
    return g.map((r) => r.map((t) => (isFoe(t) && ++seen > keep ? '.' : t)));
  });

/** A bite nobody showed: one random member loses HP as the foes act. */
const secretBite = (hp: number, chance: number): Hooks => ({
  afterFoes(s: BattleState) {
    if (s.phase !== 'player') return s;
    const rng = createRng(s.round * 31 + s.units.reduce((n, u) => n + u.pos.x * 7 + u.pos.y, 0));
    if (rng.int(0, 99) >= chance) return s;
    const who = members(s).filter((m) => isAlive(m) && m.hp > hp);
    const hit = who[rng.int(0, Math.max(0, who.length - 1))];
    if (!hit) return s;
    return { ...s, units: s.units.map((u) => (u.id === hit.id ? { ...u, hp: u.hp - hp } : u)) };
  },
});
const nothing = () => () => {};

/** Used while the judge was being tuned. Never quoted as a result. */
export const TUNING_PLANTS: readonly Plant[] = [
  { id: 'strike-3', expect: ['oneAnswer', 'easier'], size: 1, apply: tuning('strikeDamage', 3) },
  { id: 'strike-6', expect: ['oneAnswer', 'easier'], size: 3, apply: tuning('strikeDamage', 6) },
  { id: 'rat-hp-4', expect: ['slog', 'harder'], size: 1, apply: enemy('rat', 'hp', 4) },
  { id: 'rat-hp-8', expect: ['slog', 'harder'], size: 2, apply: enemy('rat', 'hp', 8) },
  {
    id: 'sponge',
    expect: ['slog', 'nothingToDo'],
    size: 3,
    apply: both(
      enemy('rat', 'hp', 14),
      attack('bite', 'damage', 0),
      enemy('sentry', 'hp', 20),
      attack('line', 'damage', 0),
    ),
  },
  { id: 'bite-2', expect: ['harder'], size: 1, apply: attack('bite', 'damage', 2) },
  { id: 'bite-4', expect: ['harder'], size: 3, apply: attack('bite', 'damage', 4) },
  {
    id: 'toothless',
    expect: ['easier'],
    size: 2,
    apply: both(
      attack('bite', 'damage', 0),
      attack('spit', 'damage', 0),
      attack('line', 'damage', 0),
    ),
  },
  {
    id: 'bolt-2',
    expect: ['fewerChoices', 'nothingToDo', 'slog'],
    size: 2,
    apply: tuning('boltRange', 2),
  },
  {
    id: 'bolt-1',
    expect: ['fewerChoices', 'nothingToDo', 'slog'],
    size: 3,
    apply: tuning('boltRange', 1),
  },
  { id: 'secret-1', expect: ['unfair'], size: 1, apply: nothing, hooks: secretBite(1, 40) },
  { id: 'secret-2', expect: ['unfair'], size: 2, apply: nothing, hooks: secretBite(2, 60) },
  { id: 'two-more-rats', expect: ['harder', 'slog'], size: 1, apply: addFoes('r', 2) },
  { id: 'five-more-rats', expect: ['harder', 'slog'], size: 3, apply: addFoes('r', 5) },
  { id: 'one-foe', expect: ['easier'], size: 3, apply: dropFoes(1) },
];
export const TUNING_CONTROLS: readonly Plant[] = [
  { id: 'same', expect: 'none', size: 1, apply: nothing },
  { id: 'mirror', expect: 'none', size: 1, apply: layout(mirror) },
  { id: 'flip', expect: 'none', size: 1, apply: layout((g) => [...g].reverse()) },
];

/** Problems only a player who reads can find: the rules are fine, the words are wrong. */
export const READING_PLANTS: readonly Plant[] = [
  {
    id: 'lying-preview',
    expect: ['unfair'],
    size: 2,
    apply: nothing,
    hooks: {
      shown: (t) =>
        t.replace(/(\[\d+\] .*−)(\d)/g, (_, a: string, n: string) => `${a}${Number(n) + 1}`),
    },
  },
  {
    id: 'silent-foes',
    expect: ['unfair'],
    size: 3,
    apply: nothing,
    hooks: {
      shown: (t) =>
        t
          .replace(
            /^( {2}(?:rat|sentry|marginalia|familiar|crate|eel|moth|lamp-moth)\b.*· )[^·\n]+$/gm,
            '$1waiting',
          )
          .replace(/^In danger right now:.*$/m, 'Nobody is in danger right now.'),
    },
  },
];
