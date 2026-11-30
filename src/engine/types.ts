import type {
  ApprenticeId,
  AttackId,
  AuraRuneId,
  BasicActionId,
  BindEvent,
  CompoundId,
  DistrictId,
  Drawing,
  EdgeRule,
  EnemyId,
  FootnoteSubject,
  HabitId,
  InventionDef,
  Lean,
  LineId,
  Meets,
  MemberId,
  MethodId,
  RuneId,
  RuneRef,
  SealRuneId,
  SlotKey,
  SolventId,
  SourceRuneId,
  StateId,
  TriggerRuneId,
} from '$data';
import type { KitGoal, PaperId } from '$data/districts/index';
import type { RivalPageId, RivalSpellId, TrickId } from '$data/rivals';
import type {
  CityCheckpoints,
  Json,
  KitId,
  KitLootItem,
  OutCause,
  RuleStates,
  StepId,
  TilePiece,
  TripKitState,
} from './districts/types';
import type { GameEvent } from './events';
import type { Coord, Dir } from './grid';
import type { ObjectRef, RivalState, Telegraph } from './rivals/types';

export type CellKey = string; // "x,y"
export type SpellKey = CellKey; // the source rune's lattice cell
export type UnitId = string; // MemberId for members; `${enemyId}-${n}` (n from 1, per def, board reading order)

// ── Lattice ─────────────────────────────────────────────
export interface PlacedRune {
  at: Coord;
  rune: RuneRef; // an authored rune or a household invention
  dir?: Dir; // iff the rune is an arrow rune (sources, Bend)
}
/** A compiled Glyph sitting in one socket. Its arrow is the way in (plan P4). */
export interface PlacedGlyph {
  at: Coord;
  glyph: GlyphId;
  dir: Dir;
  /** Arguments for the Glyph's open cells, by local cell key; a missing one means the default (M21). */
  args?: Readonly<Record<CellKey, GlyphArg>>;
}
/** The rune an open cell takes on this placement (M21, P7: a Kind or an Action). */
export interface GlyphArg {
  rune: RuneRef;
  dir?: Dir;
}
/** What a lattice socket can hold. */
export type Placed = PlacedRune | PlacedGlyph;
export const isGlyph = (p: Placed): p is PlacedGlyph => 'glyph' in p;

export type GlyphId = string;
/**
 * A Fair Copy: a proven cluster compressed into one socket. `cells` are in the Glyph's local
 * frame, where flow enters at `entry` travelling 'right' (a Spell Glyph's inner source points
 * 'right'). Placed with dir d, the local frame is rotated so 'right' becomes d.
 */
export interface GlyphDef {
  id: GlyphId;
  name: string;
  kind: 'spell' | 'payload';
  cells: readonly PlacedRune[];
  entry: Coord;
  exits: readonly { from: Coord; dir: Dir }[]; // local; inner walk order
  /** Idioms are log patterns now (P7): always null on new Glyphs. */
  idiom: string | null;
  /** 1 on compile; a revision makes max + 1 (M17). The current version lives in `Profile.glyphs`. */
  version: number;
  /** Open cells (local cell keys) that take an argument at placement (M21). A setting, not the inside. */
  params: readonly CellKey[];
  /** The extra exit's local side (up, right or down), active only at Reliability silver (M26). */
  extraExit: Dir | null;
  /** Ink off from the Economy tier. Only in the effective view (`glyphLibrary`), never saved. */
  discount?: number;
}
/** What a revision edits: the inside, never the settings (M20). */
export type GlyphInside = Pick<GlyphDef, 'kind' | 'cells' | 'entry'>;
export type GlyphLibrary = Readonly<Record<GlyphId, GlyphDef>>;
export type InventionLibrary = Readonly<Record<`inv:${string}`, InventionDef>>;

export interface FixedLatticeShape {
  /** Existing ASCII/scenario shapes omit the discriminant. */
  kind?: 'fixed';
  width: number;
  height: number;
  holes: readonly Coord[];
}
/** Derived framing only: every valid lattice coordinate is writable. */
export interface GrowingLatticeShape {
  kind: 'growing';
  origin: Coord;
  width: number;
  height: number;
  holes: readonly [];
}
export type LatticeShape = FixedLatticeShape | GrowingLatticeShape;
export interface Lattice {
  shape: LatticeShape;
  runes: readonly Placed[];
}

