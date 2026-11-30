import {
  DISTRICT_IDS,
  DISTRICTS,
  type DistrictData,
  type DistrictId,
  type LootTableId,
} from '$data';
import type { KitGoal, KitHearCondition } from '$data/districts/index';
import { isSandbox } from './districts';
import type { Json } from './districts/types';
import type { EventLog, GameEvent } from './events';
import { conditionHolds, type HearScene, hearOf } from './hearing';
import { parseLabel } from './notation';
import { placeOf } from './trip/place';
import { returnCheck } from './trip/ret';
import type { BattleState, CityState, LootItem, Profile, Trip } from './types';

/**
 * The city (K-19 to K-24): which districts are heard of, open and cleared, how hearing happens,
 * how gates open, keys, rumours and landings (read from the trip shape, `trip/ret.ts`). Logic functions take the district table as an
 * optional last parameter so tests can pass fixture districts.
 */

export type DistrictState = 'unheard' | 'heard' | 'open';
type DistrictTable = Readonly<Record<DistrictId, DistrictData>>;

const add = (xs: readonly DistrictId[], id: DistrictId): DistrictId[] =>
  xs.includes(id) ? [...xs] : [...xs, id];

/** A new notebook's city: only the Seam, heard and open. */
export function cityDefaults(): CityState {
  return { heard: ['seam'], open: ['seam'], hearts: [], solved: [], trips: 0, fresh: [] };
}

export function districtState(p: Profile, id: DistrictId): DistrictState {
  if (p.city.open.includes(id)) return 'open';
  return p.city.heard.includes(id) ? 'heard' : 'unheard';
}

/** Hears `id`: heard + fresh, and open at once for a `discovery` gate. Never twice. */
function hear(city: CityState, id: DistrictId, table: DistrictTable): CityState {
  return {
    ...city,
    heard: add(city.heard, id),
    fresh: add(city.fresh, id),
    open: table[id].gate.kind === 'discovery' ? add(city.open, id) : city.open,
  };
}

/** Hears every not-yet-heard district with a `voice` condition that `holds` (the hearing registry). */
function hearWhere(
  p: Profile,
  voice: KitHearCondition['voice'],
  scene: Omit<HearScene, 'profile'>,
  table: DistrictTable,
): { profile: Profile; heard: DistrictId[] } {
  let city = p.city;
  const heard: DistrictId[] = [];
  for (const id of DISTRICT_IDS) {
    if (city.heard.includes(id)) continue;
    if (
      !hearOf(id, table).some(
        (c) => c.voice === voice && conditionHolds(c, { ...scene, profile: p }),
      )
    ) {
      continue;
    }
    city = hear(city, id, table);
    heard.push(id);
  }
  return heard.length ? { profile: { ...p, city }, heard } : { profile: p, heard };
}

/**
 * Owner hearing, read off a finished trip battle's log, win or wipe (K-20). `heard` lists the
 * districts newly heard (they also go into `city.fresh`; a `discovery` gate opens them). The
 * kinds are the hearing registry's (`hearing.ts`).
 */
export function hearFromBattle(
  p: Profile,
  t: Trip,
  log: EventLog,
  table: DistrictTable = DISTRICTS,
): { profile: Profile; heard: DistrictId[] } {
  return hearWhere(p, 'owner', { district: t.district, party: t.party, log }, table);
}

/**
 * After a trip ends (returned or wiped): counts it, marks a cleared heart, then checks rumour
 * conditions (K-20). `heard` lists the districts newly heard.
 */
export function hearAfterTrip(
  p: Profile,
  t: Trip,
  outcome: 'returned' | 'wiped',
  table: DistrictTable = DISTRICTS,
): { profile: Profile; heard: DistrictId[] } {
  const city: CityState = { ...p.city, trips: p.city.trips + 1 };
  // SM P7: the lower Seam has no heart; its lowest floor cleared marks nothing.
  // EN P16: a drawn (sandbox) trip never marks a heart.
  if (
    outcome === 'returned' &&
    t.status === 'cleared' &&
    DISTRICTS[t.district].marksHeart !== false &&
    !isSandbox(t.district)
  ) {
    // The Seam's first heart inks the lower Seam's stair patch once (display only: never heard/open).
    if (t.district === 'seam' && !city.hearts.includes('seam')) {
      city.fresh = add(city.fresh, 'lowerSeam');
    }
    city.hearts = add(city.hearts, t.district);
    city.heard = add(city.heard, t.district);
    city.open = add(city.open, t.district);
  }
  return hearWhere(
    { ...p, city },
    'rumour',
    { district: t.district, party: t.party, log: [] },
    table,
  );
}

