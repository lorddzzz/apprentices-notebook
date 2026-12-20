import {
  APPRENTICES,
  ATTACKS,
  type BasicActionId,
  CODEX,
  type CompoundId,
  DISTRICTS,
  ENEMIES,
  HABITS,
  type HabitId,
  IDIOMS,
  isApprenticeId,
  LINES,
  type LineId,
  MEMBERS,
  METHODS,
  type MethodId,
  RIVAL_TRICK_TEXT,
  RUNES,
  type RuneId,
  type SchoolId,
  SOLVENTS,
  type StateId,
} from '$data';
import {
  type Action,
  type Aim,
  actionOf,
  type BattleState,
  basicDirs,
  type Coord,
  canUndoMove,
  castableSpells,
  type Dir,
  type EnemyUnit,
  findUnit,
  firstRune,
  type GameEvent,
  intentPreview,
  isAlive,
  type Jar,
  type Layer,
  type LootItem,
  label,
  legalMoves,
  livingUnits,
  type MemberUnit,
  maskPreview,
  members,
  parseLattice,
  sameCoord,
  spellOf,
  step,
  type Tile,
  tileAt,
  type Unit,
  type UnitId,
  unitAt,
  witnessedIn,
} from '$engine';
import { behaviourVerb } from '$engine/behaviours';
import { KIT } from '$engine/districts/kit';
import { type RivalPreviewDetail, rivalPreview } from '$engine/rivals';
import { dryStrikeIntent, rivalDefOf, rivalVerb, trickOf } from '$engine/rivals/resolve';
import { jarLocation } from '$engine/rivals/wick';
import { describeInkPiece } from '../ui/districts/inkQuarter/describe';
import {
  describeGaugeFor,
  describeIntentFor,
  describeLootFor,
  eventTilesFor,
} from '../ui/districts/logic';
import type { Footnotes, InputMode } from './battleInput';

/** UI wording: captions, inspect lines, preview summaries. Plain functions, tested. */

const ORDINALS = ['1st', '2nd', '3rd'];
export const ordinal = (n: number): string => ORDINALS[n - 1] ?? `${n}th`;

/** "rat C2" for enemies, "Stoker" for members (short form for captions). */
export function shortName(u: Unit): string {
  return u.kind === 'member' ? u.name : `${u.name} ${label(u.pos)}`;
}

/** What a state or compound is called on the board and in the log. */
export const LAYER_NAME: Record<StateId | CompoundId, string> = {
  blot: 'ink blot',
  slick: 'oil slick',
  cloud: 'steam cloud',
  plate: 'brass plate',
  fire: 'fire',
  deepMark: 'deep mark',
  stain: 'stain',
  brandCloud: 'brand cloud',
  shackle: 'shackle',
  pool: 'pool',
  greaseFog: 'grease fog',
  skidPlate: 'skid plate',
  bank: 'bank',
  kettle: 'kettle',
  wall: 'wall',
};

const rounds = (n: number): string => `${n} ${n === 1 ? 'round' : 'rounds'}`;

const runeName = (r: string): string =>
  r.startsWith('inv:') ? r.slice(4) : (RUNES[r as RuneId]?.name ?? r);

/** "wall (2 rounds, 1 hit left)": a layer with what is left of it. */
function layerPhrase(layer: Layer): string {
  const bits: string[] = [];
  if (layer.rounds > 0 && !layer.set) bits.push(rounds(layer.rounds));
  if (layer.hits !== undefined)
    bits.push(`${layer.hits} ${layer.hits === 1 ? 'hit' : 'hits'} left`);
  const name = LAYER_NAME[layer.id];
  return bits.length ? `${name} (${bits.join(', ')})` : name;
}