// ── Spells and steps (plan §2.3) ────────────────────────
interface StepBase {
  at: Coord; // lattice cell (a Glyph's socket)
  inner?: Coord; // inside a Glyph: the local cell
  glyph?: GlyphId; // retained by stored steps after the original recorder is gone
  via?: readonly Coord[]; // shape cells walked to reach it (Bend)
  viaInner?: readonly Coord[];
  /** Quarter turns (clockwise) of the Bends crossed since the previous step, for the Bend capstones. */
  turn?: 1 | 2 | 3;
}
/** Margin inventions are auras too. */
export type AuraRef = AuraRuneId | `inv:${string}`;
/** One wired rune after the Source. Bend leaves no step (R6). */
export type Step =
  | (StepBase & {
      role: 'action' | 'kind';
      rune: RuneRef;
      auras: readonly AuraRef[];
      next: Step | null;
    })
  | (StepBase & { role: 'trigger'; rune: TriggerRuneId; next: Step | null })
  | (StepBase & { role: 'shape'; rune: 'seep' | 'lay' | 'toll'; next: Step | null })
  | (StepBase & { role: 'fork'; left: Step | null; right: Step | null })
  | (StepBase & { role: 'seal'; rune: SealRuneId; rest: Step | null }) // J1: the rest goes in the jar
  /**
   * A Glyph's extra exit (M27): the flow leaves the Glyph twice, and both continuations act on
   * the same targets, in order. `at` is the Glyph's socket.
   */
  | (StepBase & { role: 'split'; branches: readonly Step[] });

export interface PathCell {
  at: Coord;
  rune: RuneRef;
  dir: Dir; // travel direction on entry (source: its arrow)
  inner?: Coord; // inside a Glyph: `at` is the socket, `inner` the local cell
}
export interface AuraTouch {
  aura: AuraRef;
  from: Coord; // aura cell
  to: Coord; // touched path/source cell
}
/** One cell that fired in a cast (proof masks; plan P7). `at` is the lattice cell. */
export interface FiredCell {
  at: Coord;
  rune: RuneRef | null; // null for a Glyph socket
  glyph?: GlyphId;
  dir?: Dir;
}
export interface Spell {
  key: SpellKey;
  at: Coord;
  source: SourceRuneId;
  sourceAuras: readonly AuraRef[]; // auras touching the source cell
  first: Step | null;
  charges: number;
  path: readonly PathCell[]; // every cell the flow entered, in walk order (for highlighting)
  ink: number; // what it costs on the page (P33)
  glyph?: GlyphId; // set when the source is a Spell Glyph (`source` is then its inner source)
  /** Every cell the flow entered as proof sees it (a Glyph's inner cells collapse to its socket). */
  cells?: readonly FiredCell[];
}
export interface CompiledLattice {
  spells: Spell[];
  reached: CellKey[];
  auraTouches: AuraTouch[];
}
export interface LatticeIssue {
  kind: 'ink' | 'owned' | 'socket' | 'arrow' | 'overlap' | 'arg';
  at?: Coord;
  rune?: RuneRef;
  message: string;
}

