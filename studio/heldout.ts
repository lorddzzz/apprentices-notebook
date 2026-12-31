import {
  ACTIONS,
  APPRENTICES,
  BURSTS,
  CHEMISTRY,
  ENEMIES,
  type EnemyId,
  encountersOf,
  MEMBERS,
  MIXES,
  RUNES,
  TUNING,
} from '$data';
import { BRIDGE_FOE_TUNING } from '$data/districts/bridges/enemies';
import { BRIDGE_TUNING } from '$data/districts/bridges/types';
import { FOUNDRY_TUNING } from '$data/districts/foundry';
import { INK_FOE_TUNING } from '$data/districts/inkQuarter/enemies';
import {
  type BattleState,
  type Coord,
  enemies,
  hasState,
  inBoard,
  isAlive,
  isFire,
  members,
  neighbors4,
  standableTile,
  tileAt,
  type Unit,
  unitAt,
} from '$engine';
import { attack, both, enemy, type Grid, layout, type Plant, tuning } from './plants';
import type { RoomRef } from './room';

/**
 * Held-out plants: written without looking at how findings are judged, and labelled by what a
 * person playing the room would say. The labels are fixed: never edit one to suit a measurement.
 */
export interface HeldPlant extends Plant {
  /** Room keys (`canals/1/2`) where a designer would try the change. */
  rooms: string[];
  /** What a player would feel. */
  why: string;
}

type Edit = (ref: RoomRef) => () => void;
type AfterFoes = NonNullable<NonNullable<Plant['hooks']>['afterFoes']>;

// ── Edits ───────────────────────────────────────────────

/** Sets any one field of a data object; the undo restores it, or drops a key that was not there. */
const put =
  (target: object, field: string, value: unknown): Edit =>
  () => {
    const o = target as Record<string, unknown>;
    const had = Object.hasOwn(o, field);
    const was = o[field];
    o[field] = value;
    return () => {
      if (had) o[field] = was;
      else delete o[field];
    };
  };
/** Rewrites a table in place (its readers search the same array each time). */
const table =
  <T>(rows: readonly T[], edit: (was: readonly T[]) => readonly T[]): Edit =>
  () => {
    const live = rows as T[];
    const was = [...live];
    live.splice(0, live.length, ...edit(was));
    return () => {
      live.splice(0, live.length, ...was);
    };
  };
const burstDamage =
  (on: (typeof BURSTS)[number]['on'], damage: number): Edit =>
  (ref) => {
    const row = BURSTS.find((b) => b.on === on);
    if (!row) throw new Error(`No burst on ${on}`);
    return put(row, 'damage', damage)(ref);
  };
const nothing: Edit = () => () => {};
/** A different edit for each of the plant's rooms. */
const perRoom =
  (edits: Readonly<Record<string, Edit>>): Edit =>
  (ref) => {
    const id = `${ref.district}/${ref.room + 1}/${ref.layout + 1}`;
    const edit = edits[id];
    if (!edit) throw new Error(`No edit written for ${id}`);
    return edit(ref);
  };

type Cell = readonly [x: number, y: number];
const tokenAt = (g: Grid, [x, y]: Cell): string => {
  const t = g[y]?.[x];
  if (t === undefined) throw new Error(`No cell ${x},${y}`);
  return t;
};
const write = (g: Grid, [x, y]: Cell, token: string): void => {
  (g[y] as string[])[x] = token;
};
/** Trades what stands on two cells of the board. */
const trade = (a: Cell, b: Cell): Edit =>
  layout((g) => {
    const out = g.map((r) => [...r]);
    write(out, a, tokenAt(g, b));
    write(out, b, tokenAt(g, a));
    return out;
  });
/** Writes a token on an empty cell. */
const place = (at: Cell, token: string): Edit =>
  layout((g) => {
    if (tokenAt(g, at) !== '.') throw new Error(`Cell ${at.join()} is not empty`);
    const out = g.map((r) => [...r]);
    write(out, at, token);
    return out;
  });
/** Fills one row, but for the columns in `gaps`. */
const rowOf = (y: number, token: string, gaps: readonly number[] = []): Edit =>
  layout((g) => g.map((r, j) => (j === y ? r.map((t, x) => (gaps.includes(x) ? t : token)) : r)));

