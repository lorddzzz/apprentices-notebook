import type { ApprenticeId } from '$data';
import {
  type Action,
  applyAction,
  type BattleState,
  basicDirs,
  castableSpells,
  createRng,
  type GameEvent,
  isAlive,
  legalAims,
  legalMoves,
  livingUnits,
  manhattan,
  memberById,
  members,
} from '$engine';

/**
 * The scripted players. Each is a different *kind* of person, not a different strength of one:
 * where they disagree is where a room gets interesting (or unfair).
 */
export type PlayerId =
  | 'novice'
  | 'greedy'
  | 'careful'
  | 'planner'
  | 'tinkerer'
  | 'onetrick'
  | 'sitter';
export const PLAYER_IDS: readonly PlayerId[] = [
  'novice',
  'greedy',
  'careful',
  'planner',
  'tinkerer',
  'onetrick',
  'sitter',
];

/** What an action is, for counting habits: `stoker:shove`, `draughtsman:0,1`. */
export function signature(a: Action): string {
  if (a.type === 'endTurn') return 'end';
  return a.type === 'cast' ? `${a.unit}:${a.spell}` : `${a.unit}:${a.type}`;
}

/** What one member could have done this turn, as the player saw it. */
export interface Choice {
  unit: ApprenticeId;
  /** Value of the best plan over doing nothing. */
  best: number;
  /** Plans worth at least 80 % of the best that use a different act or hit a different result. */
  rivals: number;
  /** Plans that gain anything at all. */
  useful: number;
}
export interface Turn {
  actions: Action[];
  choices: Choice[];
}
export interface Player {
  id: PlayerId;
  /** One whole player turn, without the final End turn. */
  turn(s: BattleState): Turn;
}

const REACTIONS: ReadonlySet<GameEvent['type']> = new Set([
  'mixed',
  'burst',
  'crush',
  'dropped',
  'conducted',
  'markSpread',
  'released',
  'spreadState',
]);
export const reactionsIn = (events: readonly GameEvent[]): number =>
  events.reduce((n, e) => n + (REACTIONS.has(e.type) ? 1 : 0), 0);

/** Board worth: foes are bad, wounds are worse. */
export function worth(s: BattleState, hpWeight = 30): number {
  let v = 0;
  for (const u of s.units) {
    if (u.bystander) continue;
    if (u.kind === 'enemy') v -= 10 * u.hp + (u.hp > 0 ? 20 : 0) - (u.mark ? 0.2 : 0);
    else v += hpWeight * u.hp - (u.hp > 0 ? 0 : 60);
  }
  return v;
}

function nearestFoe(s: BattleState, id: ApprenticeId): number {
  const me = memberById(s, id).pos;
  let d = Infinity;
  for (const u of livingUnits(s))
    if (u.kind === 'enemy' && !u.bystander) d = Math.min(d, manhattan(u.pos, me));
  return d === Infinity ? 0 : d;
}

export function acts(s: BattleState, id: ApprenticeId): Action[] {
  const m = memberById(s, id);
  if (s.phase !== 'player' || !isAlive(m) || m.acted) return [];
  const out = basicDirs(s, id).map((dir) => ({ type: m.action, unit: id, dir }) as Action);
  for (const { spell, usable } of castableSpells(s, id)) {
    if (!usable) continue;
    for (const aim of legalAims(s, id, spell.key))
      out.push({ type: 'cast', unit: id, spell: spell.key, aim });
  }
  return out;
}

interface Plan {
  actions: Action[];
  state: BattleState;
  gain: number;
  /** Which act and what it did, so two aims with the same result count once. */
  look: string;
}

interface Taste {
  hpWeight: number;
  /** Judge a plan after the foes have acted (they show their attacks, so a person can). */
  foresee: boolean;
  /** Extra value per chain reaction. */
  chain: number;
  /** Only this act may be used (`onetrick`). */
  only?: (a: Action) => boolean;
}

const outcomeLook = (s: BattleState): string =>
  s.units.map((u) => (u.kind === 'enemy' ? `${u.hp}@${u.pos.x},${u.pos.y}` : '')).join('|');

/** Every "move then act" and "act where I stand" plan for one member. */
function plansFor(s: BattleState, id: ApprenticeId, taste: Taste): Plan[] {
  const m = memberById(s, id);
  if (s.phase !== 'player' || !isAlive(m)) return [];
  const base = worth(s, taste.hpWeight);
  const plans: Plan[] = [];
  const grade = (actions: Action[], state: BattleState, reactions: number, look: string): void => {
    const near =
      state.phase === 'player' && isAlive(memberById(state, id)) ? nearestFoe(state, id) : 0;
    plans.push({
      actions,
      state,
      gain: worth(state, taste.hpWeight) - base + taste.chain * reactions - near * 0.05,
      look,
    });
  };
  const stops: { actions: Action[]; state: BattleState }[] = [{ actions: [], state: s }];
  if (!m.moved)
    for (const to of legalMoves(s, id)) {
      const a: Action = { type: 'move', unit: id, to };
      stops.push({ actions: [a], state: applyAction(s, a).state });
    }
  for (const stop of stops) {
    grade(stop.actions, stop.state, 0, 'wait');
    if (stop.state.phase !== 'player') continue;
    for (const a of acts(stop.state, id)) {
      if (taste.only && !taste.only(a)) continue;
      const r = applyAction(stop.state, a);
      grade(
        [...stop.actions, a],
        r.state,
        reactionsIn(r.events),
        `${signature(a)}>${outcomeLook(r.state)}`,
      );
    }
  }
  return plans.sort((a, b) => b.gain - a.gain);
}