// ── Board (plan §2.2) ───────────────────────────────────
/** Which cast made a board object; every event it later causes carries it (P8, lifetime elegance). */
export interface Origin {
  caster: UnitId;
  spell: SpellKey;
  cast: number; // BattleState.castSeq at cast start
  glyph?: GlyphId;
  /** Socket that made the object, disambiguating repeated uses of a payload Glyph. */
  glyphAt?: Coord;
}
/** A state or compound on a tile. */
export interface Layer {
  id: StateId | CompoundId;
  rounds: number; // rounds left; 0 = permanent (layout plate, or set by Lay)
  origin: Origin | null;
  hits?: number; // plates and Walls: hits left before it breaks
  set?: true; // Lay: permanent until broken
  /** Aura flags read at decay: Afterglow (+1 round once), Steep (spreads each round). */
  afterglow?: true;
  /**
   * Afterglow's margin (`afterglow-cloud-store`, `-hold`, `afterglow-water-renew`): a plain cloud
   * touched by an Afterglow path keeps the gift; a stain keeps remembering it after it is spent.
   */
  glowKept?: true;
  steep?: true;
  steepWide?: true; // a Steep-gifted caster's: it spreads two tiles a round
  /** A slick a unit slid over: the round it was used up in (no pinball, design §4.4). */
  slid?: number;
  /** Brass a conduct left charged (spark-plate-charge): the round it holds for. */
  charged?: number;
  /** A cloud landed on a unit's tile that scalds it at round end (steam-cap-scald). */
  scalds?: true;
  /** A pool that leaves a blot where it clears (oil-slick-short). */
  dregs?: true;
  /**
   * A bound action the tile holds (`bind-cloud-haunt` on a cloud, `bind-cap-snare` on a blot):
   * a unit that enters is marked with it, once per unit per lineage. `once` spends it on the first.
   */
  haunt?: { bound: Bound; origin: Origin | null; lineage: number; kin?: Unit['kind']; once?: true };
}
export interface Terrain {
  water: Dir | null; // canal lane and its current (K-6)
  drop: boolean; // `_`: an open side; a pushed land unit drops (P3)
  vent: boolean; // puffs a cloud when its tile is empty at round end
  grate: boolean; // on water: floats pass, units, movement and projectiles don't (K-10)
  gate: boolean; // a wooden lock gate: blocks like a plate, burns from adjacent fire (K-11)
  lamp: boolean; // where the lamp-mother calls moths (K-17)
}
export interface Jar {
  owner: UnitId;
  event: 'step' | 'dusk'; // Jar opens on a step, Fuse at round end
  rest: Step | null; // what was wired after the Seal
  heading: Dir | null; // the sealing cast's heading (P32)
  origin: Origin;
  seq?: number; // sealing order among the jars on the board: the lowest crumbles first (twoJars)
  /**
   * Monotonic identity from `BattleState.nextJar` (foundations P10): never reused in a battle,
   * so dusk can open exactly the jars it snapshotted. Absent until FD-5 assigns it.
   */
  id?: JarId;
  /** What the sealing step carried, restored when the jar runs (P9). Absent until FD-4. */
  context?: SealedContext;
  /** `fuse-unit-follow`: the foe this Fuse was sealed under; at dusk the jar goes where it stands. */
  carrier?: UnitId;
  /** `fuse-unit-late`: dusks this Fuse has waited through; it opens once this is 1 or more. */
  dusks?: number;
  /** `jar-cap-reseal`: set on the jar the capstone sealed again, so it seals only once. */
  resealed?: true;
}
export type JarId = number;
export interface Tile {
  terrain: Terrain;
  state: Layer | null;
  jar: Jar | null;
  hot: number; // Cinder: rounds left; oil here catches fire
  /** `cinder-cap-brass`: rounds this brass stays hot; a unit on it at round end takes 1. */
  brassHot?: number;
  /** A district board piece (DK-4, P10): `{bell:a}`, `{pier}`; null on a bare tile. */
  piece: TilePiece | null;
}

/** `dir` is from the enemy's CURRENT position at resolve time. */
export interface AttackIntent {
  kind: 'attack';
  attack: AttackId;
  dir: Dir;
  order: number;
}
/** A boss's special intents (K-17): call a moth at a lamp, or flare every moth. */
export type SpecialIntent =
  | { kind: 'summon'; at: Coord; order: number }
  | { kind: 'flare'; order: number };
/** A scripted step (DK-9, P14): a stand-in heart's or district foe's telegraph, acted on next. */
export interface StepIntent {
  kind: 'step';
  step: StepId;
  telegraph: Telegraph;
  order: number;
}
/**
 * A district foe's registered behaviour (DK-IQ D2): `EnemyDef.behaviour` names it; its `plan`
 * made `telegraph` in the enemy phase and its `resolve` acts on it next.
 */
export interface BehaviourIntent {
  kind: 'behaviour';
  id: KitId;
  telegraph: Telegraph;
  order: number;
}
export type Intent = AttackIntent | SpecialIntent | RivalIntent | StepIntent | BehaviourIntent;
/**
 * A rival's intents (rivals plan P2, RV-W0; joined into `Intent` by RV-2). `aim` is the Source's
 * locked native aim; `fallback` is the starved-chain strike tile fixed at planning (null = none).
 */
export type RivalIntent =
  | { kind: 'cast'; spell: RivalSpellId; aim: Aim; fallback: Coord | null; order: number }
  | {
      kind: 'trick';
      trick: TrickId;
      /** The object the order is locked to (the wick's jar): named by id, never by tile. */
      lock: ObjectRef | null;
      data: Json;
      fallback: Coord | null;
      order: number;
    }
  /** Plain approach and strike once the spells are dry; never a fallback. */
  | { kind: 'rivalStrike'; dir: Dir; order: number };

