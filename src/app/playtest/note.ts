/**
 * The playtest note (BL-138, PL-1): what one note holds, the one function that builds it and the one
 * that checks it. The game and `scripts/playtest/inbox.ts` share this file, so it stays pure and
 * imports nothing.
 */

export const NOTE_FORMAT = 1;

export const NOTE_TYPES = ['bug', 'ux', 'art', 'performance', 'other'] as const;
export type NoteType = (typeof NOTE_TYPES)[number];

export const EVENTS_KEPT = 30;
export const ERRORS_KEPT = 20;
export const UNDER_KEPT = 3;

/** What a pin was dropped on, by name. Null means the page did not say. */
export interface Under {
  testid: string | null;
  /** A board or lattice cell, "x,y" from 0. */
  cell: string | null;
  /** The element's spoken label, which names the unit on a board cell. */
  label: string | null;
  /** The art file, as its id under `src/assets/art/`. */
  art: string | null;
}

export type Point = readonly [x: number, y: number];

/** Positions run from 0 to 1 across the picture, so they fit any image size. */
export interface Pin {
  kind: 'pin';
  n: number;
  x: number;
  y: number;
  under: Under[];
}
export interface Stroke {
  kind: 'stroke';
  points: Point[];
}
export type Mark = Pin | Stroke;

export interface Shot {
  source: 'capture' | 'attached';
  width: number;
  height: number;
  /** `exact`: a position on the picture is the same position on the page. */
  mapping: 'exact' | 'none';
}

export interface NoteScreen {
  route: string;
  params: Record<string, string>;
  resolved: string;
  /** Titles of the open sheets, oldest first. */
  sheets: string[];
  /** Scrolled areas by test id (or tag), in px from the top. */
  scroll: Record<string, number>;
}

export interface NoteDevice {
  width: number;
  height: number;
  dpr: number;
  safari: string | null;
  installed: boolean;
  motion: 'normal' | 'quick';
  reducedMotion: boolean;
}

/** The moment inside a fight that the save does not hold. */
export interface NoteMoment {
  /** The step on screen, counted from 1 inside the last action; null when nothing was playing. */
  playbackStep: number | null;
  selected: string | null;
  input: string;
  peek: string | null;
}

export interface NoteFight extends NoteMoment {
  district: string;
  encounter: number;
  seed: number;
  actionCount: number;
}

export interface NoteStudy {
  member: string;
  tool: string;
  zoom: { mode: string; pitch: number; x: number; y: number } | null;
  /** The open page as text, only while it holds edits the save does not (a quiet doorway). */
  unsavedLattice: string | null;
}

export interface NoteLab extends NoteMoment {
  mode: string;
  scenario: unknown;
  /** Switched-on variants and changed kits, which a scenario has no place for. */
  notCarried: string[];
}

export interface NoteError {
  at: string;
  message: string;
}

export interface NoteFrames {
  medianMs: number;
  worstMs: number;
  /** Screen sharing was on, which can slow the game by itself. */
  sharing: boolean;
}

/** Everything read from the game when the third finger lands. */
export interface NoteContext {
  build: string;
  screen: NoteScreen;
  device: NoteDevice;
  fight: NoteFight | null;
  study: NoteStudy | null;
  lab: NoteLab | null;
  save: string;
  events: string[];
  errors: NoteError[];
  frames: NoteFrames | null;
}

export interface NoteInput {
  id: string;
  createdAt: string;
  type: NoteType | null;
  text: string;
  shot: Shot | null;
  marks: readonly Mark[];
  context: NoteContext;
}

export interface Note extends NoteContext {
  format: typeof NOTE_FORMAT;
  id: string;
  createdAt: string;
  type: NoteType | null;
  text: string;
  shot: Shot | null;
  marks: Mark[];
}

const ID = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z-[a-z0-9]{4}$/;
const SUFFIX = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function isNoteId(id: unknown): id is string {
  return typeof id === 'string' && ID.test(id);
}

/** `2026-12-29T14-03-22Z-k3f9`: sorts by time, safe as a folder name. */
export function noteId(at: Date, random: () => number = Math.random): string {
  const time = `${at.toISOString().slice(0, 19).replace(/:/g, '-')}Z`;
  const tail = Array.from({ length: 4 }, () => SUFFIX[Math.floor(random() * SUFFIX.length)] ?? 'a');
  return `${time}-${tail.join('')}`;
}

const TOKEN = /\b(?:github_pat_|gh[a-z]_)\w+/g;

/** Takes anything shaped like a GitHub key out of a text. Every way out of the logger goes through this. */
export function scrub(text: string): string {
  return text.replace(TOKEN, '[key]');
}

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));
const round4 = (n: number): number => Math.round(clamp01(n) * 10_000) / 10_000;

function tidyMark(mark: Mark, exact: boolean): Mark {
  if (mark.kind === 'stroke') {
    return { kind: 'stroke', points: mark.points.map(([x, y]) => [round4(x), round4(y)]) };
  }
  return {
    kind: 'pin',
    n: mark.n,
    x: round4(mark.x),
    y: round4(mark.y),
    under: exact ? mark.under.slice(0, UNDER_KEPT) : [],
  };
}

/** The note as it is sent. Trims, rounds and caps; nothing shaped like a key survives. */
export function buildNote(input: NoteInput): Note {
  const { context } = input;
  const exact = input.shot === null || input.shot.mapping === 'exact';
  const note: Note = {
    format: NOTE_FORMAT,
    id: input.id,
    createdAt: input.createdAt,
    type: input.type,
    text: input.text.trim(),
    shot: input.shot,
    marks: input.marks.map((m) => tidyMark(m, exact)),
    ...context,
    events: context.events.slice(-EVENTS_KEPT),
    errors: context.errors.slice(-ERRORS_KEPT),
  };
  return JSON.parse(scrub(JSON.stringify(note))) as Note;
}

