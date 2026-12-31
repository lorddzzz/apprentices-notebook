import {
  type Action,
  applyAction,
  type BattleState,
  type GameEvent,
  isAlive,
  members,
} from '$engine';
import { threatenedMembers } from '../src/app/describe';
import { acts, makePlayer, orderOf, type PlayerId, reactionsIn, signature } from './players';
import { type LoadoutId, openRoom, type RoomRef } from './room';

export const MAX_ROUNDS = 20;

/** What one fight was like, in numbers. Every rate is 0..1 unless it says otherwise. */
export interface FightRecord {
  seed: number;
  won: boolean;
  /** Neither won nor lost by `MAX_ROUNDS`. */
  stuck: boolean;
  /** The engine threw. */
  crash: string | null;
  rounds: number;
  /** Attacks and spells used, a finer measure of the work a room takes than rounds. */
  work: number;
  /** Party HP lost over the fight / HP at the start. */
  hurt: number;
  /** The lowest party HP share at the end of any round. */
  low: number;
  downs: number;
  /** Rounds that began with someone in the line of an attack. */
  threat: number;
  /** HP share the party would lose by just ending the turn, averaged over rounds. */
  danger: number;
  /** HP lost while the foes acted, by members nothing on screen warned about. */
  unwarned: number;
  /** Rounds (after the first) in which no foe and no member lost HP. */
  quiet: number;
  /** Member turns with nothing useful to do. */
  idle: number;
  /** Near-best plans with different results, per member turn. */
  rivals: number;
  /** Share of acts that were the most used one. */
  top: number;
  /** Member turns that repeat that member's last act. */
  repeat: number;
  /** Chain reactions per round. */
  chains: number;
  /** Most reactions from one act. */
  biggest: number;
  /** Named results (compounds, bursts, idioms) seen. */
  named: number;
  /** Times a member was moved or hurt with no event to show for it: the screen cannot explain it. */
  unexplained: number;
  /** What happened in the fight at least once, as `conducted` or `burst:steam`. */
  saw: string[];
  /** What hurt someone the screen had not marked as in danger, as `rat Bite` or `the room Fire`. */
  surprises: string[];
  actions: Action[];
}

export interface Hooks {
  /** After the foes act: lets a planted fault change the state behind the player's back. */
  afterFoes?(s: BattleState): BattleState;
  /** Changes what a reading player is shown, for planted misinformation. Scripted players never read. */
  shown?(text: string): string;
}

const partyHp = (s: BattleState): number => members(s).reduce((n, m) => n + Math.max(0, m.hp), 0);
const foeHp = (s: BattleState): number =>
  s.units.reduce((n, u) => n + (u.kind === 'enemy' && !u.bystander ? Math.max(0, u.hp) : 0), 0);

/** Events that say what kind of fight it was: the material of "what is this room about". */
const TELLING = new Set<GameEvent['type']>([
  'conducted',
  'jarSealed',
  'jarOpened',
  'crush',
  'dropped',
  'push',
  'pull',
  'swapped',
  'stunned',
  'held',
  'released',
  'repeated',
  'gateBurns',
]);
const HARM = new Set<GameEvent['type']>(['damage', 'crush', 'dropped', 'died']);

/** A member ended somewhere else, or with less HP, and no event names them for it. */
function unexplained(
  m: { id: string; hp: number; pos: { x: number; y: number } },
  at: string | undefined,
  hp: number,
  events: readonly GameEvent[],
): boolean {
  const names = (e: GameEvent): boolean => JSON.stringify(e).includes(`"${m.id}"`);
  const moved = at !== undefined && at !== `${m.pos.x},${m.pos.y}`;
  const hurt = m.hp < hp;
  return (
    (moved && !events.some((e) => !HARM.has(e.type) && names(e))) ||
    (hurt && !events.some((e) => HARM.has(e.type) && names(e)))
  );
}