/** What a bound mark holds (Bind). */
export interface Bound {
  action: RuneRef;
  event: BindEvent;
  solvent: SolventId | null;
  heading: Dir | null; // the binding cast's heading, the fallback release heading (P30)
}
export interface Mark {
  deep: boolean; // Deep mark: takes two Sparks to clear
  lineage: number; // spread copies share one lineage (§6.4 limit 3)
  bound: Bound | null;
  origin: Origin | null;
  wax?: true; // Wax solvent: never spreads, fire melts it unspent
  /** `bind-mark-layered`: the second action a deep mark holds, released after the first. */
  layer?: Bound | null;
  /** `gallnut-unit-heavy`: a Gallnut mark that keeps its bearer from sliding on oil. */
  heavy?: true;
}
interface UnitBase {
  id: UnitId;
  name: string;
  pos: Coord;
  hp: number;
  maxHp: number;
  shield: number;
  guardUntil: number | null; // round at whose player phase start Guard's shield ends (P27)
  mark: Mark | null;
  collar: Origin | null | false; // false = none; null = layout (born brass)
  shackle: number; // rounds left; 0 = none
  held: number; // Hold/Rivet: rounds left
  /** Footnotes (`hold-held-exposed`, `hold-held-shake`): Holds landed during the current hold, read only while `held > 0`. */
  holds?: number;
  /** Footnote `rivet-unit-anvil`: held by Rivet (not a Hold); cleared when the hold ends or a Hold lands. */
  riveted?: true;
  /** Footnotes (`hold-held-shake`): no Hold lands on this unit while the round is at most this. */
  holdFreeUntil?: number;
  stunned: boolean; // skips its next action (dropped elite)
  elite: boolean; // members count as elites (P19)
  lastMove: Dir | null; // this turn, for Touch-self headings (P22)
  /** Footnotes: the last step of an earlier turn (`touch-member-memory`). */
  prevMove?: Dir | null;
  /** Footnotes: tiles walked in a straight line to the last step this turn (`touch-member-runup`). */
  run?: number;
  /** Footnotes: a second Guard left the shield barbed (`guard-shielded-thorns`) while it lasts. */
  thorns?: true;
  /** `afterglow-cloud-steam`, `steam-unit-hide`: the next foe attack on this unit in a cloud misses, under this line. */
  dodge?: LineId;
  /** `brass-unit-light`: the collar cast this round wears off at round end. */
  collarLight?: true;
  /** Out of the room (P11, `removeFromRoom`): off the board until the room ends; absent = in it. */
  out?: OutCause | null;
  /** Ignored by `checkEnd` (the barge crate, CN §9). */
  bystander?: true;
  /** The crate reached its mooring (CN P5): anchored there for the rest of the room. */
  moored?: true;
}
export interface UndoRecord {
  from: Coord;
}
export interface MemberUnit extends UnitBase {
  kind: 'member';
  def: MemberId;
  move: number;
  moved: boolean;
  acted: boolean;
  undo: UndoRecord | null;
  spells: Spell[];
  charges: Record<SpellKey, number>;
  lean: Lean;
  /** Her basic action (HC P14): the registry's, or a Lab/test kit's (AH). */
  action: BasicActionId;
}
export interface EnemyUnit extends UnitBase {
  kind: 'enemy';
  def: EnemyId;
  intent: Intent | null;
  /** Rival units only (RV-1): compiled kit, charges, trick state. */
  rival?: RivalState;
}
/** hp 0 = dead/down: stays in the array, ignored by all board queries. */
export type Unit = MemberUnit | EnemyUnit;

// ── Resolution (plan §2.4) ──────────────────────────────
export type Target = { kind: 'unit'; unit: UnitId } | { kind: 'tile'; at: Coord };
export type Aim =
  | { kind: 'dir'; dir: Dir } // Bolt
  | { kind: 'tile'; at: Coord } // Splash, Vat; Touch on an adjacent unit or tile
  | { kind: 'self' }; // Touch on yourself
/** The board as it stood when the cast began (R8); triggers read only this. */
export interface Snapshot {
  tiles: readonly Tile[];
  units: readonly Unit[];
  landed: BattleState['landed'];
}
/** What flows down a spell's steps. */
export interface Flow {
  caster: UnitId;
  origin: Origin;
  snapshot: Snapshot;
  /** The heading for a target (R4, P22): Bolt's aim, Touch's direction, area: centre outward. */
  headings: ReadonlyMap<string, Dir | null>; // by targetKey
  lay: boolean; // a Lay upstream: what lands sets for good
  gifted: boolean; // the caster is gifted in the current rune's school (per step)
  solvent: SolventId | null; // inside a flavoured invention
  habit: HabitId | null;
  /** Auras among the step's that the caster is gifted in (design §9): one step better. */
  giftedAuras?: readonly AuraRuneId[];
  depth: number; // invention nesting guard (§6.4 limit 1)
  /** Running as a repeat coming due: it may not schedule another (§6.4 limit 5). */
  repeated?: boolean;
  /** A Wick invention coming due: it has waited, so it acts now (E8). */
  woken?: boolean;
  /** Fog jar: how many steps weaker this reach is (push, damage; min 0) (E8). */
  weaker?: number;
  auras: readonly AuraRef[]; // auras touching the current step
  /** Footnotes: the cast's source rune, and a Splash's unit targets (read by Shove, Strike, Spark). */
  src?: SourceRuneId;
  area?: readonly UnitId[];
  /** A Splash's centre, read by `splash-cap-trail`. */
  centre?: Coord;
  /**
   * After a Seep: the keys of your own party beside a target (`seep:member`) and of every
   * neighbour it added (`seep-cap-chain`, which runs once: `chained`).
   */
  seep?: { members: readonly string[]; neighbours: readonly string[]; chained?: true };
}
export const targetKey = (t: Target): string =>
  t.kind === 'unit' ? `u:${t.unit}` : `t:${t.at.x},${t.at.y}`;

