import type { Complaint } from './plants';
import type { PlayerId } from './players';
import type { FightRecord, Session } from './watch';

/** Everything seen in one room: each player's fights, and each single act tried alone. */
export interface RoomWatch {
  key: string;
  sessions: Session[];
}
export type Metric = Exclude<
  {
    [K in keyof FightRecord]: FightRecord[K] extends number | boolean ? K : never;
  }[keyof FightRecord],
  'seed'
>;
export interface Evidence {
  who: PlayerId;
  metric: Metric | 'edge';
  before: number;
  after: number;
  /** Difference over its standard error (capped). */
  sure: number;
  /** A fight that shows it, for the replay. */
  seed?: number;
}
export interface Finding {
  what: Complaint;
  room: string;
  evidence: Evidence[];
}

const mean = (a: readonly number[]): number =>
  a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const values = (f: readonly FightRecord[], m: Metric): number[] => f.map((r) => Number(r[m]));
/** Standard error of a mean, floored so a metric that never moves cannot look infinitely sure. */
const se = (a: readonly number[], floor: number): number => {
  const m = mean(a);
  const v = a.reduce((n, x) => n + (x - m) ** 2, 0) / Math.max(1, a.length - 1);
  return Math.max(floor, Math.sqrt(v / Math.max(1, a.length)));
};

/** How much a metric must move before a person would notice, and the smallest believable error. */
const MATTERS: Record<Metric, { by: number; floor: number }> = {
  won: { by: 0.12, floor: 0.03 },
  stuck: { by: 0.1, floor: 0.03 },
  rounds: { by: 0.6, floor: 0.1 },
  work: { by: 1, floor: 0.15 },
  hurt: { by: 0.08, floor: 0.015 },
  low: { by: 0.1, floor: 0.02 },
  downs: { by: 0.2, floor: 0.05 },
  threat: { by: 0.25, floor: 0.04 },
  danger: { by: 0.06, floor: 0.012 },
  unwarned: { by: 0.2, floor: 0.06 },
  quiet: { by: 0.08, floor: 0.015 },
  idle: { by: 0.15, floor: 0.03 },
  rivals: { by: 0.5, floor: 0.1 },
  top: { by: 0.15, floor: 0.03 },
  repeat: { by: 0.15, floor: 0.03 },
  chains: { by: 0.5, floor: 0.1 },
  biggest: { by: 1, floor: 0.2 },
  named: { by: 1, floor: 0.2 },
  unexplained: { by: 0.05, floor: 0.01 },
};
/** How strict a look is: `by` scales what must move, `sure` is the least signal over noise. */
export interface Look {
  by: number;
  sure: number;
}
/** One look at a room asks some thirty questions, so one look alone cries wolf now and then. */
export const FULL: Look = { by: 1, sure: 2.5 };
/** The first look is easy to alarm; what it says still has to survive fresh fights. */
export const FIRST: Look = { by: 0.8, sure: 2 };
export const AGAIN: Look = { by: 0.6, sure: 1.2 };

function moved(
  who: PlayerId,
  metric: Metric,
  before: readonly FightRecord[],
  after: readonly FightRecord[],
  sign: 1 | -1,
  look: Look,
  scale = 1,
): Evidence | null {
  const a = values(before, metric);
  const b = values(after, metric);
  const { by, floor } = MATTERS[metric];
  // The same seeds played both rooms, so the fights pair up; new seeds fall back to two samples.
  const paired =
    before.length === after.length && before.every((r, i) => r.seed === after[i]?.seed);
  const d = mean(b) - mean(a);
  const err = paired
    ? se(
        b.map((x, i) => x - (a[i] ?? 0)),
        floor,
      )
    : Math.hypot(se(a, floor), se(b, floor));
  const sure = Math.min(99, (sign * d) / err);
  if (sign * d < by * scale * look.by || sure < look.sure) return null;
  let seed = after[0]?.seed;
  let far = -Infinity;
  after.forEach((r, i) => {
    const delta = sign * (Number(r[metric]) - (paired ? (a[i] ?? 0) : mean(a)));
    if (delta > far) {
      far = delta;
      seed = r.seed;
    }
  });
  return {
    who,
    metric,
    before: mean(a),
    after: mean(b),
    sure,
    ...(seed === undefined ? {} : { seed }),
  };
}

const by = (w: RoomWatch, who: PlayerId): FightRecord[] =>
  w.sessions.find((s) => s.who === who && !s.trick)?.fights ?? [];

/** Won often enough to lean on. */
const RELIABLE = 0.85;
/**
 * Rounds the best single act needs, less what a thoughtful player needs. Near or below zero means
 * one button wins the room. An act that does not win reliably is no answer at all, so it is left out.
 */
export function edgeOf(w: RoomWatch): { edge: number; err: number; trick: string } | null {
  const careful = by(w, 'careful').filter((f) => f.won);
  if (careful.length < 6) return null;
  const pace = careful.map((f) => f.rounds);
  const best = w.sessions
    .filter((s) => s.trick && s.fights.length >= 8 && mean(values(s.fights, 'won')) >= RELIABLE)
    .map((s) => ({ trick: s.trick as string, rounds: s.fights.map((f) => f.rounds) }))
    .sort((a, b) => mean(a.rounds) - mean(b.rounds))[0];
  if (!best) return { edge: NO_ANSWER, err: 0.3, trick: '' };
  return {
    edge: mean(best.rounds) - mean(pace),
    err: Math.hypot(se(best.rounds, 0.15), se(pace, 0.15)),
    trick: best.trick,
  };
}
const NO_ANSWER = 9;