/** Foes that walk, as bare tokens on open floor (not a rope's ringer, not an eel in its lane). */
const WALKERS = ['r', 'x', 't', 'n', 'm'];
/** Sets every walking foe down beside a start point. */
const besideStarts = layout((g) => {
  const out = g.map((r) => [...r]);
  const cells = g.flatMap((r, y) => r.map((_, x): Cell => [x, y]));
  const foes = cells.filter((c) => WALKERS.includes(tokenAt(g, c)));
  const starts = cells.filter((c) => tokenAt(g, c) === 'P');
  const beside = starts.map(([x, y]) =>
    cells.filter(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1),
  );
  foes.forEach((from, i) => {
    for (let n = 0; n < beside.length; n++) {
      const to = beside[(i + n) % beside.length]?.find((c) => tokenAt(out, c) === '.');
      if (!to) continue;
      write(out, to, tokenAt(out, from));
      write(out, from, '.');
      return;
    }
  });
  return out;
});

// ── Things done behind the player's back, as the foes finish ────

/** Runs only while the fight goes on. */
const quietly =
  (step: (s: BattleState) => BattleState): AfterFoes =>
  (s) =>
    s.phase === 'player' ? step(s) : s;
const change = (s: BattleState, id: string, patch: Partial<Unit>): BattleState => ({
  ...s,
  units: s.units.map((u) => (u.id === id ? ({ ...u, ...patch } as Unit) : u)),
});
const free = (s: BattleState, c: Coord): boolean =>
  standableTile(s, c) && !unitAt(s, c) && !isFire(tileAt(s, c));
const apart = (a: Coord, b: Coord): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Every other round one apprentice on or beside a slick loses 1 HP, and nothing says so. */
const oilStings = quietly((s) => {
  if (s.round % 2 !== 0) return s;
  const near = (c: Coord): boolean =>
    [c, ...neighbors4(c)].some((n) => inBoard(s, n) && hasState(tileAt(s, n), 'slick'));
  const who = members(s).find((m) => isAlive(m) && m.hp > 1 && near(m.pos));
  return who ? change(s, who.id, { hp: who.hp - 1 }) : s;
});
/** Every hurt foe is 2 HP better each round. */
const foesMend = quietly((s) => ({
  ...s,
  units: s.units.map((u) =>
    u.kind === 'enemy' && isAlive(u) && u.hp < u.maxHp
      ? { ...u, hp: Math.min(u.maxHp, u.hp + 2) }
      : u,
  ),
}));
/** After the foes have shown their aims, one apprentice slides a tile toward the nearest of them. */
const dragged = quietly((s) => {
  const who = members(s).filter(isAlive);
  const m = who[s.round % Math.max(1, who.length)];
  if (!m) return s;
  const gap = (c: Coord): number =>
    Math.min(
      ...enemies(s)
        .filter(isAlive)
        .map((e) => apart(e.pos, c)),
    );
  const to = neighbors4(m.pos).find((c) => free(s, c) && gap(c) < gap(m.pos));
  return to ? change(s, m.id, { pos: { ...to } }) : s;
});
/** Every other round one apprentice cannot move or act, with no foe, state or word behind it. */
const turnLost = quietly((s) => {
  if (s.round % 2 !== 0) return s;
  const who = members(s).filter(isAlive);
  const m = who[(s.round / 2) % Math.max(1, who.length)];
  return m ? change(s, m.id, { moved: true, acted: true }) : s;
});
/** Each round one dead foe is back on its feet at half its HP. */
const deadRise = quietly((s) => {
  const e = enemies(s).find((u) => u.hp <= 0 && !u.out && !u.bystander && free(s, u.pos));
  return e ? change(s, e.id, { hp: Math.ceil(e.maxHp / 2), intent: null, stunned: false }) : s;
});

// ── The plants ──────────────────────────────────────────