export function tileLine(tile: Tile, at: Coord): string {
  const parts: string[] = [];
  const piece = describeInkPiece(tile.piece);
  if (piece) parts.push(piece);
  if (tile.state) parts.push(layerPhrase(tile.state));
  if (tile.jar) {
    const first = firstRune(tile.jar.rest);
    const ownerId = tile.jar.owner;
    const owner = isApprenticeId(ownerId)
      ? APPRENTICES[ownerId].name
      : ownerId.replace(/^./, (c) => c.toUpperCase());
    parts.push(
      `${owner}'s jar (opens ${tile.jar.event === 'step' ? 'on a step' : 'at dusk'}${first ? `, starts with ${runeName(first)}` : ''})`,
    );
  }
  if (tile.terrain.vent) parts.push('steam vent');
  if (tile.terrain.water) parts.push(`water flowing ${tile.terrain.water}`);
  if (tile.terrain.grate) parts.push('grate');
  if (tile.terrain.gate) parts.push('lock gate');
  if (tile.terrain.lamp) parts.push('lamp');
  if (tile.terrain.drop) parts.push('a drop');
  return `${label(at)}: ${parts.length ? parts.join(', ') : 'bare floor'}`;
}

/**
 * What a rival's shown action does as the board stands, read for the telegraph (RV-7). The path
 * and landing are always shown; an effect on an unwitnessed line is only a blank landing (D2); a
 * hurt apprentice is always warned, with no reason (D3). `witnessed` null = nothing is masked.
 */
export interface RivalReadout {
  preview: RivalPreviewDetail;
  /** Tiles where a witnessed line's effect lands. */
  shownTiles: Coord[];
  /** Tiles where an unwitnessed line's effect lands: drawn blank, with no text. */
  blanks: Coord[];
  hurt: UnitId[];
  /** "Stoker will be hurt", or null when the party is safe. */
  warning: string | null;
}

/** What a jar shows of its contents (J3): the name of its first rune, or null when it is empty. */
export function jarContents(jar: Jar): string | null {
  const first = firstRune(jar.rest);
  return first ? runeName(first) : null;
}

/** "Stoker will be hurt", "Stoker and Draughtsman will be hurt". The amount and cause stay unsaid. */
function hurtLine(s: BattleState, hurt: readonly UnitId[]): string | null {
  const names = hurt.flatMap((id) => findUnit(s, id)?.name ?? []);
  return names.length === 0 ? null : `${names.join(' and ')} will be hurt`;
}

export function rivalReadout(
  s: BattleState,
  e: EnemyUnit,
  witnessed: ReadonlySet<LineId> | null = null,
  footnotes: Footnotes = {},
  phase: readonly GameEvent[] = [],
): RivalReadout | null {
  const preview = rivalPreview(s, e.id, footnotes, phase);
  if (!preview) return null;
  const party = members(s).map((m) => m.id);
  const seen = witnessed ?? new Set(witnessedIn(preview.events));
  const { blanks, hurt } = maskPreview(preview.events, seen, party);
  // With nothing witnessed every line-stamped landing is blank: the others are the shown ones.
  const all = maskPreview(preview.events, new Set(), party).blanks;
  const shownTiles = all.filter((a) => !blanks.some((b) => sameCoord(a, b)));
  return { preview, shownTiles, blanks, hurt, warning: hurtLine(s, hurt) };
}

/** A rival's shown cast or trick in words: what it does, where it lands, the fallback, the warning. */
function rivalPhrase(
  s: BattleState,
  e: EnemyUnit,
  footnotes: Footnotes = {},
  phase: readonly GameEvent[] = [],
): string {
  const i = e.intent;
  if (i?.kind !== 'cast' && i?.kind !== 'trick') return '';
  const read = rivalReadout(s, e, null, footnotes, phase);
  const bits = [`will ${rivalVerb(e, i)} (${ordinal(i.order)})`];
  if (i.kind === 'cast') {
    const landing = read?.preview.landing;
    bits.push(landing ? `lands at ${label(landing)}` : 'hits nothing yet');
  } else {
    const lock = i.lock?.kind === 'jar' ? jarLocation(s, i.lock.id) : null;
    if (lock) {
      const first = jarContents(lock.jar);
      bits.push(`his jar at ${label(lock.at)}${first ? `, starts with ${first}` : ''}`);
    } else if (i.lock?.kind === 'jar') bits.push('but its jar is gone');
    else if (!i.lock && e.rival) {
      // A trick with no jar (the clock writ): the tiles its telegraph names.
      const tg = trickOf(i.trick)?.draw(s, e, i, e.rival.trick);
      if (tg?.tiles.length) bits.push(`${tg.label} at ${tg.tiles.map(label).join(', ')}`);
    }
  }
  if (i.fallback) bits.push(`if starved, strikes ${label(i.fallback)}`);
  if (read?.warning) bits.push(read.warning);
  return bits.join(' · ');
}