/**
 * The part of a `Flow` a delayed run keeps from the moment it was sealed (foundations P9): a jar's
 * rest or a scheduled entry runs with these instead of starting bare. `woken` and `repeated` are
 * not part of it: they belong to the run coming due (limit 5, nested Wick waits its own round).
 */
export interface SealedContext {
  auras: readonly AuraRef[];
  giftedAuras?: readonly AuraRuneId[];
  weaker?: number;
  habit: HabitId | null;
}

/** What Graphite puts back: tile states and where units stood (E8). */
export interface BoardUndo {
  tiles: { at: Coord; state: Layer | null }[];
  units: { id: UnitId; pos: Coord }[];
  /** `graphite-unit-redraw`: tiles that held pencil when the invention began, and now hold a blank. */
  redraw?: Coord[];
  /** `graphite-cap-trace`: the marks and jars the invention placed (absent before it ran). */
  placed?: { marks: UnitId[]; jars: Coord[] };
}

/**
 * A repeat, Wick, Graphite, Filings, Thunderhead or Pitch waiting for its moment (E6). `brink` is
 * `brink-cap-fall` waiting for `hit` to fall this dusk.
 */
export interface Scheduled {
  when: 'ownerTurn' | 'roundEnd' | 'nextRoundEnd';
  owner: UnitId;
  step: Step | RuneRef;
  target: Target;
  heading: Dir | null;
  origin: Origin;
  /** The flavour the scheduled run keeps (a flavoured Repeat repeats flavoured). */
  solvent?: SolventId | null;
  /** Graphite: the board as it was before the invention; restored when the entry comes due. */
  undo?: BoardUndo;
  /** The sealing step's auras, gifted auras, weakness and habit (P9). Absent until FD-4. */
  context?: SealedContext;
  kind: 'repeat' | 'margin' | 'wick' | 'graphite' | 'filings' | 'thunderhead' | 'pitch' | 'brink';
  /** Footnotes: the unit first hit (a repeat's follow, step and pushed lines), and whether it is followed. */
  hit?: UnitId;
  follow?: true;
  /** Footnotes: turns an empty tile may still wait before the entry lapses (patient, wait). */
  wait?: number;
  /** Footnotes (Pitch, Wick): the tile a drifting wait last left; rounds a Wick still holds; a second dusk run spent. */
  drifted?: Coord;
  holds?: number;
  twice?: true;
  /** Footnotes (`filings-bell-twice`): runs of a Filings entry still to come after this one. */
  again?: number;
}

// ── Battle ──────────────────────────────────────────────
export type BattlePhase = 'player' | 'won' | 'lost';
export interface BattleState {
  title: string;
  width: number;
  height: number;
  edge: EdgeRule; // the district's edge (P3)
  tiles: Tile[]; // row-major, index y*width+x
  units: Unit[]; // creation order = board reading order (members and enemies interleaved)
  round: number;
  phase: BattlePhase;
  rngState: number;
  lab: boolean; // charges are not spent
  /** A threshold room's goal (K-22, the kit's goals DK-IQ D3): won when met, never by clearing the board. */
  objective?: KitGoal;
  castSeq: number; // casts so far this battle (Origin.cast)
  /** The next `Jar.id` to hand out (P10); absent reads as 1. Only ever grows. */
  nextJar?: JarId;
  /** Mark lineages: who each has reached, once per fight (§6.4 limit 3). */
  lineages: Record<number, { reached: UnitId[] }>;
  /** `bind-cloud-late`: bound marks whose spread waits for round end. */
  lateSpreads?: { unit: UnitId; lineage: number }[];
  nextLineage: number;
  scheduled: Scheduled[];
  /** Brass a conduct left humming this round (`conduct-network-hum`); cleared at round end. */
  hum?: Coord[];
  /** The household's inventions, so a Conduct, Bind or Repeat can be run from its id (E7). */
  inventions: InventionLibrary;
  /** This player phase's casts and every target they touched (Unison, P26). */
  landed: { caster: UnitId; targets: string[] }[];
  /** Things met this battle, for `Profile.met` (the Bench palette, P37). */
  met: Meets[];
  /** Compounds, bursts and idioms already named this battle (D7). */
  named: string[];
  /** What the last Erase that removed anything took (AH P18); absent or null = nothing yet. */
  erased?: ErasedRecord | null;
  /**
   * Board rules' own state by id (P8, DK-3): the rules this fight runs under. A listed rule is put
   * here at setup (`listRules`); a rule its board brings at battle creation (`initBroughtRules`). Absent = {}.
   */
  rules?: RuleStates;
}