export const HELD_PLANTS: readonly HeldPlant[] = [
  // Subtle
  {
    id: 'rats-run-5',
    expect: ['harder'],
    size: 1,
    apply: enemy('rat', 'move', 5),
    rooms: ['seam/3/2', 'canals/1/2', 'bathhouses/1/1'],
    why: 'The rats are on you a turn sooner than they should be.',
  },
  {
    id: 'kinds-never-mix',
    expect: ['flatChemistry'],
    size: 1,
    apply: table(MIXES, () => []),
    rooms: ['seam/2/1', 'inkQuarter/2/1', 'bathhouses/2/1'],
    why: 'Oil on ink or on steam only covers it up; the board never makes anything new.',
  },
  {
    id: 'soft-walls',
    expect: ['fewerChoices'],
    size: 1,
    apply: both(tuning('crushBase', 0), tuning('crushPerTile', 0), tuning('crushStruck', 0)),
    rooms: ['seam/3/3', 'inkQuarter/4/2', 'foundry/4/3'],
    why: 'Shoving a foe into a wall does nothing, so the shove is hardly worth a turn.',
  },
  {
    id: 'oil-stings',
    expect: ['unfair'],
    size: 1,
    apply: nothing,
    hooks: { afterFoes: oilStings },
    rooms: ['seam/2/2', 'canals/1/3', 'bathhouses/1/2'],
    why: 'Now and then someone near oil is 1 HP short and nothing on screen explains it.',
  },
  {
    id: 'frail-pair',
    expect: ['harder'],
    size: 1,
    apply: both(
      put(APPRENTICES.draughtsman, 'hp', 5),
      put(MEMBERS.draughtsman, 'hp', 5),
      put(APPRENTICES.stoker, 'hp', 6),
      put(MEMBERS.stoker, 'hp', 6),
    ),
    rooms: ['inkQuarter/2/2', 'foundry/2/3', 'cartographers/1/2'],
    why: 'The pair go down one hit earlier than you count on.',
  },
  {
    id: 'eel-nips',
    expect: ['easier'],
    size: 1,
    apply: attack('lunge', 'damage', 1),
    rooms: ['canals/1/1', 'canals/2/2', 'canals/3/1'],
    why: 'The eel is no worse than a rat, so the waterside stops being a place to fear.',
  },
  {
    id: 'stout-steam-folk',
    expect: ['slog', 'harder'],
    size: 1,
    apply: both(enemy('dissolvedBather', 'hp', 6), enemy('boilerman', 'hp', 6)),
    rooms: ['bathhouses/2/1', 'bathhouses/3/1', 'bathhouses/4/2'],
    why: 'The bathers and the boilerman each want one more cast than feels right.',
  },
  {
    id: 'hot-oil',
    expect: ['oneAnswer', 'easier'],
    size: 1,
    apply: burstDamage('slick', 3),
    rooms: ['bathhouses/2/2', 'canals/3/2', 'foundry/1/3'],
    why: 'Lit oil finishes the middling foes in one cast, so there is little reason to try more.',
  },

  // Clear
  {
    id: 'clapper-rooted',
    expect: ['easier'],
    size: 2,
    apply: enemy('clapper', 'move', 0),
    rooms: ['foundry/1/1', 'foundry/2/1', 'foundry/3/3'],
    why: 'The walking bell never walks; keep a tile away and its big bump never comes.',
  },
  {
    id: 'long-chalk',
    expect: ['fewerChoices', 'harder'],
    size: 2,
    apply: both(put(BRIDGE_FOE_TUNING, 'chalkRounds', 4), put(BRIDGE_TUNING, 'chalkRange', 9)),
    rooms: ['bridges/1/1', 'bridges/2/2', 'bridges/3/1'],
    why: 'One chalk circle from across the span and an apprentice stands still for three turns.',
  },
  {
    id: 'cold-fire',
    expect: ['flatChemistry', 'slog', 'harder'],
    size: 2,
    apply: both(burstDamage('slick', 0), tuning('fireDamage', 0)),
    rooms: ['seam/2/3', 'canals/1/3', 'bridges/2/2'],
    why: 'Oil lights up and hurts nobody, so the stoker only pokes at things for 1.',
  },
  {
    id: 'one-gap',
    expect: ['fewerChoices', 'oneAnswer'],
    size: 2,
    apply: perRoom({
      'inkQuarter/2/1': rowOf(5, '=', [2]),
      'bathhouses/2/1': rowOf(5, '=', [2]),
      'cartographers/2/2': rowOf(2, '=', [1]),
    }),
    rooms: ['inkQuarter/2/1', 'bathhouses/2/1', 'cartographers/2/2'],
    why: 'A brass wall with one door: you stand at the door and shoot what comes, every time.',
  },
  {
    id: 'foes-mend',
    expect: ['slog', 'unfair', 'harder'],
    size: 2,
    apply: nothing,
    hooks: { afterFoes: foesMend },
    rooms: ['canals/3/3', 'foundry/1/2', 'inkQuarter/4/3'],
    why: 'Foes you nearly finished are healthy again next turn, and nothing told you.',
  },
  {
    id: 'dragged-in',
    expect: ['unfair', 'broken'],
    size: 2,
    apply: nothing,
    hooks: { afterFoes: dragged },
    rooms: ['cartographers/1/1', 'bridges/1/2', 'inkQuarter/3/1'],
    why: 'Your apprentice is not on the tile you left them on, but one step nearer the foe.',
  },
  {
    id: 'fog-wall',
    expect: ['fewerChoices', 'slog', 'nothingToDo'],
    size: 2,
    apply: perRoom({
      'canals/2/3': rowOf(6, '@~'),
      'foundry/3/1': rowOf(4, '@~'),
      'inkQuarter/2/3': rowOf(6, '@~'),
    }),
    rooms: ['canals/2/3', 'foundry/3/1', 'inkQuarter/2/3'],
    why: 'Every bolt stops in a bank of steam that keeps coming back; turns pass with no target.',
  },
  {
    id: 'dumb-bells',
    expect: ['flatChemistry', 'easier'],
    size: 2,
    apply: both(put(FOUNDRY_TUNING, 'pulseDamage', 0), put(FOUNDRY_TUNING, 'pulsePush', 0)),
    rooms: ['foundry/1/3', 'foundry/2/2', 'foundry/4/1'],
    why: 'The bells ring and nothing happens, for you or for the ringers.',
  },
  {
    id: 'shove-4',
    expect: ['oneAnswer', 'easier'],
    size: 2,
    apply: tuning('shoveTiles', 4),
    rooms: ['canals/1/1', 'bridges/1/3', 'foundry/1/1'],
    why: 'A plain shove hurls anything over the edge or into a wall; why cast at all?',
  },
  {
    id: 'turn-lost',
    expect: ['broken', 'unfair', 'nothingToDo'],
    size: 2,
    apply: nothing,
    hooks: { afterFoes: turnLost },
    rooms: ['canals/3/1', 'bridges/3/3', 'cartographers/4/1'],
    why: 'Every other round one of the two is greyed out from the start, for no reason given.',
  },
  {
    id: 'bare-floor',
    expect: ['flatChemistry', 'fewerChoices'],
    size: 2,
    apply: layout((g) => g.map((r) => r.map((t) => t.replace(/[oi=@~]/g, '') || '.'))),
    rooms: ['seam/2/1', 'seam/3/2', 'bathhouses/3/2'],
    why: 'An empty box: no oil to light, no steam, no brass to hide behind.',
  },

  // Glaring
  {
    id: 'letter-bombs',
    expect: ['harder'],
    size: 3,
    apply: put(INK_FOE_TUNING, 'deadLetterBurst', 4),
    rooms: ['inkQuarter/1/2', 'inkQuarter/2/1', 'inkQuarter/3/3'],
    why: 'Two letters get through and an apprentice is gone.',
  },
  {
    id: 'lead-boots',
    expect: ['fewerChoices', 'nothingToDo', 'harder'],
    size: 3,
    apply: both(put(MEMBERS.draughtsman, 'move', 1), put(MEMBERS.stoker, 'move', 1)),
    rooms: ['foundry/3/1', 'bridges/1/1', 'cartographers/2/1'],
    why: 'One step a turn: you cannot get into line, get away, or get anywhere.',
  },
  {
    id: 'two-bolts',
    expect: ['nothingToDo', 'fewerChoices', 'slog', 'harder'],
    size: 3,
    apply: put(RUNES.bolt, 'charges', 2),
    rooms: ['canals/4/2', 'inkQuarter/4/1', 'foundry/4/1'],
    why: 'The spells run dry on turn two and the rest of the fight is shoving.',
  },
  {
    id: 'face-to-face',
    expect: ['harder', 'unfair'],
    size: 3,
    apply: besideStarts,
    rooms: ['inkQuarter/1/2', 'bathhouses/1/1', 'canals/3/2'],
    why: 'The room opens with the foes already at your elbow.',
  },
  {
    id: 'sealed-room',
    expect: ['broken', 'nothingToDo'],
    size: 3,
    apply: perRoom({
      'inkQuarter/1/1': rowOf(3, 'w>h'),
      'bathhouses/1/1': rowOf(4, 'w>h'),
      'canals/2/3': rowOf(5, 'w>h'),
    }),
    rooms: ['inkQuarter/1/1', 'bathhouses/1/1', 'canals/2/3'],
    why: 'An iron grate cuts the room in two; nothing can cross it and the fight cannot be won.',
  },
  {
    id: 'dead-rise',
    expect: ['slog', 'harder', 'unfair'],
    size: 3,
    apply: nothing,
    hooks: { afterFoes: deadRise },
    rooms: ['seam/1/2', 'canals/2/1', 'bathhouses/1/2'],
    why: 'Every foe you drop is standing there again a round later.',
  },
  {
    id: 'oil-everywhere',
    expect: ['oneAnswer', 'easier'],
    size: 3,
    apply: layout((g) =>
      g.map((r) => r.map((t) => (t === '.' ? 'o' : /^[rx]$/.test(t) ? `${t}o` : t))),
    ),
    rooms: ['inkQuarter/1/3', 'seam/1/1', 'canals/1/2'],
    why: 'The whole floor is oil: one spark and the room is over.',
  },
  {
    id: 'idle-guild',
    expect: ['easier'],
    size: 3,
    apply: both(
      put(ENEMIES.surveyor, 'behaviour', undefined),
      put(ENEMIES.eraser, 'behaviour', undefined),
      put(ENEMIES.tracer, 'behaviour', undefined),
    ),
    rooms: ['cartographers/1/3', 'cartographers/2/3', 'cartographers/3/2'],
    why: 'The guild never moves or does a thing; you pick them off as you please.',
  },
];