export function intentPhrase(
  s: BattleState,
  e: EnemyUnit,
  footnotes: Footnotes = {},
  phase: readonly GameEvent[] = [],
): string {
  if (!e.intent) return 'waiting';
  if (e.intent.kind === 'summon')
    return `calls a moth at ${label(e.intent.at)} (${ordinal(e.intent.order)})`;
  if (e.intent.kind === 'flare') return `flares every moth (${ordinal(e.intent.order)})`;
  const district = describeIntentFor(s, e);
  if (district) return district;
  if (e.intent.kind === 'step')
    return `will ${KIT.steps[e.intent.step]?.describe(e.intent.telegraph) ?? e.intent.telegraph.label} (${ordinal(e.intent.order)})`;
  if (e.intent.kind === 'behaviour')
    return `will ${behaviourVerb(e.intent.id, e.intent.telegraph)} (${ordinal(e.intent.order)})`;
  if (e.intent.kind === 'cast' || e.intent.kind === 'trick')
    return rivalPhrase(s, e, footnotes, phase);
  if (e.intent.kind === 'rivalStrike') {
    const warning = rivalReadout(s, e, null, footnotes, phase)?.warning;
    return `${ATTACKS[dryStrikeIntent(e, e.intent).attack].verbs} ${e.intent.dir} (${ordinal(e.intent.order)})${warning ? ` · ${warning}` : ''}`;
  }
  const verb = ATTACKS[e.intent.attack].verbs;
  const preview = intentPreview(s, e);
  const victim = preview?.hit ? unitAt(s, preview.hit) : null;
  const target = victim ? `, hits ${shortName(victim)}` : ', hits nothing yet';
  return `${verb} ${e.intent.dir} (${ordinal(e.intent.order)})${target}`;
}

export const SCHOOL_NAME: Record<SchoolId, string> = {
  seam: 'Seam',
  timing: 'Timing',
  contracts: 'Contracts',
  areas: 'Areas',
  structure: 'Structure',
  resonance: 'Resonance',
  board: 'Board',
};

/** What a unit carries that changes how spells treat it; works for engine units and board views. */
export interface TraitSource {
  kind: 'member' | 'enemy';
  def: string;
  mark: 'plain' | 'deep' | null;
  collar: boolean;
  shackle: boolean;
  held: boolean;
  stunned: boolean;
  /** The action a bound mark holds (Bind). */
  bound?: string | null;
}

export function traitSource(u: Unit): TraitSource {
  return {
    kind: u.kind,
    def: u.def,
    mark: u.mark ? (u.mark.deep ? 'deep' : 'plain') : null,
    collar: u.collar !== false,
    shackle: u.shackle > 0,
    held: u.held > 0,
    stunned: u.stunned,
    bound: u.mark?.bound?.action ?? null,
  };
}

/**
 * What makes a unit special, with the effect spelled out: `marked (a Spark bursts it for 3)`.
 * Members list their lean. Marks, collars and shackles count, since they change what spells do to it.
 */
export function unitTraits(u: TraitSource): string[] {
  const out: string[] = [];
  if (u.mark) {
    const bursts =
      u.mark === 'deep' ? 'deeply marked (two Sparks to clear)' : 'marked (a Spark bursts it)';
    out.push(u.bound ? `${bursts}, holding ${runeName(u.bound)} until its event` : bursts);
  }
  if (u.shackle) out.push('shackled (cannot move)');
  else if (u.collar) out.push('collared (conducts Spark)');
  if (u.held) out.push('held in place');
  if (u.stunned) out.push('stunned (skips its next action)');
  if (u.kind === 'enemy') {
    const def = ENEMIES[u.def as keyof typeof ENEMIES];
    if (def.oilTrail) out.push('leaves an oil trail');
    if (def.attack && ATTACKS[def.attack].inks) out.push('its spit inks');
  } else {
    const lean = MEMBERS[u.def as keyof typeof MEMBERS].lean;
    out.push(`trained in ${SCHOOL_NAME[lean.trained]}`);
    if (lean.gifted) out.push(`gifted in ${SCHOOL_NAME[lean.gifted]}`);
  }
  return out;
}