/** Whether the party may return home from this Crossroads (K-4; the district's `ret`, P3). */
export function canReturn(t: Trip): boolean {
  return returnCheck(t).ok;
}

/**
 * The next return point's room name for the greyed Return button, or null when this is one or
 * the way home is shut by a block rather than the policy (K-4, P3).
 */
export function nextLanding(t: Trip): string | null {
  const check = returnCheck(t);
  return check.ok || check.next === undefined ? null : placeOf(t, check.next);
}

/**
 * The key a won fight's table may offer (K-23): a district whose `key` gate is `t.district` +
 * `table`, heard and not open, none on this trip yet. Null for none. A gate with `afterRoom`
 * (CN P7) is offered only after that 0-based `room` of the trip (never when `room` is omitted);
 * `guaranteed` is then reported so the offer kind gives it a card instead of a pool weight.
 */
export function keyOffer(
  p: Profile,
  t: Trip,
  lootTable: LootTableId,
  districts: DistrictTable = DISTRICTS,
  room?: number,
): { district: DistrictId; weight: number; guaranteed?: true } | null {
  if ([...t.loot, ...t.offers].some((i) => i.kind === 'key')) return null;
  for (const id of DISTRICT_IDS) {
    const gate = districts[id].gate;
    if (gate.kind !== 'key' || gate.from !== t.district || gate.table !== lootTable) continue;
    if (gate.afterRoom !== undefined && gate.afterRoom !== room) continue;
    if (districtState(p, id) !== 'heard') continue;
    return gate.guaranteed && gate.afterRoom !== undefined
      ? { district: id, weight: gate.weight, guaranteed: true }
      : { district: id, weight: gate.weight };
  }
  return null;
}

/** Opens the districts whose keys are in the banked loot (K-23). */
export function bankKeys(p: Profile, loot: readonly LootItem[]): Profile {
  let city = p.city;
  for (const item of loot) {
    if (item.kind !== 'key' || city.open.includes(item.district)) continue;
    city = {
      ...city,
      heard: add(city.heard, item.district),
      open: add(city.open, item.district),
    };
  }
  return city === p.city ? p : { ...p, city };
}

/** Whether an event names unit `id` as its unit or its target. */
function involves(e: GameEvent, id: string): boolean {
  const ref = (v: unknown): boolean =>
    typeof v === 'object' && v !== null && 'id' in v && (v as { id: unknown }).id === id;
  return ('unit' in e && ref(e.unit)) || ('target' in e && ref(e.target));
}

/** A piece's data reads as `state`: the value itself, its `state` field, or a true flag by that name. */
function pieceIs(data: Json, state: string): boolean {
  if (data === state) return true;
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return false;
  const rec = data as { readonly [k: string]: Json };
  return rec.state === state || rec[state] === true;
}

/** A number in a rule's state: the state itself (empty key) or one of its fields. */
function ruleValue(own: Json | undefined, key: string): number | null {
  if (key === '' && typeof own === 'number') return own;
  if (typeof own !== 'object' || own === null || Array.isArray(own)) return null;
  const v = (own as { readonly [k: string]: Json })[key];
  return typeof v === 'number' ? v : null;
}

/** The log up to the start of round `n + 1`: what happened within the first `n` rounds. */
function withinRounds(events: readonly GameEvent[], n: number): readonly GameEvent[] {
  const end = events.findIndex((e) => e.type === 'round' && e.round > n);
  return end < 0 ? events : events.slice(0, end);
}

/**
 * One goal against a log and the final state (K-22), with the kit's kinds (P13): `withinRounds`
 * reads the log up to that round (state-reading goals inside it still read the final state),
 * `piece` counts pieces in a state, `rule` reads a number in a rule's state, `outOfRoom`,
 * `happens` to one unit, `noneDowned` (no apprentice died) and `reach` (a living apprentice on a tile).
 */
