import { APPRENTICES, ATTACKS, BURSTS, ENEMIES, encountersOf, MEMBERS, TUNING } from '$data';
import { HEAT } from '$data/districts/bathhouses/types';
import { CARTOGRAPHERS_FOE_TUNING } from '$data/districts/cartographers/foes';
import { FOUNDRY_TUNING } from '$data/districts/foundry';
import { INK_FOE_TUNING } from '$data/districts/inkQuarter/enemies';
import { type BattleState, isAlive, members } from '$engine';
import type { HeldPlant } from './heldout';
import { both, enemy, type Grid, layout, tuning } from './plants';
import type { RoomRef } from './room';

/**
 * The blind set: written without looking at the players, the judge or any result, mostly as slips
 * a hurried designer makes while drawing a room. Labels are final: never edit one to suit a
 * measurement, and never tune anything on this set.
 */

type Edit = (ref: RoomRef) => () => void;
type Cell = readonly [x: number, y: number];
type Paint = readonly [x: number, y: number, token: string];

// ── Edits ───────────────────────────────────────────────

/** Sets one field of a data object; the undo puts it back. */
const put =
  (target: object, field: string, value: unknown): Edit =>
  () => {
    const o = target as Record<string, unknown>;
    if (!Object.hasOwn(o, field)) throw new Error(`No field ${field}`);
    const was = o[field];
    o[field] = value;
    return () => {
      o[field] = was;
    };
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

const at = (g: Grid, x: number, y: number): string => {
  const t = g[y]?.[x];
  if (t === undefined) throw new Error(`No cell ${x},${y}`);
  return t;
};
const write = (g: Grid, x: number, y: number, token: string): void => {
  at(g, x, y);
  (g[y] as string[])[x] = token;
};
/** Draws over cells, in order. */
const paint = (...cells: readonly Paint[]): Edit =>
  layout((g) => {
    const out = g.map((r) => [...r]);
    for (const [x, y, token] of cells) write(out, x, y, token);
    return out;
  });
/** Moves what is drawn on one cell to another, trading the two. */
const move = (...pairs: readonly (readonly [Cell, Cell])[]): Edit =>
  layout((g) => {
    const out = g.map((r) => [...r]);
    for (const [[ax, ay], [bx, by]] of pairs) {
      const a = at(out, ax, ay);
      write(out, ax, ay, at(out, bx, by));
      write(out, bx, by, a);
    }
    return out;
  });
/** Rubs out every start point and draws them again elsewhere, on whatever lies there. */
const startsAt = (...cells: readonly Cell[]): Edit =>
  layout((g) => {
    const out = g.map((r) => r.map((t) => (t.startsWith('P') ? t.slice(1) || '.' : t)));
    for (const [x, y] of cells) {
      const t = at(out, x, y);
      write(out, x, y, t === '.' ? 'P' : `P${t}`);
    }
    return out;
  });
const cells = (xs: readonly number[], ys: readonly number[], token: string): Paint[] =>
  ys.flatMap((y) => xs.map((x): Paint => [x, y, token]));
/** One row of brass right across the room, but for one gap. */
const brassRow = (y: number, gap: number): Edit =>
  layout((g) => g.map((r, j) => (j === y ? r.map((_, x) => (x === gap ? '.' : '=')) : r)));

const NEXT_TO: readonly Cell[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
/** Brass on every free tile beside a start point. */
const brickedStarts = layout((g) => {
  const out = g.map((r) => [...r]);
  g.forEach((r, y) => {
    r.forEach((t, x) => {
      if (t !== 'P') return;
      for (const [dx, dy] of NEXT_TO)
        if (g[y + dy]?.[x + dx] === '.') write(out, x + dx, y + dy, '=');
    });
  });
  return out;
});
/** The bottom `rows` rows drawn in pencil, start points and all. */
const pencilledFoot = (rows: number): Edit =>
  layout((g) =>
    g.map((r, y) =>
      y < g.length - rows
        ? r
        : r.map((t) => (t === '.' ? '{pencil}' : t === 'P' ? 'P{pencil}' : t)),
    ),
  );
const noPier = layout((g) => {
  const thin = g.some((r) => r.some((t) => t.includes('{span:1}')));
  return g.map((r) => r.map((t) => (t === '{pier}' ? (thin ? '{span:1}' : '{span}') : t)));
});

/** Every other round one apprentice's fullest spell is a charge short, and nothing says so. */
const inkLeaks = (s: BattleState): BattleState => {
  if (s.phase !== 'player' || s.round % 2 !== 0) return s;
  const who = members(s).filter(isAlive);
  const m = who[(s.round / 2) % Math.max(1, who.length)];
  const fullest = m && Object.entries(m.charges).sort((a, b) => b[1] - a[1])[0];
  if (!m || !fullest || fullest[1] < 1) return s;
  const charges = { ...m.charges, [fullest[0]]: fullest[1] - 1 };
  return { ...s, units: s.units.map((u) => (u.id === m.id ? { ...m, charges } : u)) };
};

const burst = (on: (typeof BURSTS)[number]['on'], damage: number): Edit => {
  const row = BURSTS.find((b) => b.on === on);
  if (!row) throw new Error(`No burst on ${on}`);
  return put(row, 'damage', damage);
};
/** Edits another layout of the same room, which this fight never shows. */
const nextDoor =
  (edit: Edit): Edit =>
  (ref) => {
    const n = encountersOf(ref.district)[ref.room]?.variants.length ?? 1;
    return edit({ ...ref, layout: (ref.layout + 1) % n });
  };
const variantName =
  (name: string): Edit =>
  (ref) =>
    put(encountersOf(ref.district)[ref.room]?.variants[ref.layout] ?? {}, 'name', name)(ref);
/** The same tokens, padded into straight columns. */
const straightColumns: Edit = (ref) => {
  const v = encountersOf(ref.district)[ref.room]?.variants[ref.layout];
  if (!v) throw new Error('No such room');
  const g = v.layout.split('\n').map((r) => r.trim().split(/\s+/));
  const wide = Math.max(...g.flat().map((t) => t.length));
  const text = g.map((r) => `  ${r.map((t) => t.padEnd(wide)).join('  ')}`).join('\n');
  return put(v, 'layout', text)(ref);
};
/** An empty row above the room, behind the foes. */
const higherCeiling = layout((g) => [(g[0] ?? []).map(() => '.'), ...g]);

// ── The problems ────────────────────────────────────────

export const BLIND_PLANTS: readonly HeldPlant[] = [
  // Subtle
  {
    id: 'b-props-in-the-corner',
    expect: ['flatChemistry', 'fewerChoices'],
    size: 1,
    apply: perRoom({
      'seam/2/1': paint(
        ...cells([0, 1, 2], [2], '.'),
        ...cells([2, 3, 4, 5], [3], '.'),
        ...cells([1, 2], [5], '.'),
        ...cells([0], [0, 1], 'o'),
        ...cells([2, 3], [0], '@~'),
        [5, 0, '='],
      ),
      'seam/2/3': paint(
        ...cells([2, 3, 4], [2], '.'),
        ...cells([1, 2, 3], [4], '.'),
        ...cells([3, 4], [5], '.'),
        ...cells([0, 1], [0], 'o'),
        ...cells([2, 3], [0], '@~'),
        [5, 0, '='],
      ),
      'bathhouses/2/3': paint(
        [0, 2, '.'],
        [1, 2, '.'],
        [2, 2, '.'],
        [3, 2, 's'],
        [3, 1, '.'],
        [0, 0, '@'],
        [1, 0, 'c'],
        [0, 1, '~'],
      ),
    }),
    rooms: ['seam/2/1', 'seam/2/3', 'bathhouses/2/3'],
    why: 'The oil, steam and brass sit in a far corner where nobody ever stands.',
  },
  {
    id: 'b-wrong-letter',
    expect: ['harder', 'slog'],
    size: 1,
    apply: perRoom({
      'seam/2/2': paint([3, 0, 'b']),
      'canals/2/1': paint([0, 0, 'n']),
      'bathhouses/1/3': paint([4, 0, 't']),
    }),
    rooms: ['seam/2/2', 'canals/2/1', 'bathhouses/1/3'],
    why: 'One of the small fry was typed as an elite, so an early room bites like a late one.',
  },
  {
    id: 'b-wide-canal',
    expect: ['fewerChoices', 'harder'],
    size: 1,
    apply: perRoom({
      'canals/1/1': both(
        startsAt([1, 6], [4, 6], [0, 8], [4, 8]),
        paint(...cells([3], [0, 1, 2, 3, 4, 5, 6, 7, 8], 'wv')),
      ),
      'canals/1/3': both(
        startsAt([1, 6], [4, 6], [0, 8], [1, 8]),
        paint(...cells([2], [0, 1, 2, 3, 4, 5, 6, 7, 8], 'wv')),
      ),
      'canals/3/2': both(
        startsAt([1, 5], [5, 5], [0, 6], [2, 6], [5, 6]),
        paint(...cells([0, 1, 2, 3, 4, 5, 6], [4], 'w<')),
      ),
    }),
    rooms: ['canals/1/1', 'canals/1/3', 'canals/3/2'],
    why: 'The canal is a tile wider: less quay to stand on, and the eel is beside more of it.',
  },
  {
    id: 'b-starts-too-far-up',
    expect: ['harder'],
    size: 1,
    apply: perRoom({
      'inkQuarter/2/1': startsAt([0, 5], [2, 5], [4, 5], [5, 6]),
      'bathhouses/2/2': startsAt([1, 5], [3, 5], [5, 5], [0, 6], [4, 6]),
      'cartographers/1/2': startsAt([0, 4], [5, 4], [1, 5], [4, 5]),
    }),
    rooms: ['inkQuarter/2/1', 'bathhouses/2/2', 'cartographers/1/2'],
    why: 'You start two rows nearer, so the foes are on you before you have set anything up.',
  },
  {
    id: 'b-long-legs',
    expect: ['easier'],
    size: 1,
    apply: both(put(MEMBERS.draughtsman, 'move', 5), put(MEMBERS.stoker, 'move', 5)),
    rooms: ['bridges/1/3', 'cartographers/1/1', 'inkQuarter/3/2'],
    why: 'Five steps a turn: you always get into line and always get away.',
  },
  {
    id: 'b-ink-leaks',
    expect: ['unfair', 'nothingToDo', 'fewerChoices'],
    size: 1,
    apply: nothing,
    hooks: { afterFoes: inkLeaks },
    rooms: ['seam/3/2', 'canals/2/2', 'foundry/4/2'],
    why: 'A spell has fewer casts left than you counted, and nothing on screen took them.',
  },
  {
    id: 'b-sharp-ink',
    expect: ['easier', 'oneAnswer'],
    size: 1,
    apply: burst('mark', 5),
    rooms: ['foundry/1/2', 'canals/4/2', 'bathhouses/4/2'],
    why: 'Ink, then a spark, drops nearly anything; there is no need for a second idea.',
  },
  {
    id: 'b-heavy-tracing',
    expect: ['harder'],
    size: 1,
    apply: put(CARTOGRAPHERS_FOE_TUNING.tracer, 'strike', 3),
    rooms: ['cartographers/2/1', 'cartographers/3/2', 'cartographers/3/3'],
    why: 'Your own shots come back at you three times as hard as they should.',
  },

  // Clear
  {
    id: 'b-dead-end-start',
    expect: ['fewerChoices', 'nothingToDo', 'harder'],
    size: 2,
    apply: perRoom({
      'inkQuarter/2/2': both(
        startsAt([5, 5], [5, 6], [5, 7], [5, 8]),
        paint(...cells([4], [5, 6, 7, 8], '=')),
      ),
      'bathhouses/2/2': both(
        startsAt([0, 5], [0, 6], [0, 7], [0, 8]),
        paint(...cells([1], [5, 6, 7, 8], '=')),
      ),
      'foundry/2/2': both(
        startsAt([5, 3], [5, 4], [5, 5], [5, 6]),
        paint(...cells([4], [3, 5, 6], '=')),
      ),
    }),
    rooms: ['inkQuarter/2/2', 'bathhouses/2/2', 'foundry/2/2'],
    why: 'You start in a passage one tile wide with one way out, and whoever is behind waits.',
  },
  {
    id: 'b-stalls',
    expect: ['fewerChoices', 'oneAnswer'],
    size: 2,
    apply: perRoom({
      'inkQuarter/2/1': paint(
        ...cells([1, 4], [3, 4, 5, 6], '='),
        ...cells([2, 3], [4], '{return}'),
      ),
      'bathhouses/1/1': paint(...cells([1, 3], [3, 4, 5], '='), ...cells([5], [4, 5], '=')),
      'bridges/3/1': paint(...cells([2, 4], [4, 5, 6], '={span}')),
    }),
    rooms: ['inkQuarter/2/1', 'bathhouses/1/1', 'bridges/3/1'],
    why: 'Brass partitions cut the approach into narrow lanes: pick one and shoot straight up it.',
  },
  {
    id: 'b-vents-underfoot',
    expect: ['fewerChoices', 'unfair', 'harder'],
    size: 2,
    apply: perRoom({
      'bathhouses/1/2': paint([0, 6, '@~'], [2, 6, '@~'], [4, 6, '@~'], [1, 7, '@~']),
      'bathhouses/2/1': paint([1, 7, '@~'], [4, 7, '@~'], [2, 8, '@~'], [3, 8, '@~']),
      'bathhouses/4/3': paint([1, 8, '@~'], [3, 8, '@~'], [5, 8, '@~'], [3, 7, '@~']),
    }),
    rooms: ['bathhouses/1/2', 'bathhouses/2/1', 'bathhouses/4/3'],
    why: 'Steam vents between the start points: you begin in a fog you cannot shoot out of.',
  },
  {
    id: 'b-elite-forgotten',
    expect: ['easier', 'nothingToDo'],
    size: 2,
    apply: perRoom({
      'seam/3/3': paint([0, 0, '.']),
      'bathhouses/4/1': paint([3, 0, '.'], [5, 2, '.']),
      'bridges/4/1': paint([3, 1, '{span}'], [2, 0, '{span}']),
    }),
    rooms: ['seam/3/3', 'bathhouses/4/1', 'bridges/4/1'],
    why: 'The foe the room was built around was never put on the board.',
  },
  {
    id: 'b-bells-out-of-the-way',
    expect: ['flatChemistry', 'fewerChoices'],
    size: 2,
    apply: perRoom({
      'foundry/1/2': move(
        [
          [0, 2],
          [2, 0],
        ],
        [
          [2, 4],
          [2, 1],
        ],
        [
          [3, 4],
          [4, 3],
        ],
      ),
      'foundry/2/2': move(
        [
          [2, 1],
          [1, 0],
        ],
        [
          [1, 3],
          [2, 0],
        ],
        [
          [4, 4],
          [5, 0],
        ],
      ),
      'foundry/4/1': move(
        [
          [1, 2],
          [0, 0],
        ],
        [
          [4, 2],
          [3, 0],
        ],
        [
          [1, 4],
          [1, 0],
        ],
        [
          [4, 4],
          [4, 0],
        ],
      ),
    }),
    rooms: ['foundry/1/2', 'foundry/2/2', 'foundry/4/1'],
    why: 'The bells hang along the back wall, so ringing one never touches anybody.',
  },
  {
    id: 'b-start-on-pencil',
    expect: ['harder', 'unfair', 'fewerChoices'],
    size: 2,
    apply: pencilledFoot(3),
    rooms: ['cartographers/1/2', 'cartographers/2/3', 'cartographers/3/1'],
    why: 'The floor you start on is still pencil and gets rubbed out from under you.',
  },
  {
    id: 'b-thick-skins',
    expect: ['easier'],
    size: 2,
    apply: both(
      put(APPRENTICES.draughtsman, 'hp', 16),
      put(MEMBERS.draughtsman, 'hp', 16),
      put(APPRENTICES.stoker, 'hp', 18),
      put(MEMBERS.stoker, 'hp', 18),
    ),
    rooms: ['canals/3/1', 'inkQuarter/4/3', 'seam/3/1'],
    why: 'Both apprentices can take far more than the room can deal, so nothing worries you.',
  },
  {
    id: 'b-stern-clerks',
    expect: ['harder'],
    size: 2,
    apply: put(INK_FOE_TUNING, 'sorterFile', 4),
    rooms: ['inkQuarter/2/3', 'inkQuarter/4/1', 'inkQuarter/4/2'],
    why: 'A clerk takes most of an apprentice with one stroke.',
  },

  // Glaring
  {
    id: 'b-foe-behind-bars',
    expect: ['broken', 'nothingToDo', 'slog'],
    size: 3,
    apply: perRoom({
      'canals/1/2': paint(
        [3, 0, 'w>h'],
        [4, 1, 'w>h'],
        [3, 1, 'w>h'],
        [2, 0, 'w>h'],
        [4, 2, 'w>h'],
      ),
      'inkQuarter/1/1': paint(
        [1, 0, 'w>h'],
        [0, 1, 'w>h'],
        [1, 1, 'w>h'],
        [2, 0, 'w>h'],
        [0, 2, 'w>h'],
      ),
      'foundry/2/3': paint(
        [5, 0, 'w>h'],
        [4, 1, 'w>h'],
        [5, 2, 'w>h'],
        [4, 0, 'w>h'],
        [4, 2, 'w>h'],
      ),
    }),
    rooms: ['canals/1/2', 'inkQuarter/1/1', 'foundry/2/3'],
    why: 'The last foe sits behind iron grates in a corner and nothing you have gets to it.',
  },
  {
    id: 'b-bricked-in',
    expect: ['broken', 'nothingToDo', 'fewerChoices', 'slog'],
    size: 3,
    apply: brickedStarts,
    rooms: ['seam/3/1', 'inkQuarter/2/2', 'bathhouses/2/3'],
    why: 'Every start point has brass on all sides: you cannot take a step.',
  },
  {
    id: 'b-all-on-one-slick',
    expect: ['oneAnswer', 'easier'],
    size: 3,
    apply: perRoom({
      'seam/1/2': paint([0, 0, '.'], [5, 3, '.'], [1, 5, '.'], ...cells([0, 1, 2], [3], 'ro')),
      'seam/1/3': paint([1, 1, '.'], [4, 1, '.'], [2, 4, '.'], ...cells([5], [3, 4, 5], 'ro')),
      'inkQuarter/1/2': paint(
        [4, 0, '.'],
        [5, 2, '.'],
        [4, 3, '.'],
        [3, 4, '.'],
        ...cells([1, 2, 3], [0, 1], 'xo'),
      ),
    }),
    rooms: ['seam/1/2', 'seam/1/3', 'inkQuarter/1/2'],
    why: 'All the foes stand shoulder to shoulder in one patch of oil: one spark ends the room.',
  },
  {
    id: 'b-switchbacks',
    expect: ['slog', 'fewerChoices', 'nothingToDo', 'oneAnswer'],
    size: 3,
    apply: perRoom({
      'bathhouses/3/1': both(brassRow(3, 6), brassRow(6, 0)),
      'inkQuarter/1/1': both(brassRow(3, 5), brassRow(5, 0)),
      'seam/3/3': both(brassRow(2, 6), brassRow(5, 0)),
    }),
    rooms: ['bathhouses/3/1', 'inkQuarter/1/1', 'seam/3/3'],
    why: 'Two brass walls with gaps at opposite ends: turns of trudging back and forth.',
  },
  {
    id: 'b-start-in-the-canal',
    expect: ['harder', 'unfair'],
    size: 3,
    apply: perRoom({
      'canals/1/2': startsAt([0, 4], [1, 4], [3, 4], [4, 4]),
      'canals/2/2': startsAt([2, 7], [3, 7], [2, 5], [3, 6]),
      'canals/3/3': startsAt([2, 4], [3, 4], [5, 4], [6, 4]),
    }),
    rooms: ['canals/1/2', 'canals/2/2', 'canals/3/3'],
    why: 'You start in the water, beside the eel, with the current carrying you off.',
  },
  {
    id: 'b-no-pier',
    expect: ['broken', 'unfair', 'harder'],
    size: 3,
    apply: noPier,
    rooms: ['bridges/1/2', 'bridges/2/3', 'bridges/3/3'],
    why: 'Nothing holds the bridge up, so the whole span goes down at the end of round one.',
  },
  {
    id: 'b-extra-nought',
    expect: ['slog', 'nothingToDo', 'harder', 'broken'],
    size: 3,
    apply: both(enemy('boilerman', 'hp', 40), enemy('warden', 'hp', 40), enemy('tracer', 'hp', 40)),
    rooms: ['bathhouses/3/3', 'bridges/2/2', 'cartographers/2/2'],
    why: 'One ordinary foe has 40 HP; you run out of spells long before it falls.',
  },
  {
    id: 'b-killing-bells',
    expect: ['harder', 'oneAnswer', 'easier'],
    size: 3,
    apply: put(FOUNDRY_TUNING, 'pulseDamage', 5),
    rooms: ['foundry/1/1', 'foundry/2/1', 'foundry/3/2'],
    why: 'Any ring drops whoever is beside the bell: be first to the rope or be flattened.',
  },
];

// ── The harmless changes ────────────────────────────────

export const BLIND_CONTROLS: readonly HeldPlant[] = [
  // The same fight
  {
    id: 'b-new-signs',
    expect: 'none',
    size: 1,
    apply: both(
      variantName('The side door'),
      put(ATTACKS.bite, 'name', 'Nip'),
      put(ATTACKS.spit, 'name', 'Spatter'),
      put(ATTACKS.lunge, 'name', 'Dart'),
    ),
    rooms: ['seam/2/2', 'canals/4/1', 'bridges/2/1'],
    why: 'The room and the attacks have new names.',
  },
  {
    id: 'b-new-blurbs',
    expect: 'none',
    size: 1,
    apply: both(
      put(ENEMIES.rat, 'blurb', 'A rat with oil on its coat. It leaves a slick where it runs.'),
      put(ENEMIES.clapper, 'blurb', 'A bell on legs. Hit it and its tone rings; it bumps you.'),
      put(ENEMIES.eraser, 'blurb', 'Rubs out one tile a round. The outline shows which.'),
      put(MEMBERS.stoker, 'blurb', 'Keeps the furnace lit.'),
    ),
    rooms: ['canals/3/3', 'foundry/1/3', 'cartographers/2/3'],
    why: 'The descriptions are shorter and say the same.',
  },
  {
    id: 'b-room-next-door',
    expect: 'none',
    size: 1,
    apply: nextDoor(layout((g) => g.map((r) => r.map((t) => (t === '.' ? 'o' : t))))),
    rooms: ['inkQuarter/3/1', 'bathhouses/3/2', 'foundry/3/1'],
    why: 'Another layout of the same room was redrawn; this one was not.',
  },
  {
    id: 'b-straight-columns',
    expect: 'none',
    size: 1,
    apply: straightColumns,
    rooms: ['canals/2/3', 'bridges/3/2', 'cartographers/4/1'],
    why: 'The room file is lined up neatly; the board is the same.',
  },
  {
    id: 'b-line-to-the-wall',
    expect: 'none',
    size: 1,
    apply: put(ATTACKS.line, 'range', 12),
    rooms: ['seam/3/1', 'seam/3/2', 'seam/3/3'],
    why: "The sentry's shot has a range now, longer than any room.",
  },
  {
    id: 'b-after-the-fight',
    expect: 'none',
    size: 1,
    apply: both(tuning('reviveHp', 2), tuning('compileVellum', 2), put(TUNING, 'tierWindow', 12)),
    rooms: ['seam/1/3', 'foundry/3/3', 'bridges/2/3'],
    why: 'What happens back home and after a win is a little different; the fight is not.',
  },
  {
    id: 'b-other-heats',
    expect: 'none',
    size: 1,
    apply: both(
      put(HEAT[3], 'ventQuarters', 12),
      put(HEAT[4], 'ventQuarters', 10),
      put(HEAT[4], 'tileQuarters', 4),
    ),
    rooms: ['bathhouses/1/1', 'bathhouses/1/3', 'bathhouses/2/2'],
    why: 'The hotter rooms further in boil sooner; these two heats are as they were.',
  },

  // A slightly different board, and no better or worse
  {
    id: 'b-corners-traded',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'cartographers/1/3': move([
        [0, 0],
        [5, 0],
      ]),
      'cartographers/2/1': move([
        [0, 0],
        [5, 0],
      ]),
      'cartographers/3/2': move([
        [0, 0],
        [6, 0],
      ]),
    }),
    rooms: ['cartographers/1/3', 'cartographers/2/1', 'cartographers/3/2'],
    why: 'Two foes trade places in the far corners of a room that is the same on both sides.',
  },
  {
    id: 'b-fifth-start',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'inkQuarter/4/1': paint([1, 7, 'P']),
      'foundry/2/2': paint([2, 6, 'P']),
      'cartographers/3/3': paint([0, 7, 'P']),
    }),
    rooms: ['inkQuarter/4/1', 'foundry/2/2', 'cartographers/3/3'],
    why: 'One more start point, right beside the others.',
  },
  {
    id: 'b-one-start-fewer',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'bathhouses/1/2': paint([0, 7, '.']),
      'bathhouses/3/3': paint([2, 8, '.']),
      'bridges/1/1': paint([3, 8, '{span}']),
    }),
    rooms: ['bathhouses/1/2', 'bathhouses/3/3', 'bridges/1/1'],
    why: 'One of five start points is gone; the other four are where they were.',
  },
  {
    id: 'b-pencil-one-over',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'cartographers/1/1': move([
        [2, 2],
        [1, 2],
      ]),
      'cartographers/1/2': move([
        [4, 2],
        [5, 2],
      ]),
      'cartographers/2/2': move([
        [5, 3],
        [4, 3],
      ]),
    }),
    rooms: ['cartographers/1/1', 'cartographers/1/2', 'cartographers/2/2'],
    why: 'One of a dozen pencil tiles lies a tile to the side.',
  },
  {
    id: 'b-pier-one-along',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'bridges/1/3': move([
        [1, 5],
        [1, 4],
      ]),
      'bridges/3/2': move([
        [1, 5],
        [1, 4],
      ]),
      'bridges/4/1': move([
        [5, 4],
        [5, 5],
      ]),
    }),
    rooms: ['bridges/1/3', 'bridges/3/2', 'bridges/4/1'],
    why: 'One of two piers stands a tile along; it holds up the same span.',
  },
  {
    id: 'b-stamp-one-over',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'inkQuarter/1/1': move([
        [1, 4],
        [2, 4],
      ]),
      'inkQuarter/1/3': move([
        [2, 5],
        [3, 5],
      ]),
      'inkQuarter/2/3': move([
        [1, 5],
        [2, 5],
      ]),
    }),
    rooms: ['inkQuarter/1/1', 'inkQuarter/1/3', 'inkQuarter/2/3'],
    why: 'A stamp on the floor is one tile further in.',
  },
  {
    id: 'b-crate-along',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'canals/2/1': move([
        [3, 2],
        [3, 1],
      ]),
      'canals/2/3': move([
        [5, 3],
        [4, 3],
      ]),
      'canals/4/2': move([
        [1, 7],
        [2, 7],
      ]),
    }),
    rooms: ['canals/2/1', 'canals/2/3', 'canals/4/2'],
    why: 'The drifting crate starts one tile along its lane.',
  },
  {
    id: 'b-higher-ceiling',
    expect: 'none',
    size: 1,
    apply: higherCeiling,
    rooms: ['inkQuarter/1/2', 'bathhouses/1/3', 'foundry/4/2'],
    why: 'An empty row at the far wall, behind the foes.',
  },
  {
    id: 'b-brass-one-over',
    expect: 'none',
    size: 1,
    apply: perRoom({
      'seam/1/1': move([
        [1, 1],
        [0, 1],
      ]),
      'seam/1/2': move([
        [3, 1],
        [4, 1],
      ]),
      'seam/3/2': move([
        [1, 2],
        [4, 2],
      ]),
    }),
    rooms: ['seam/1/1', 'seam/1/2', 'seam/3/2'],
    why: 'A brass plate in the open stands one tile to the side.',
  },
];