const READERS: readonly PlayerId[] = ['greedy', 'careful'];
const EVERYONE: readonly PlayerId[] = ['novice', 'greedy', 'careful', 'tinkerer'];

/** What changed for the players between two versions of a room. */
export function judge(before: RoomWatch, after: RoomWatch, look: Look = FULL): Finding[] {
  const out: Finding[] = [];
  const say = (what: Complaint, ev: (Evidence | null)[], need = 1): void => {
    const evidence = ev.filter((e): e is Evidence => e !== null);
    if (evidence.length >= need) out.push({ what, room: after.key, evidence });
  };
  const each = (who: readonly PlayerId[], m: Metric, sign: 1 | -1, scale = 1) =>
    who.map((p) => moved(p, m, by(before, p), by(after, p), sign, look, scale));

  const crash = after.sessions.flatMap((s) =>
    s.fights.filter((f) => f.crash).map((f) => ({ s, f })),
  );
  if (crash[0]) {
    const { s, f } = crash[0];
    out.push({
      what: 'broken',
      room: after.key,
      evidence: [
        { who: s.who, metric: 'stuck', before: 0, after: crash.length, sure: 99, seed: f.seed },
      ],
    });
  }
  say('broken', each(EVERYONE, 'stuck', 1), 2);
  say('harder', [
    ...each(READERS, 'won', -1),
    ...each(READERS, 'hurt', 1),
    ...each(['novice'], 'won', -1),
    ...each(['novice'], 'hurt', 1),
    ...each(READERS, 'danger', 1),
    moved('sitter', 'hurt', by(before, 'sitter'), by(after, 'sitter'), 1, look, 2),
  ]);
  say('unfair', [...each(READERS, 'unwarned', 1), ...each(EVERYONE, 'unexplained', 1)]);
  const calmer = each(READERS, 'danger', -1);
  const shorter = each(EVERYONE, 'rounds', -1);
  const safer = [...each(['novice'], 'hurt', -1, 0.6)];
  const idle = moved('sitter', 'hurt', by(before, 'sitter'), by(after, 'sitter'), -1, look, 2);
  const lighter = each(EVERYONE, 'work', -1);
  say('easier', [...calmer, ...shorter, ...safer, ...lighter, idle]);
  // An unfinished fight takes few actions. Winning more often, or in fewer rounds, is not a slog.
  const better = (p: PlayerId): boolean =>
    [moved(p, 'won', by(before, p), by(after, p), 1, AGAIN)]
      .concat(moved(p, 'rounds', by(before, p), by(after, p), -1, AGAIN))
      .some((e) => e !== null);
  const longer = each(EVERYONE, 'work', 1).filter((e) => e && !better(e.who));
  say('slog', [...each(EVERYONE, 'rounds', 1), ...longer], 2);
  say('nothingToDo', [...each(READERS, 'quiet', 1), ...each(READERS, 'idle', 1)]);
  say('fewerChoices', each(READERS, 'rivals', -1), 2);
  say('flatChemistry', each(EVERYONE, 'chains', -1), 2);
  const e0 = edgeOf(before);
  const e1 = edgeOf(after);
  const closer = e0 && e1 ? e0.edge - e1.edge : 0;
  if (
    e0 &&
    e1 &&
    e1.edge <= 0.5 &&
    closer >= look.by * 0.6 &&
    closer / Math.hypot(e0.err, e1.err) >= look.sure
  )
    out.push({
      what: 'oneAnswer',
      room: after.key,
      evidence: [{ who: 'onetrick', metric: 'edge', before: e0.edge, after: e1.edge, sure: 99 }],
    });
  return out;
}

const pool = (a: RoomWatch, b: RoomWatch): RoomWatch => ({
  key: a.key,
  sessions: a.sessions.map((s) => {
    const more = b.sessions.find((x) => x.who === s.who && x.trick === s.trick);
    return more ? { ...s, fights: [...s.fights, ...more.fights] } : s;
  }),
});
export interface Pair {
  before: RoomWatch;
  after: RoomWatch;
}
/** Is a second look worth playing for? */
export const suspects = (p: Pair): Finding[] => judge(p.before, p.after, FIRST);
/** Two looks on different seeds: a complaint has to show in each, and hold over both together. */
export function confirm(first: Pair, second: Pair): Finding[] {
  const a = new Set(suspects(first).map((f) => f.what));
  const b = new Set(judge(second.before, second.after, AGAIN).map((f) => f.what));
  return judge(pool(first.before, second.before), pool(first.after, second.after)).filter(
    (f) => a.has(f.what) && b.has(f.what),
  );
}

/** True when not one fight went differently: the change cannot be felt in this room at all. */
export function inert(before: RoomWatch, after: RoomWatch): boolean {
  // Layout numbers may differ between two builds, so only what was played counts.
  const played = (w: RoomWatch) =>
    JSON.stringify(w.sessions.map((s) => [s.who, s.trick ?? '', s.fights]));
  return played(before) === played(after);
}