function choiceOf(unit: ApprenticeId, plans: readonly Plan[]): Choice {
  const best = plans[0]?.gain ?? 0;
  const looks = new Set<string>();
  const useful = new Set<string>();
  for (const p of plans) {
    if (p.look === 'wait' || p.gain < 5) continue;
    useful.add(p.look);
    if (p.gain >= 0.8 * best) looks.add(p.look);
  }
  return { unit, best: Math.max(0, best), rivals: looks.size, useful: useful.size };
}

/** Worth once the foes have done what they showed. */
function afterFoes(s: BattleState, hpWeight: number): number {
  if (s.phase !== 'player') return worth(s, hpWeight);
  return worth(applyAction(s, { type: 'endTurn' }).state, hpWeight);
}

const living = (s: BattleState, order: readonly ApprenticeId[]): ApprenticeId[] =>
  order.filter((id) => members(s).some((m) => m.id === id && isAlive(m)));

/** One member after the other, each taking the plan that looks best. */
function oneByOne(s: BattleState, order: readonly ApprenticeId[], taste: Taste): Turn {
  let state = s;
  const out: Turn = { actions: [], choices: [] };
  for (const id of living(s, order)) {
    if (state.phase !== 'player') break;
    const plans = plansFor(state, id, taste);
    out.choices.push(choiceOf(id, plans));
    let pick = plans[0];
    if (taste.foresee) {
      let score = -Infinity;
      // Look ahead on the plans that look good and on a few that only get out of the way.
      const waits = plans.filter((p) => p.look === 'wait').slice(0, 6);
      for (const p of [...plans.slice(0, 14), ...waits]) {
        const v = afterFoes(p.state, taste.hpWeight) + p.gain * 0.01;
        if (v > score) {
          score = v;
          pick = p;
        }
      }
    }
    if (!pick) continue;
    out.actions.push(...pick.actions);
    state = pick.state;
  }
  return out;
}

/** Plans the pair together: both orders, a few plans each, judged after the foes act. */
function together(s: BattleState, order: readonly ApprenticeId[], width: number): Turn {
  const taste: Taste = { hpWeight: 30, foresee: true, chain: 0 };
  const who = living(s, order);
  const orders = who.length < 2 ? [who] : [who, [...who].reverse()];
  let best: { actions: Action[]; score: number } | null = null;
  let choices: Choice[] = [];
  for (const line of orders) {
    let beam: { actions: Action[]; state: BattleState }[] = [{ actions: [], state: s }];
    for (const id of line) {
      const next: { actions: Action[]; state: BattleState }[] = [];
      for (const b of beam) {
        const plans = plansFor(b.state, id, taste);
        if (beam.length === 1 && line === orders[0]) choices = [...choices, choiceOf(id, plans)];
        const picks: Plan[] = [];
        const seen = new Set<string>();
        for (const p of plans) {
          if (seen.has(p.look) && p.look !== 'wait') continue;
          seen.add(p.look);
          picks.push(p);
          if (picks.length >= width) break;
        }
        const wait = plans.find((p) => p.look === 'wait');
        for (const p of wait ? [...picks, wait] : picks)
          next.push({ actions: [...b.actions, ...p.actions], state: p.state });
      }
      beam = next.length ? next : beam;
    }
    for (const b of beam) {
      const score = afterFoes(b.state, taste.hpWeight);
      if (!best || score > best.score) best = { actions: b.actions, score };
    }
  }
  return { actions: best?.actions ?? [], choices };
}

/** Takes a decent-looking plan, often not the best one, and does not read the foes' warnings. */
function novice(seed: number): Player {
  const rng = createRng(seed * 7919 + 13);
  return {
    id: 'novice',
    turn(s) {
      let state = s;
      const out: Turn = { actions: [], choices: [] };
      for (const id of living(s, orderOf(s))) {
        if (state.phase !== 'player') break;
        const plans = plansFor(state, id, { hpWeight: 12, foresee: false, chain: 0 });
        out.choices.push(choiceOf(id, plans));
        // Half the time the obvious plan; otherwise anything from the better half, or a wander.
        const good = plans.filter((p) => p.gain > 0);
        const roll = rng.int(0, 99);
        const pick =
          roll < 45 || good.length === 0
            ? plans[rng.int(0, Math.min(2, plans.length - 1))]
            : roll < 85
              ? good[rng.int(0, Math.max(0, Math.ceil(good.length / 2) - 1))]
              : plans[rng.int(0, plans.length - 1)];
        if (!pick) continue;
        out.actions.push(...pick.actions);
        state = pick.state;
      }
      return out;
    },
  };
}

export const orderOf = (s: BattleState): ApprenticeId[] =>
  members(s).map((m) => m.id as ApprenticeId);

export function makePlayer(id: PlayerId, seed: number, trick?: string): Player {
  const simple = (taste: Taste): Player => ({ id, turn: (s) => oneByOne(s, orderOf(s), taste) });
  switch (id) {
    case 'novice':
      return novice(seed);
    case 'greedy':
      return simple({ hpWeight: 30, foresee: false, chain: 0 });
    case 'careful':
      return simple({ hpWeight: 45, foresee: true, chain: 0 });
    case 'tinkerer':
      return simple({ hpWeight: 15, foresee: false, chain: 9 });
    case 'onetrick':
      return simple({
        hpWeight: 30,
        foresee: true,
        chain: 0,
        only: (a) => signature(a) === trick,
      });
    case 'sitter':
      // Does nothing: shows how hard the foes push when nobody stops them.
      return { id, turn: () => ({ actions: [], choices: [] }) };
    case 'planner':
      return { id, turn: (s) => together(s, orderOf(s), 4) };
  }
}