// ── Controls ────────────────────────────────────────────

const NEW_NAMES: Partial<Record<EnemyId, string>> = {
  rat: 'cellar mouse',
  eel: 'lamprey',
  sorter: 'clerk',
  deadLetter: 'lost letter',
  attendant: 'usher',
  boilerman: 'fireman',
};

export const HELD_CONTROLS: readonly HeldPlant[] = [
  // The same fight
  {
    id: 'half-turn',
    expect: 'none',
    size: 1,
    apply: layout((g) => g.map((r) => [...r].reverse()).reverse()),
    rooms: ['inkQuarter/1/1', 'bathhouses/1/2', 'foundry/2/2'],
    why: 'The same board seen from the other side of the table.',
  },
  {
    id: 'transposed',
    expect: 'none',
    size: 1,
    apply: layout((g) => (g[0] ?? []).map((_, x) => g.map((r) => r[x] as string))),
    rooms: ['seam/2/1', 'seam/2/2', 'foundry/2/1'],
    why: 'Rows become columns; every distance is the same.',
  },
  {
    id: 'renamed-foes',
    expect: 'none',
    size: 1,
    apply: both(
      ...Object.entries(NEW_NAMES).map(([id, name]) => put(ENEMIES[id as EnemyId], 'name', name)),
    ),
    rooms: ['canals/1/1', 'inkQuarter/2/2', 'bathhouses/1/3'],
    why: 'Other words on the same foes.',
  },
  {
    id: 'absent-foes',
    expect: 'none',
    size: 1,
    apply: both(
      enemy('sentry', 'hp', 30),
      attack('line', 'damage', 9),
      enemy('familiar', 'move', 6),
      attack('spit', 'damage', 7),
    ),
    rooms: ['canals/1/2', 'bridges/2/1', 'cartographers/3/1'],
    why: 'Foes that never come to this room are much stronger.',
  },
  {
    id: 'unread-runes',
    expect: 'none',
    size: 1,
    apply: both(
      tuning('guardShield', 5),
      tuning('vatRange', 3),
      put(ACTIONS, 'sentenceTiles', 4),
      put(ACTIONS, 'levyShieldPerMark', 3),
    ),
    rooms: ['bridges/2/2', 'foundry/2/3', 'seam/3/2'],
    why: 'Runes that nobody has on their page are stronger.',
  },
  {
    id: 'tables-reordered',
    expect: 'none',
    size: 1,
    apply: both(
      table(MIXES, (rows) => [...rows].reverse()),
      table(BURSTS, (rows) => [...rows].reverse()),
    ),
    rooms: ['seam/2/3', 'canals/2/2', 'bathhouses/2/3'],
    why: 'The same rules, written in another order.',
  },
  {
    id: 'corner-lamp',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'canals/1/3': place([4, 0], 'l'),
      'foundry/3/3': place([0, 0], 'l'),
      'seam/3/3': place([6, 0], 'l'),
    }),
    rooms: ['canals/1/3', 'foundry/3/3', 'seam/3/3'],
    why: 'A lamp in a far corner, which means nothing without a lamp-mother.',
  },
  {
    id: 'unused-brass',
    expect: 'none',
    size: 1,
    apply: both(
      put(CHEMISTRY, 'kettleHeat', 2),
      put(CHEMISTRY, 'wallHits', 3),
      put(CHEMISTRY, 'coilReach', 2),
    ),
    rooms: ['canals/3/2', 'inkQuarter/3/2', 'bridges/1/1'],
    why: 'Kettles and Walls are a touch stronger, but nobody here can make one.',
  },
  {
    id: 'richer-shelf',
    expect: 'none',
    size: 1,
    apply: both(
      (ref) => put(encountersOf(ref.district)[ref.room] ?? {}, 'title', 'The back room')(ref),
      put(TUNING, 'offersPerWin', 4),
      put(TUNING, 'duplicateInk', 2),
    ),
    rooms: ['canals/3/1', 'inkQuarter/4/2', 'cartographers/1/3'],
    why: 'A new title and one more card after the win; the fight is the same.',
  },

  // Different, and no worse
  {
    id: 'oil-one-over',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'seam/2/1': trade([0, 2], [3, 2]),
      'canals/1/3': trade([1, 2], [2, 2]),
      'seam/1/2': trade([0, 3], [3, 3]),
    }),
    rooms: ['seam/2/1', 'canals/1/3', 'seam/1/2'],
    why: 'The patch of oil lies one tile to the right.',
  },
  {
    id: 'eel-further-along',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'canals/2/1': trade([2, 4], [2, 3]),
      'canals/3/2': trade([4, 3], [3, 3]),
      'canals/3/3': trade([4, 4], [5, 4]),
    }),
    rooms: ['canals/2/1', 'canals/3/2', 'canals/3/3'],
    why: 'The eel starts one tile along its lane, still beside nobody.',
  },
  {
    id: 'start-one-over',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'bathhouses/1/1': trade([0, 6], [1, 6]),
      'inkQuarter/1/2': trade([0, 5], [1, 5]),
      'foundry/3/2': trade([0, 6], [1, 6]),
    }),
    rooms: ['bathhouses/1/1', 'inkQuarter/1/2', 'foundry/3/2'],
    why: 'One of the start points is a tile further in.',
  },
  {
    id: 'foe-one-over',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'foundry/3/1': trade([0, 0], [1, 0]),
      'inkQuarter/4/1': trade([4, 0], [5, 0]),
      'cartographers/1/2': trade([2, 0], [3, 0]),
    }),
    rooms: ['foundry/3/1', 'inkQuarter/4/1', 'cartographers/1/2'],
    why: 'One foe on the far wall starts a tile to the side.',
  },
  {
    id: 'one-more-plate',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'seam/3/1': place([5, 5], '='),
      'bathhouses/2/3': place([0, 4], '='),
      'canals/3/3': place([6, 2], '='),
    }),
    rooms: ['seam/3/1', 'bathhouses/2/3', 'canals/3/3'],
    why: 'One brass plate by the side wall: a little cover, nobody in its way.',
  },
];