/** Inspect line: `rat C2 · 2/2 HP · oil-soaked (fire +1) · bites right (2nd), hits Stoker`. */
export function unitLine(
  s: BattleState,
  u: Unit,
  footnotes: Footnotes = {},
  phase: readonly GameEvent[] = [],
): string {
  const bits = [shortName(u), `${u.hp}/${u.maxHp} HP`];
  if (u.shield > 0) bits.push(`shield ${u.shield}`);
  bits.push(...unitTraits(traitSource(u)));
  const tile = tileAt(s, u.pos);
  if (tile.state) bits.push(`in ${LAYER_NAME[tile.state.id]}`);
  if (u.kind === 'enemy') bits.push(intentPhrase(s, u, footnotes, phase));
  return bits.join(' · ');
}

export function aimText(aim: Aim): string {
  switch (aim.kind) {
    case 'dir':
      return aim.dir;
    case 'tile':
      return `at ${label(aim.at)}`;
    case 'self':
      return 'on yourself';
  }
}

/** The action button for each basic action: its name, icon and the rule shown when it is picked. */
export const BASIC_LABEL: Record<BasicActionId, { name: string; icon: string; hint: string }> = {
  shove: {
    name: 'Shove',
    icon: '⇥',
    hint: 'Shove: tap an adjacent unit to push it one tile.',
  },
  pull: {
    name: 'Pull',
    icon: '⇤',
    hint: 'Pull: tap a unit 2 tiles away in a line to hook it one tile toward you.',
  },
  hop: {
    name: 'Hop',
    icon: '⤴',
    hint: 'Hop: tap a free tile 2 away in a line to leap there over what is between.',
  },
  swap: {
    name: 'Swap',
    icon: '⇄',
    hint: 'Swap: tap an adjacent unit to trade places with it.',
  },
};

/** Short name of an action for buttons: "Bolt right", "Shove rat right". */
export function actionLabel(s: BattleState, a: Action): string {
  switch (a.type) {
    case 'cast': {
      const m = findUnit(s, a.unit);
      const spell = m?.kind === 'member' ? spellOf(m, a.spell) : null;
      return `${spell ? RUNES[spell.source].name : 'Spell'} ${aimText(a.aim)}`;
    }
    case 'shove': {
      const m = findUnit(s, a.unit);
      const t = m ? unitAt(s, step(m.pos, a.dir)) : null;
      return t ? `Shove ${t.name} ${a.dir}` : `Shove ${a.dir}`;
    }
    case 'pull':
    case 'swap': {
      const m = findUnit(s, a.unit);
      const at = m ? step(a.type === 'pull' ? step(m.pos, a.dir) : m.pos, a.dir) : null;
      const t = at ? unitAt(s, at) : null;
      const verb = BASIC_LABEL[a.type].name;
      return t ? `${verb} ${t.name} ${a.dir}` : `${verb} ${a.dir}`;
    }
    case 'hop':
      return `Hop ${a.dir}`;
    case 'move':
      return `Move to ${label(a.to)}`;
    case 'undoMove':
      return 'Undo move';
    case 'endTurn':
      return 'End turn';
  }
}

export interface Outcome {
  /** HP actually lost per unit (shield absorption excluded, overkill included). */
  damage: Record<string, number>;
  kills: string[];
  shields: Record<string, number>;
  marked: string[];
}

export function outcomeOf(events: readonly GameEvent[]): Outcome {
  const damage: Record<string, number> = {};
  const shields: Record<string, number> = {};
  const kills: string[] = [];
  const marked: string[] = [];
  for (const e of events) {
    if (e.type === 'damage') damage[e.target.id] = (damage[e.target.id] ?? 0) + e.amount;
    else if (e.type === 'shieldAbsorbs') damage[e.unit.id] = (damage[e.unit.id] ?? 0) - e.absorbed;
    else if (e.type === 'shieldGained') shields[e.unit.id] = (shields[e.unit.id] ?? 0) + e.amount;
    else if (e.type === 'died' && !kills.includes(e.unit.id)) kills.push(e.unit.id);
    else if (e.type === 'marked' && !marked.includes(e.unit.id)) marked.push(e.unit.id);
  }
  return { damage, kills, shields, marked };
}

/**
 * One line for the caption before confirming: `Bolt right: rat C2 −2 dies`. It names damage,
 * kills, shields, marks and pushes of the events given (the witnessed part, D2); `masked` says
 * some events were left out.
 */