export function checkGoal(
  goal: KitGoal,
  events: readonly GameEvent[],
  state: BattleState,
): boolean {
  if ('all' in goal) return goal.all.every((g) => checkGoal(g, events, state));
  if ('withinRounds' in goal) {
    return checkGoal(goal.goal, withinRounds(events, goal.withinRounds), state);
  }
  if ('piece' in goal) {
    const n = state.tiles.filter(
      (t) => t.piece?.id === goal.piece && pieceIs(t.piece.data, goal.state),
    ).length;
    return n >= (goal.atLeast ?? 1);
  }
  if ('rule' in goal) {
    const v = ruleValue(state.rules?.[goal.rule], goal.key);
    if (v === null) return false;
    return v >= (goal.atLeast ?? -Infinity) && v <= (goal.atMost ?? Infinity);
  }
  if ('reach' in goal) {
    // A living apprentice stands on one of the tiles, by round `byRound` (CG-11's far bench).
    if (goal.byRound !== undefined && state.round > goal.byRound) return false;
    const spots = goal.reach.map(parseLabel);
    return state.units.some(
      (u) =>
        u.kind === 'member' &&
        u.hp > 0 &&
        !u.out &&
        spots.some((c) => c.x === u.pos.x && c.y === u.pos.y),
    );
  }
  if ('noneDowned' in goal) {
    return (
      !events.some((e) => e.type === 'died' && e.unit.member) &&
      state.units.every((u) => u.kind !== 'member' || u.hp > 0)
    );
  }
  if ('happens' in goal) {
    const hit = (e: GameEvent) =>
      e.type === goal.happens && (!('unit' in goal) || involves(e, goal.unit));
    return events.filter(hit).length >= (goal.atLeast ?? 1);
  }
  if ('hurt' in goal) {
    let total = 0;
    for (const e of events) if (e.type === 'damage' && e.target.id === goal.hurt) total += e.amount;
    return total >= goal.atLeast;
  }
  const unit = (id: string) => state.units.find((u) => u.id === id);
  if ('outOfRoom' in goal) {
    const out = unit(goal.outOfRoom)?.out ?? null;
    const left = events.some(
      (e) =>
        e.type === 'outOfRoom' &&
        e.unit.id === goal.outOfRoom &&
        (!goal.cause || e.cause === goal.cause),
    );
    return left || (out !== null && (!goal.cause || out === goal.cause));
  }
  if ('dies' in goal) {
    const u = unit(goal.dies);
    return events.some((e) => e.type === 'died' && e.unit.id === goal.dies) || (!!u && u.hp <= 0);
  }
  if ('spared' in goal) {
    const u = unit(goal.spared);
    return !!u && u.hp > 0 && !events.some((e) => e.type === 'died' && e.unit.id === goal.spared);
  }
  const at = parseLabel(goal.tile);
  return state.tiles[at.y * state.width + at.x]?.state?.id === goal.has;
}

/** A threshold battle's objective, checked on an action's log and the state (K-22). */
export function objectiveMet(state: BattleState, log: EventLog): boolean {
  return state.objective ? checkGoal(state.objective, log, state) : false;
}

/** A threshold room solved: the district opens and the map shows a burnt gate (K-22). */
export function solveThreshold(p: Profile, district: DistrictId): Profile {
  const c = p.city;
  return {
    ...p,
    city: {
      ...c,
      heard: add(c.heard, district),
      open: add(c.open, district),
      solved: add(c.solved, district),
    },
  };
}

/** The map was opened: nothing is fresh any more (K-19). */
export function seeMap(p: Profile): Profile {
  return p.city.fresh.length ? { ...p, city: { ...p.city, fresh: [] } } : p;
}

/** Dev: every district heard and open (K-24). */
export function openAll(p: Profile): Profile {
  const c = p.city;
  return {
    ...p,
    city: {
      ...c,
      // The lower Seam hears as the Seam and opens on its heart: never heard or opened itself.
      heard: DISTRICT_IDS.filter((id) => !DISTRICTS[id].hearsAs).reduce(add, c.heard),
      open: DISTRICT_IDS.filter((id) => DISTRICTS[id].gate.kind !== 'drawing').reduce(add, c.open),
    },
  };
}