export function noteText(note: Note): string {
  return `${JSON.stringify(note, null, 2)}\n`;
}

// ── Checking ──

type Rec = Record<string, unknown>;

export type CheckResult = { ok: true; note: Note } | { ok: false; problems: string[] };

const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isStrOrNull = (v: unknown): boolean => v === null || isStr(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isCount = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0;
const isUnit = (v: unknown): boolean => isNum(v) && v >= 0 && v <= 1;
const isBool = (v: unknown): boolean => typeof v === 'boolean';
const listOf = (v: unknown, each: (x: unknown) => boolean): boolean =>
  Array.isArray(v) && v.every(each);
const mapOf = (v: unknown, each: (x: unknown) => boolean): boolean =>
  isRec(v) && Object.values(v).every(each);

const isUnder = (v: unknown): boolean =>
  isRec(v) && [v.testid, v.cell, v.label, v.art].every(isStrOrNull);

function isMark(v: unknown): boolean {
  if (!isRec(v)) return false;
  if (v.kind === 'stroke') {
    return listOf(v.points, (p) => Array.isArray(p) && p.length === 2 && p.every(isUnit));
  }
  return (
    v.kind === 'pin' &&
    isCount(v.n) &&
    isUnit(v.x) &&
    isUnit(v.y) &&
    listOf(v.under, isUnder) &&
    (v.under as unknown[]).length <= UNDER_KEPT
  );
}

const isMoment = (v: Rec): boolean =>
  (v.playbackStep === null || isCount(v.playbackStep)) &&
  isStrOrNull(v.selected) &&
  isStr(v.input) &&
  isStrOrNull(v.peek);

const isShot = (v: unknown): boolean =>
  isRec(v) &&
  (v.source === 'capture' || v.source === 'attached') &&
  isCount(v.width) &&
  isCount(v.height) &&
  (v.mapping === 'exact' || v.mapping === 'none');

const isScreen = (v: unknown): boolean =>
  isRec(v) &&
  isStr(v.route) &&
  isStr(v.resolved) &&
  mapOf(v.params, isStr) &&
  listOf(v.sheets, isStr) &&
  mapOf(v.scroll, isNum);

const isDevice = (v: unknown): boolean =>
  isRec(v) &&
  isNum(v.width) &&
  isNum(v.height) &&
  isNum(v.dpr) &&
  isStrOrNull(v.safari) &&
  isBool(v.installed) &&
  isBool(v.reducedMotion) &&
  (v.motion === 'normal' || v.motion === 'quick');

const isFight = (v: unknown): boolean =>
  isRec(v) &&
  isStr(v.district) &&
  isCount(v.encounter) &&
  isCount(v.seed) &&
  isCount(v.actionCount) &&
  isMoment(v);

const isStudy = (v: unknown): boolean =>
  isRec(v) &&
  isStr(v.member) &&
  isStr(v.tool) &&
  isStrOrNull(v.unsavedLattice) &&
  (v.zoom === null ||
    (isRec(v.zoom) && isStr(v.zoom.mode) && [v.zoom.pitch, v.zoom.x, v.zoom.y].every(isNum)));

const isLab = (v: unknown): boolean =>
  isRec(v) && isStr(v.mode) && 'scenario' in v && listOf(v.notCarried, isStr) && isMoment(v);

const isFrames = (v: unknown): boolean =>
  isRec(v) && isNum(v.medianMs) && isNum(v.worstMs) && isBool(v.sharing);

const orNull =
  (check: (v: unknown) => boolean) =>
  (v: unknown): boolean =>
    v === null || check(v);

const FIELDS: Record<keyof Note, (v: unknown) => boolean> = {
  format: (v) => v === NOTE_FORMAT,
  id: isNoteId,
  createdAt: (v) => isStr(v) && !Number.isNaN(Date.parse(v)),
  type: orNull((v) => NOTE_TYPES.some((t) => t === v)),
  text: isStr,
  shot: orNull(isShot),
  marks: (v) => listOf(v, isMark),
  build: isStr,
  screen: isScreen,
  device: isDevice,
  fight: orNull(isFight),
  study: orNull(isStudy),
  lab: orNull(isLab),
  save: isStr,
  events: (v) => listOf(v, isStr) && (v as unknown[]).length <= EVENTS_KEPT,
  errors: (v) =>
    listOf(v, (e) => isRec(e) && isStr(e.at) && isStr(e.message)) &&
    (v as unknown[]).length <= ERRORS_KEPT,
  frames: orNull(isFrames),
};

/** Checks a parsed `note.json`. Problems name the field and never repeat its content. */
export function checkNote(value: unknown): CheckResult {
  if (!isRec(value)) return { ok: false, problems: ['not an object'] };
  const problems = Object.entries(FIELDS)
    .filter(([field, check]) => !check(value[field]))
    .map(([field]) => `${field} is missing or wrong`);
  for (const field of Object.keys(value)) {
    if (!Object.hasOwn(FIELDS, field)) problems.push('an unknown field');
  }
  if (problems.length > 0) return { ok: false, problems };
  const note = value as unknown as Note;
  if (note.text.trim() === '' && note.marks.length === 0) {
    problems.push('needs a text or a mark');
  }
  if (note.shot?.mapping === 'none' && note.marks.some((m) => m.kind === 'pin' && m.under.length)) {
    problems.push('names what is under a pin without an exact picture');
  }
  if (scrub(JSON.stringify(note)) !== JSON.stringify(note)) problems.push('holds a key');
  return problems.length > 0 ? { ok: false, problems } : { ok: true, note };
}