/** A habit that decided something in a preview, and the tile it did so on (null: no one tile). */
export interface HabitMark {
  habit: HabitId;
  at: Coord | null;
  /** A warded hit (`unharmed`): a calm badge, never the red ring. */
  unharmed: boolean;
}

/** Where an event happened, read off whichever field it names its place by. */
function spotOf(e: GameEvent, before: BattleState): Coord | null {
  if (e.type === 'aimed') {
    const t = e.targets[0];
    if (!t) return null;
    return t.kind === 'tile' ? { ...t.at } : (findUnit(before, t.unit)?.pos ?? null);
  }
  const o = e as unknown as Record<string, unknown>;
  for (const key of ['at', 'to'] as const) {
    const c = o[key] as Coord | undefined;
    if (c && typeof c.x === 'number') return { ...c };
  }
  for (const key of ['unit', 'target', 'by'] as const) {
    const r = o[key] as { at?: Coord } | null | undefined;
    if (r?.at) return { ...r.at };
  }
  return null;
}

/** Every habit that decided one of these (witnessed) events, once per habit and tile (AH-6). */
export function habitMarks(before: BattleState, events: readonly GameEvent[]): HabitMark[] {
  const out: HabitMark[] = [];
  for (const e of events) {
    if (!e.habit) continue;
    const at = spotOf(e, before);
    const unharmed = e.type === 'unharmed';
    const same = (m: HabitMark): boolean =>
      m.habit === e.habit &&
      m.unharmed === unharmed &&
      (m.at && at ? sameCoord(m.at, at) : m.at === at);
    if (!out.some(same)) out.push({ habit: e.habit, at, unharmed });
  }
  return out;
}

export function previewSummary(
  before: BattleState,
  action: Action,
  events: readonly GameEvent[],
  masked = false,
): string {
  const o = outcomeOf(events);
  const parts: string[] = [];
  const name = (id: string): string => {
    const u = findUnit(before, id);
    return u ? shortName(u) : id;
  };
  // A fall or an erase takes a unit out of the room: not "is down" (a downed member) nor "dies".
  const outIds = events.flatMap((e) => (e.type === 'outOfRoom' ? [e.unit.id] : []));
  for (const u of before.units) {
    const hurt = o.damage[u.id];
    const out = outIds.includes(u.id);
    const dies = !out && o.kills.includes(u.id);
    const shield = o.shields[u.id];
    const bits: string[] = [];
    if (hurt !== undefined) bits.push(hurt > 0 ? `−${hurt}` : 'blocked');
    if (out) bits.push('is out of the room');
    else if (dies) bits.push(u.kind === 'member' ? 'is down' : 'dies');
    if (shield) bits.push(`+${shield} shield`);
    if (o.marked.includes(u.id) && !dies) bits.push('marked');
    if (bits.length) parts.push(`${name(u.id)} ${bits.join(' ')}`);
  }
  for (const e of events) {
    if (e.type === 'push') {
      const how = e.cause === 'pull' ? 'pulled' : 'pushed';
      parts.push(`${name(e.unit.id)} ${how} ${e.dir}`);
    } else if (e.type === 'moved' && e.cause === 'hop') {
      parts.push(`lands at ${label(e.to)}`);
    } else if (e.type === 'swapped') {
      parts.push(`${name(e.unit.id)} and ${name(e.with.id)} trade places`);
    }
  }
  if (parts.length === 0) {
    const lands = events.find((e) => e.type === 'lands' || e.type === 'stopped');
    if (lands?.type === 'stopped') parts.push(`stopped by ${lands.by} at ${label(lands.at)}`);
    else if (lands?.type === 'lands') parts.push(`lands at ${label(lands.at)}`);
    else {
      const aimed = events.find((e) => e.type === 'aimed');
      const at = aimed?.type === 'aimed' ? aimed.targets : [];
      const who = at.map((t) => (t.kind === 'unit' ? name(t.unit) : label(t.at)));
      if (who.length) parts.push(`aims at ${who.join(', ')}`);
      // A masked preview never says "no effect": that would hint at what the blank holds (D2).
      else if (!masked) parts.push('no effect');
    }
  }
  const base = parts.length
    ? `${actionLabel(before, action)}: ${parts.join(', ')}`
    : actionLabel(before, action);
  // The habit chip (AH-6): each habit that decided something names itself, once.
  const habits = [...new Set(events.flatMap((e) => (e.habit ? [e.habit] : [])))];
  return habits.length ? `${base} · ${habits.map((h) => HABITS[h].line).join(' · ')}` : base;
}