/** One thing an Erase removed, with its own origin kept (AH P18: a restore keeps the elegance). */
export type ErasedPart =
  | { kind: 'state'; at: Coord; layer: Layer }
  | { kind: 'jar'; at: Coord; jar: Jar }
  | { kind: 'mark'; unit: UnitId; mark: Mark; beside?: true }
  | { kind: 'collar'; unit: UnitId; collar: Origin | null }
  | { kind: 'shackle'; unit: UnitId; rounds: number };
/**
 * The last Erase that removed anything (AH P18), whoever cast it: per target, what it took. A
 * newer Erase that removes something replaces it; a restore consumes the target's entry.
 */
export interface ErasedRecord {
  by: UnitId;
  cast: number; // BattleState.castSeq of that Erase
  entries: readonly { target: Target; parts: readonly ErasedPart[] }[];
}

/** The fine-print line that caused an event, and the cast whose board object did (§2.6). */
export interface EventMeta {
  line?: LineId;
  origin?: Origin;
  /** The habit whose headline caused it (AH P11): shown in previews, never masked. */
  habit?: HabitId;
}

export type Action =
  | { type: 'move'; unit: UnitId; to: Coord }
  | { type: 'undoMove'; unit: UnitId }
  | { type: 'cast'; unit: UnitId; spell: SpellKey; aim: Aim }
  | { type: 'shove'; unit: UnitId; dir: Dir }
  | BasicAction
  | { type: 'endTurn' };
/** The three new basic actions (AH P1), shaped like `shove`: `dir` points from the caster. */
export type BasicActionType = Exclude<BasicActionId, 'shove'>;
export interface BasicAction {
  type: BasicActionType;
  unit: UnitId;
  dir: Dir;
}
export interface ActionResult {
  state: BattleState;
  events: GameEvent[];
}

export interface PartyInit {
  hp?: number;
  spells?: Spell[];
  charges?: Record<SpellKey, number>;
  /**
   * Lab/test kit overrides (AH): any action or habit for this apprentice (null = no habit).
   * `spawnMember` honours them from AH-1 on; until then the scenario harness applies `kits`.
   */
  action?: BasicActionId;
  habit?: HabitId | null;
}
export interface BattleSpec {
  title: string;
  board: string;
  seed: number;
  edge?: EdgeRule; // default 'wall' (P3)
  party?: Partial<Record<MemberId, PartyInit>>; // member tokens on the board are spawned; this overrides hp/spells/charges
  hp?: Readonly<Record<string, number>>; // by label, any unit
  enemyHp?: Readonly<Partial<Record<EnemyId, number>>>; // starting and maximum HP by enemy definition
  intents?: Readonly<Record<string, Dir>>; // by label; if given, round-1 AI telegraph is skipped, unlisted enemies idle
  /** Rival intents pinned by label (RV-2): telegraphed every round in place of planning. */
  pins?: Readonly<Record<string, RivalIntent>>;
  lab?: boolean;
  objective?: KitGoal;
  inventions?: InventionLibrary; // the household's inventions (default none)
  /**
   * HC P3/P4: the party (1–3, slot order) placed on the board's start points (`P`). Absent: the
   * board's own apprentice tokens are the party (tests, Lab).
   */
  lineup?: readonly MemberId[];
  /** The start-point draw's seed (`startSeedFor`); default `deriveSeed(seed, START_SALT)`. */
  startSeed?: number;
}

