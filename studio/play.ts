import {
  type Action,
  applyAction,
  type BattleState,
  enemies,
  type GameEvent,
  isAlive,
  label,
  legalMoves,
  members,
  parseLabel,
  tileAt,
  unitAt,
} from '$engine';
import {
  actionLabel,
  LAYER_NAME,
  previewSummary,
  threatenedMembers,
  tileLine,
  unitLine,
} from '../src/app/describe';
import { spellSummary } from '../src/app/spellSummary';
import { acts } from './players';

const GROUND: Record<string, string> = {
  w: 'water, flows that way',
  d: 'a drop (a fall takes anyone out)',
  v: 'vent (steams each round)',
  g: 'grate over water',
  t: 'gate',
  l: 'lamp',
};
function ground(t: BattleState['tiles'][number]): string {
  const { water, drop, vent, grate, gate, lamp } = t.terrain;
  if (grate) return 'g';
  if (water) return `w${water.charAt(0)}`;
  return drop ? 'd' : vent ? 'v' : gate ? 't' : lamp ? 'l' : '';
}

/** The fight as text, for a player who reads instead of taps. Shows only what the screen shows. */
export function boardText(s: BattleState): string {
  const wide = 9;
  const cell = (x: number, y: number): string => {
    const at = { x, y };
    const u = unitAt(s, at);
    const t = tileAt(s, at);
    const who = !u
      ? ''
      : u.kind === 'member'
        ? u.name.slice(0, 2).toUpperCase()
        : u.name.slice(0, 2).toLowerCase();
    const g = ground(t);
    const land = g ? `[${g}]` : '';
    const mark = `${land}${t.state ? `~${t.state.id.slice(0, 2)}` : ''}${t.piece ? '*' : ''}`;
    return (who + mark || '.').padEnd(wide);
  };
  const { width, height } = s;
  const rows = [
    `   ${Array.from({ length: width }, (_, x) => label({ x, y: 0 }).slice(0, 1).padEnd(wide)).join('')}`,
  ];
  for (let y = 0; y < height; y++)
    rows.push(
      `${label({ x: 0, y }).slice(1).padStart(2)} ${Array.from({ length: width }, (_, x) => cell(x, y)).join('')}`,
    );
  return rows.join('\n');
}

export function viewText(s: BattleState): string {
  const states = new Set<string>();
  for (const t of s.tiles)
    if (t.state) states.add(`~${t.state.id.slice(0, 2)} ${LAYER_NAME[t.state.id]}`);
  const out = [`Round ${s.round}`, boardText(s)];
  const notes: string[] = [];
  s.tiles.forEach((t, i) => {
    const at = { x: i % s.width, y: Math.floor(i / s.width) };
    if (t.piece || t.jar) notes.push(tileLine(t, at));
    const g = ground(t);
    if (g) states.add(`[${g}] ${GROUND[g.charAt(0)] ?? ''}`);
  });
  if (states.size) out.push(`Tiles: ${[...states].join(', ')}`);
  if (notes.length) out.push(...notes.map((n) => `  * ${n}`));
  out.push('Party:');
  for (const m of members(s)) {
    if (!isAlive(m)) {
      out.push(`  ${m.name}: down`);
      continue;
    }
    out.push(
      `  ${unitLine(s, m)} · at ${label(m.pos)}${m.moved ? ' · moved' : ''}${m.acted ? ' · acted' : ''}`,
    );
    for (const sp of m.spells) out.push(`    page: ${spellSummary(sp).line}`);
  }
  out.push('Foes (and what each will do on its turn):');
  for (const e of enemies(s)) if (isAlive(e)) out.push(`  ${unitLine(s, e)}`);
  const hit = threatenedMembers(s);
  out.push(
    hit.length ? `In danger right now: ${hit.join(', ')}` : 'Nobody is in danger right now.',
  );
  return out.join('\n');
}

/** Everything a member can do from where they stand, with the game's own preview. */
export function optionsText(s: BattleState): string {
  const out: string[] = [];
  let n = 0;
  for (const m of members(s)) {
    if (!isAlive(m)) continue;
    const to = m.moved ? [] : legalMoves(s, m.id).map(label);
    if (to.length) out.push(`${m.id} can move to: ${to.join(' ')}`);
    for (const a of acts(s, m.id as never)) {
      const events = applyAction(s, a).events;
      out.push(`  [${n++}] ${m.id}: ${previewSummary(s, a, events)}`);
    }
  }
  return out.join('\n') || 'Everyone has acted.';
}
export const numbered = (s: BattleState): Action[] =>
  members(s).flatMap((m) => (isAlive(m) ? acts(s, m.id as never) : []));

function eventText(e: GameEvent): string | null {
  switch (e.type) {
    case 'damage':
      return `${e.target.name} loses ${e.amount} HP`;
    case 'died':
      return `${e.unit.name} is down`;
    case 'push':
      return `${e.unit.name} is pushed ${e.dir}`;
    case 'mixed':
      return 'the tiles mix';
    case 'burst':
      return 'a burst goes off';
    case 'named':
      return `named: ${e.id}`;
    default:
      return null;
  }
}

/** Runs one typed command. */
export function command(
  s: BattleState,
  text: string | Action,
): { state: BattleState; said: string; action?: Action } {
  let action: Action;
  const [verb = '', a = '', b = ''] = typeof text === 'string' ? text.trim().split(/\s+/) : [];
  if (typeof text !== 'string') action = text;
  else if (verb === 'end') action = { type: 'endTurn' };
  else if (verb === 'move') action = { type: 'move', unit: a as never, to: parseLabel(b) };
  else if (verb === 'do') {
    const picked = numbered(s)[Number(a)];
    if (!picked) return { state: s, said: `No option ${a}` };
    action = picked;
  } else
    return { state: s, said: `Unknown command "${text}". Use: move <who> <tile>, do <n>, end` };
  try {
    const r = applyAction(s, action);
    const said = r.events.map(eventText).filter((x): x is string => x !== null);
    const head = action.type === 'endTurn' ? 'The foes act' : actionLabel(s, action);
    return {
      state: r.state,
      action,
      said: `${head}: ${said.join('; ') || 'nothing else happens'}`,
    };
  } catch (e) {
    return { state: s, said: `Not allowed: ${e instanceof Error ? e.message : e}` };
  }
}