export function watchFight(
  start: BattleState,
  seed: number,
  who: PlayerId,
  trick?: string,
  hooks: Hooks = {},
): FightRecord {
  const player = makePlayer(who, seed, trick);
  let s = start;
  const hp0 = partyHp(s);
  const r: FightRecord = {
    seed,
    won: false,
    stuck: false,
    crash: null,
    rounds: 0,
    work: 0,
    hurt: 0,
    low: 1,
    downs: 0,
    threat: 0,
    danger: 0,
    unwarned: 0,
    quiet: 0,
    idle: 0,
    rivals: 0,
    top: 0,
    repeat: 0,
    chains: 0,
    biggest: 0,
    named: 0,
    unexplained: 0,
    saw: [],
    surprises: [],
    actions: [],
  };
  const used = new Map<string, number>();
  const last = new Map<string, string>();
  const named = new Set<string>();
  const seen = new Set<string>();
  let turns = 0;
  let repeats = 0;
  let rivals = 0;
  let quiet = 0;
  let threat = 0;
  let danger = 0;
  let reactions = 0;
  let lost = 0;
  const note = (events: readonly GameEvent[]): void => {
    const n = reactionsIn(events);
    reactions += n;
    r.biggest = Math.max(r.biggest, n);
    for (const e of events) {
      if (e.type === 'named') named.add(`${e.what}:${e.id}`);
      else if (TELLING.has(e.type)) seen.add(e.type);
    }
  };
  try {
    const limit = who === 'sitter' ? 4 : MAX_ROUNDS;
    while (s.phase === 'player' && r.rounds < limit) {
      r.rounds++;
      const foesBefore = foeHp(s);
      const partyBefore = partyHp(s);
      if (threatenedMembers(s).length > 0) threat++;
      const passed = applyAction(s, { type: 'endTurn' }).state;
      danger += Math.max(0, partyBefore - partyHp(passed)) / hp0;
      const turn = player.turn(s);
      for (const c of turn.choices) {
        turns++;
        rivals += c.rivals;
        if (c.useful === 0) r.idle++;
      }
      for (const a of turn.actions) {
        if (s.phase !== 'player') break;
        const step = applyAction(s, a);
        s = step.state;
        r.actions.push(a);
        note(step.events);
        if (a.type === 'move' || a.type === 'undoMove' || a.type === 'endTurn') continue;
        const sig = signature(a);
        used.set(sig, (used.get(sig) ?? 0) + 1);
        if (last.get(a.unit) === sig) repeats++;
        last.set(a.unit, sig);
      }
      if (s.phase === 'player') {
        const warned = new Set(threatenedMembers(s));
        const before = new Map(members(s).map((m) => [m.id, m.hp]));
        const at = new Map(members(s).map((m) => [m.id, `${m.pos.x},${m.pos.y}`]));
        const end = applyAction(s, { type: 'endTurn' });
        r.actions.push({ type: 'endTurn' });
        note(end.events);
        s = hooks.afterFoes ? hooks.afterFoes(end.state) : end.state;
        for (const m of members(s)) {
          if (unexplained(m, at.get(m.id), before.get(m.id) ?? 0, end.events)) r.unexplained++;
          const drop = (before.get(m.id) ?? 0) - Math.max(0, m.hp);
          if (drop <= 0 || warned.has(m.id)) continue;
          r.unwarned += drop;
          const hits = end.events.filter((e) => e.type === 'damage' && e.target.id === m.id);
          for (const e of hits)
            if (e.type === 'damage') r.surprises.push(`${e.source} ${e.amount}`);
          if (!hits.length) r.surprises.push(`nothing shown ${drop}`);
        }
      }
      lost += Math.max(0, partyBefore - partyHp(s));
      r.low = Math.min(r.low, partyHp(s) / hp0);
      if (r.rounds > 1 && foeHp(s) >= foesBefore && partyHp(s) >= partyBefore) quiet++;
    }
  } catch (e) {
    r.crash = e instanceof Error ? e.message : String(e);
  }
  const total = [...used.values()].reduce((a, b) => a + b, 0);
  const rounds = Math.max(1, r.rounds);
  r.won = s.phase === 'won';
  r.stuck = s.phase === 'player' && r.crash === null;
  r.hurt = lost / hp0;
  r.downs = members(s).filter((m) => !isAlive(m)).length;
  r.threat = threat / rounds;
  r.danger = danger / rounds;
  r.quiet = quiet / rounds;
  r.idle = r.idle / Math.max(1, turns);
  r.rivals = rivals / Math.max(1, turns);
  r.work = total;
  r.top = total ? Math.max(...used.values()) / total : 0;
  r.repeat = total ? repeats / total : 0;
  r.chains = reactions / rounds;
  r.named = named.size;
  r.saw = [...seen, ...named].sort();
  return r;
}

/** The single acts `onetrick` tries in a room: each member's basic action and each spell. */
export function tricksIn(s: BattleState): string[] {
  const out = new Set<string>();
  for (const id of orderOf(s)) for (const a of acts(s, id)) out.add(signature(a));
  for (const m of members(s)) for (const sp of m.spells) out.add(`${m.id}:${sp.key}`);
  return [...out];
}

export interface Session {
  ref: RoomRef;
  loadout: LoadoutId;
  who: PlayerId;
  trick?: string;
  fights: FightRecord[];
}

export function watchRoom(
  ref: RoomRef,
  loadout: LoadoutId,
  who: PlayerId,
  seeds: readonly number[],
  hooks: Hooks = {},
  trick?: string,
): Session {
  const fights = seeds.map((seed) => {
    try {
      return watchFight(openRoom(ref, seed, loadout), seed, who, trick, hooks);
    } catch (e) {
      return { ...EMPTY, seed, crash: e instanceof Error ? e.message : String(e), actions: [] };
    }
  });
  return { ref, loadout, who, ...(trick ? { trick } : {}), fights };
}

const EMPTY: FightRecord = {
  seed: 0,
  won: false,
  stuck: false,
  crash: null,
  rounds: 0,
  work: 0,
  hurt: 0,
  low: 1,
  downs: 0,
  threat: 0,
  danger: 0,
  unwarned: 0,
  quiet: 0,
  idle: 0,
  rivals: 0,
  top: 0,
  repeat: 0,
  chains: 0,
  biggest: 0,
  named: 0,
  unexplained: 0,
  saw: [],
  surprises: [],
  actions: [],
};