// ── Captions ────────────────────────────────────────────

function memberHint(s: BattleState, m: MemberUnit): string {
  const canMove = legalMoves(s, m.id).length > 0;
  const spells = castableSpells(s, m.id);
  const canCast = spells.some((sp) => sp.usable);
  const own = actionOf(m);
  const canBasic = !!own && !m.acted && basicDirs(s, m.id).length > 0;
  const undo = canUndoMove(s, m.id);
  if (!canMove && m.acted) {
    const next = members(s).find((o) => o.id !== m.id && isAlive(o) && (!o.moved || !o.acted));
    return `${m.name} is done this turn. ${next ? `Tap ${next.name} or End turn.` : 'Tap End turn.'}`;
  }
  const acts: string[] = [];
  if (canMove) acts.push('tap a dot to move');
  if (canCast) acts.push('pick a spell');
  else if (!m.acted && spells.length && !canCast) acts.push('no charges left');
  if (own && canBasic) acts.push(BASIC_LABEL[own].name);
  if (undo) acts.push('Undo move');
  if (acts.length === 0) return `${m.name}: nothing to do.`;
  const last = acts.pop();
  return `${m.name}: ${acts.length ? `${acts.join(', ')} or ${last}` : last}.`;
}

function aimHint(s: BattleState, mode: Extract<InputMode, { kind: 'aim' }>): string {
  const m = findUnit(s, mode.unit);
  const spell = m?.kind === 'member' ? spellOf(m, mode.spell) : null;
  if (!spell) return 'Pick a target.';
  const name = RUNES[spell.source].name;
  switch (spell.source) {
    case 'bolt':
      return `${name}: tap any tile in a lit line to aim it that way.`;
    case 'splash':
      return `${name}: tap a tile within 3 to burst there (3×3, hits allies too).`;
    case 'touch':
      return `${name}: tap yourself or an adjacent tile.`;
    case 'vat':
      return `${name}: tap a tile within 1 for the top-left corner of a 2×2.`;
  }
}

export interface Caption {
  text: string;
  tone: 'hint' | 'event' | 'warn';
}

/** What a tap does right now. Every input mode has one. */
export function hintFor(mode: InputMode, s: BattleState): Caption {
  if (s.phase === 'won') return { text: 'The party wins.', tone: 'event' };
  if (s.phase === 'lost') return { text: 'The party is wiped out.', tone: 'event' };
  const note = 'note' in mode && mode.note ? mode.note : null;
  const withNote = (text: string): Caption =>
    note ? { text: `${note} ${text}`, tone: 'warn' } : { text, tone: 'hint' };
  switch (mode.kind) {
    case 'idle': {
      const ready = members(s).some((m) => isAlive(m) && (!m.moved || !m.acted));
      return withNote(
        ready
          ? 'Tap a party member to act, or an enemy to read its intent.'
          : 'Everyone has acted. Tap End turn.',
      );
    }
    case 'member': {
      const m = findUnit(s, mode.unit);
      return withNote(m?.kind === 'member' ? memberHint(s, m) : 'Tap a party member.');
    }
    case 'aim':
      return withNote(aimHint(s, mode));
    case 'basic':
      return withNote(BASIC_LABEL[mode.action].hint);
    case 'confirm':
      return {
        text: `${mode.preview.summary}. Tap again or Confirm.`,
        tone: mode.preview.warning ? 'warn' : 'hint',
      };
    case 'inspect': {
      const u = unitAt(s, mode.at);
      const tile = tileAt(s, mode.at);
      const text = u
        ? `${unitLine(s, u)}${tile.terrain.vent ? ' · on a vent' : ''}`
        : tileLine(tile, mode.at);
      return { text, tone: 'hint' };
    }
  }
}