// ── Run layer (plan §2.8; R1 rebuilds it) ───────────────
/** The built-in loot items; `LootItem` adds the kit's kinds (DK-7, `KitLootItem`). */
export type CoreLootItem =
  | { kind: 'rune'; rune: RuneId }
  | { kind: 'method'; method: MethodId }
  | { kind: 'solvent'; solvent: SolventId }
  | { kind: 'ink'; amount: number } // raises the household's one allowance (HC P6)
  | { kind: 'vellum'; amount: number }
  | { kind: 'doorway' } // never banked: picking it opens field rewiring (plan S11)
  | { kind: 'key'; district: DistrictId }; // opens `district` when banked (K-23)
/** Any loot item: the core ones plus recruit, bindEvent and district kinds (DK-7). */
export type LootItem = KitLootItem;

/** A trip slot, left to right on the shelf. */
export type SlotIndex = 0 | 1 | 2;
export type TripSlots = [ApprenticeId | null, ApprenticeId | null, ApprenticeId | null];

/** The household (HC plan §4, party.md §0b): who has joined and the three trip slots. */
export interface Household {
  /** Everyone who has joined, in join order (the pair first on a fresh save). */
  members: ApprenticeId[];
  /** A fresh save: the pair in slots 0 and 1 (HC P8). Never a duplicate, never an outsider. */
  slots: TripSlots;
}

/** One subject's margin: its points, the written line slots and the capstone (variant ids). */
export interface FootnoteEntry {
  points: number;
  slots: Partial<Record<SlotKey, string>>;
  capstone?: string;
}

/**
 * Profile v9 (HC-1): knowledge, not copies (P34). Per-apprentice records are keyed by exactly the
 * household's members; read them through `latticeOf`/`proofOf`, which throw on a missing entry.
 */
export interface Profile {
  known: RuneId[];
  methods: MethodId[];
  /** Learned Bind events (P14); Bind grants hit and enters, rewards grant the rest. */
  bindEvents: BindEvent[];
  inventions: InventionDef[];
  solvents: Record<SolventId, number>;
  household: Household;
  /** One ink allowance for every apprentice's page (HC P6). */
  ink: number;
  lattices: Partial<Record<ApprenticeId, Placed[]>>;
  witnessed: LineId[];
  named: string[]; // named results: 'compound:stain', 'burst:fire', 'idiom:bonfire' (D7)
  met: Meets[];
  foesMet: EnemyId[];
  /** Footnotes per subject, household-wide (FN §4). Habits and basic actions never have one. */
  footnotes: Partial<Record<FootnoteSubject, FootnoteEntry>>;
  /** Every solvent the household has ever held, in first-found order (BL-104; FN-2 records gains). */
  solventsFound: SolventId[];
  vellum: number;
  glyphs: GlyphDef[];
  /** Older versions of Glyphs, with their own records (M17). Kept forever. */
  glyphArchive: GlyphDef[];
  /** Records per `versionKey(id, version)`; a missing one reads as empty (M8). */
  glyphRecords: Record<string, GlyphRecord>;
  proof: Partial<Record<ApprenticeId, FiredCell[][]>>; // cast masks, newest last, capped
  city: CityState;
  /** Found papers (lore registry, DK §9), in found order; banked at once, so a wipe keeps them. */
  papers: PaperId[];
  /** Door arrivals' notes under the attic door (recruitment P3): absent reads as none. */
  recruits?: { notes: ApprenticeId[] };
  /** Recovered rival pages (rivals P11), in recovered order; banked on the win, so a wipe keeps them. */
  pages: RivalPageId[];
  /**
   * The ending's three fields (EN-W0), absent until they differ from empty so older saves keep
   * their form (like `recruits`). Read them through `drawingsOf`, `endingOf` and `ledgerOf`.
   * `drawings`: the drawing table's three page slots (EN P2), written by EN-6.
   */
  drawings?: (Drawing | null)[];
  /** The handover and credits (EN-10, EN-11 set them). */
  ending?: EndingState;
  /** Lifetime counts the credits read (EN P21); fed by EN-1. */
  ledger?: Ledger;
}

export interface EndingState {
  handover: boolean;
  creditsSeen: boolean;
}

/** Lifetime counts (EN P21): casts, the biggest chain ever, and the districts in opening order. */
export interface Ledger {
  casts: number;
  biggest: { chain: number; caster: ApprenticeId; name: string } | null;
  districts: DistrictId[];
}

/** The map's ladder (K-19): heard ⊇ open ⊇ hearts. */
export interface CityState {
  heard: DistrictId[];
  open: DistrictId[];
  hearts: DistrictId[]; // heart cleared at least once
  solved: DistrictId[]; // threshold room solved
  trips: number; // finished trips (returned or wiped)
  fresh: DistrictId[]; // heard since the map was last opened (drawn in new ink); also 'lowerSeam' (display-only) on the Seam's first heart
  /** Checkpoints reached, by district (P5, DK-5a): later trips may start there. Absent = none. */
  checkpoints?: CityCheckpoints;
  /**
   * The lowest lower-Seam floor was reached once, win or wipe (SM P11). Absent = never. Only
   * grows; the sealed door (`ownerDoor`) is derived from it and the Cartographers' heart.
   */
  doorSeen?: boolean;
}

// ── Mastery (records, tiers) ────────────────────────────
export type TierLevel = 0 | 1 | 2 | 3; // none, bronze, silver, gold
/** One cast of a Glyph (one socket): its harm, its base cost plus outer auras, and whether it did anything (M8, M9). */
export interface CastSample {
  harm: number;
  cost: number;
  meaningful: boolean;
}
/** One Glyph version's record (M8). */
export interface GlyphRecord {
  casts: number; // lifetime
  harm: number;
  meaningful: number;
  recent: readonly CastSample[]; // newest last, ≤ TUNING.tierWindow
  best: { economy: TierLevel; reliability: TierLevel }; // never drops
  fired: Readonly<Record<CellKey, number>>; // local cell → casts it fired in
}
/** A tier a Glyph version reached during a trip (M16). */
export interface TierUp {
  glyph: GlyphId;
  name: string;
  version: number;
  metric: 'economy' | 'reliability';
  tier: TierLevel;
}
/** One spell's line in the trip ledger (plan S16). A spell is a member's source cell; `name` is for display. */
export interface SpellTally {
  member: MemberId;
  spell: SpellKey;
  name: string;
  casts: number;
  damage: number;
  kills: number;
  /** The spell's path cells when it was fought (a Glyph socket is one cell), last trip only (M15). */
  cells: CellKey[];
  /** The cells that fired in any of its casts (union of trace cells). */
  fired: CellKey[];
}
/** What a trip did, accumulated at each `finishEncounter` from the event log (plan S16). */
export interface TripStats {
  fights: number; // encounters finished (won or lost)
  spells: SpellTally[]; // first-cast order
  /** The cast with the most reaction events (mixes, bursts, crushes, drops, …). */
  biggestChain: { member: MemberId; spell: SpellKey; name: string; reactions: number } | null;
  discoveries: string[]; // codex ids first found on this trip, in order ('compound:stain', 'idiom:bonfire')
  proofCasts: number; // meaningful casts recorded toward proof
  elegance: TierUp[]; // tier-ups in the order they landed (M16)
  heard: DistrictId[]; // districts heard of on this trip (K-20)
  /** Codex pages whose margin answered during this trip (SM P12); absent when none did. */
  answered?: string[];
}
/** The last finished trip, kept for the trip page (plan S17) until the next trip starts. */
export interface TripRecap {
  district: DistrictId;
  outcome: 'returned' | 'wiped';
  encounter: number; // the deepest encounter index reached
  place: string; // that room's name (its layout's place name)
  stats: TripStats;
  /** The trip's terms (ink quarter; absent on older saves and other districts). */
  terms?: { def: string; status: 'open' | 'paid' | 'broken' }[];
}
/** doorway: rewiring in the field after picking a quiet doorway (plan S11). */
export type TripStatus = 'fight' | 'looting' | 'crossroads' | 'cleared' | 'doorway';
export interface Trip {
  district: DistrictId;
  seed: number;
  encounter: number; // index into `encountersOf(district)` of the current/next fight
  /** fight: go fight `encounter`; looting: pick from offers; crossroads: push or return; cleared: heart won, must return */
  status: TripStatus;
  /** Who set out (1–3, slot order), fixed at `startTrip` (HC-4). A wipe is all of them down. */
  party: ApprenticeId[];
  /** Keyed by `party` exactly: read through `hpOf`/`chargesLeftOf`, which throw for an outsider. */
  hp: Partial<Record<ApprenticeId, number>>;
  charges: Partial<Record<ApprenticeId, Record<SpellKey, number>>>;
  loot: LootItem[]; // pending, banked on return, lost on wipe
  offers: LootItem[];
  picksLeft: number;
  /** The current fight's actions so far (status `fight`): a reload replays them instead of restarting. */
  actions: Action[];
  stats: TripStats;
  /** The trip shape's carry (DK-5a): choices taken, checkpoint, module state. Absent when the district has none. */
  kit?: TripKitState;
}
export interface SaveData {
  profile: Profile;
  trip: Trip | null;
  seedCounter: number;
  lastTrip: TripRecap | null;
}