/** Members whose tile an enemy attack would hit as things stand. */
export function threatenedMembers(
  s: BattleState,
  footnotes: Footnotes = {},
  phase: readonly GameEvent[] = [],
): string[] {
  const out: string[] = [];
  for (const u of livingUnits(s)) {
    if (u.kind !== 'enemy') continue;
    const p = intentPreview(s, u);
    const victim = p?.hit ? unitAt(s, p.hit) : null;
    if (victim?.kind === 'member' && !out.includes(victim.id)) out.push(victim.id);
  }
  // A rival's shown spell warns for whoever it would hurt, even by an unwitnessed line (D3).
  for (const u of livingUnits(s)) {
    if (u.kind !== 'enemy' || !u.rival) continue;
    for (const id of rivalReadout(s, u, null, footnotes, phase)?.hurt ?? [])
      if (!out.includes(id)) out.push(id);
  }
  return out;
}

// ── Expedition wording ──

/** "Stain", "Fire", "Bonfire": the title of a named result (`compound:stain`, `burst:fire`, `idiom:bonfire`). */
export function namedTitle(id: string): string {
  const entry = CODEX.find((c) => c.id === id);
  if (entry) return entry.title;
  const [what = '', ref = ''] = id.split(':');
  if (what === 'idiom') return IDIOMS.find((i) => i.id === ref)?.name ?? ref;
  const plain = id.slice(what.length + 1).replace(/^page:/, '');
  const spaced = plain.replace(/([A-Z])/g, ' $1').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * A method's headline on an offer card. The card has no parts yet, so `{0}`, `{1}` and `{event}`
 * take neutral words (never the raw template); the first letter is capitalised.
 */
export function methodOfferHeadline(method: MethodId): string {
  const filled = METHODS[method].headline
    .replace('{0}', 'the action')
    .replace('{1}', 'an action')
    .replace('{event}', 'is hit');
  return filled.charAt(0).toUpperCase() + filled.slice(1);
}

/** One line for a loot item: name, then what it does. */
export function lootLine(item: LootItem): { title: string; text: string } {
  // A district's own kinds (the bridges' pass, the ink quarter's signed term) read from the registry.
  const district = describeLootFor(item);
  if (district) return district;
  switch (item.kind) {
    case 'rune':
      return {
        title: `${RUNES[item.rune].name}, a rune page`,
        text: RUNES[item.rune].headline,
      };
    case 'method':
      return { title: METHODS[item.method].name, text: methodOfferHeadline(item.method) };
    case 'ink':
      return {
        title: `+${item.amount} ink`,
        text: 'A bigger ink pot for every page in the household.',
      };
    case 'solvent':
      return { title: SOLVENTS[item.solvent].name, text: SOLVENTS[item.solvent].rule };
    case 'vellum':
      return {
        title: `Vellum ×${item.amount}`,
        text: 'Fine skin for a fair copy. Compiling a proven pattern costs one sheet.',
      };
    case 'doorway':
      return {
        title: 'A quiet doorway',
        text: 'Somewhere to sit and rewire your lattices before going on.',
      };
    case 'key':
      return {
        title: `A key to ${DISTRICTS[item.district].name}`,
        text: 'Bring it home and the way opens.',
      };
    case 'recruit': {
      const def = isApprenticeId(item.apprentice) ? APPRENTICES[item.apprentice] : undefined;
      return def
        ? { title: def.name, text: `Someone joins you. ${def.blurb}` }
        : { title: item.kind, text: '' };
    }
    default: {
      return { title: item.kind, text: '' };
    }
  }
}

/** A short label for a loot item where space is tight ("Bolt", "+2 ink"). */
export function lootName(item: LootItem): string {
  return lootLine(item).title;
}

/** "the flooded stair", "the Heart of the Seam": a place name inside a sentence. */
export function inSentence(place: string): string {
  return place.startsWith('The ') ? `the ${place.slice(4)}` : `the ${place}`;
}

// ── The rival sheet (RV-8) ──────────────────────────────

/** One rune on a rival spell's drawing, placed on a small grid (column and row from 0). */
export interface RivalSheetCell {
  col: number;
  row: number;
  rune: RuneId;
  dir: Dir | undefined;
}

/** One spell of a rival's kit, drawn read-only. */
export interface RivalSheetSpell {
  id: string;
  name: string;
  charges: number;
  max: number;
  cols: number;
  rows: number;
  cells: RivalSheetCell[];
  /** The ordinary headline of each distinct rune, in reading order (D1: always true, always shown). */
  headlines: { rune: RuneId; name: string; text: string }[];
  /** Fine print the household has witnessed for these runes: unwitnessed lines are never listed. */
  fine: string[];
}

/** What selecting a rival shows (rivals §1: reading a rival). */
export interface RivalSheetView {
  name: string;
  /** Personal name, or null for the faceless office. */
  person: string | null;
  /** The line the rival speaks on stepping in, or null. */
  opening: string | null;
  hp: number;
  maxHp: number;
  blurb: string;
  spells: RivalSheetSpell[];
  /** The signature trick, shown apart from the spells: his alone. */
  trick: { name: string; text: string } | null;
  /** The current plan in one sentence. */
  plan: string;
}

/**
 * The rival sheet's view model: each kit spell's lattice, ordinary headlines, charges left, the
 * trick, and the plan as shown. Fine print appears only for lines in `witnessed` (null = none).
 */
export function rivalSheet(
  s: BattleState,
  e: EnemyUnit,
  witnessed: ReadonlySet<LineId> | null = null,
  footnotes: Footnotes = {},
): RivalSheetView | null {
  const def = rivalDefOf(e);
  if (!def || !e.rival) return null;
  const spells = def.spells.map((sp): RivalSheetSpell => {
    const placed = parseLattice(sp.lattice).runes.flatMap((p) =>
      'rune' in p && p.rune in RUNES ? [{ at: p.at, rune: p.rune as RuneId, dir: p.dir }] : [],
    );
    const minX = Math.min(...placed.map((p) => p.at.x));
    const minY = Math.min(...placed.map((p) => p.at.y));
    const maxX = Math.max(...placed.map((p) => p.at.x));
    const maxY = Math.max(...placed.map((p) => p.at.y));
    const runes = [...new Set(placed.map((p) => p.rune))];
    return {
      id: sp.id,
      name: sp.name,
      charges: e.rival?.charges[sp.id] ?? 0,
      max: sp.charges,
      cols: placed.length ? maxX - minX + 1 : 0,
      rows: placed.length ? maxY - minY + 1 : 0,
      cells: placed.map((p) => ({
        col: p.at.x - minX,
        row: p.at.y - minY,
        rune: p.rune,
        dir: p.dir,
      })),
      headlines: runes.map((r) => ({ rune: r, name: RUNES[r].name, text: RUNES[r].headline })),
      fine: LINES.filter(
        (l) => runes.some((r) => r === l.subject) && witnessed?.has(l.id) === true,
      ).map((l) => l.text),
    };
  });
  const trick = def.trick
    ? (RIVAL_TRICK_TEXT[def.trick] ?? { name: def.trick, text: 'His alone.' })
    : null;
  const plan =
    e.hp <= 0
      ? 'Defeated.'
      : e.intent
        ? `${def.name} ${intentPhrase(s, e, footnotes)}.`
        : `${def.name} is waiting.`;
  return {
    name: def.name,
    person: def.person ?? null,
    opening: def.opening ?? null,
    hp: e.hp,
    maxHp: e.maxHp,
    blurb: def.blurb,
    spells,
    trick,
    plan,
  };
}

// ── The bathhouses' gauge (BH-12) ───────────────────────

/** What the boil-over gauge says about the next round end, in words; null when the rule is off the board. */
export interface GaugeLine {
  /** The warning banner's text when it boils, else the quiet reading ("Steam 5 of 12, rising to 7"). */
  text: string;
  boils: boolean;
  /** Party members it would storm, by name (the harm ring's units). */
  harm: string[];
}

export function gaugeLine(s: BattleState): GaugeLine | null {
  return describeGaugeFor(s);
}

/** The tiles a `bathhouses:boilOver` event stormed; empty for any other event or a malformed one. */
export function boilOverTiles(e: { type: string; data?: unknown }): Coord[] {
  return e.type === 'bathhouses:boilOver' ? eventTilesFor(e) : [];
}

/** The tiles a `bridges:collapse` event drops (BR-14); empty for any other event or a malformed one. */
export function fallenTiles(e: { type: string; data?: unknown }): Coord[] {
  return e.type === 'bridges:collapse' ? eventTilesFor(e) : [];
}
