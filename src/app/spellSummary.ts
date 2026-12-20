import {
  ACTIONS,
  BURSTS,
  type CompoundId,
  type InventionId,
  isInvention,
  MIXES,
  type RuneId,
  type RuneRef,
  type StateId,
  TUNING,
} from '$data';
import type { Dir, InventionLibrary, Spell, Step } from '$engine';

/**
 * UF-6a: what a spell does, read from the compiled spell and the rune data, with no simulation and
 * no board (plan P-a, P-b). A step that depends on the board ("if it hits oil") shows its base
 * effect. Totals are summed over every branch.
 */

export interface EffectPip {
  kind: 'damage' | 'push' | 'pull' | 'state' | 'shield' | 'heal' | 'other';
  n?: number;
}
export interface SpellSummary {
  source: RuneId;
  dir: Dir | null;
  /** At most three, in line order. */
  pips: EffectPip[];
  line: string;
}

/** One counted effect before totals and ordering. `label` names a state or an "other". */
interface Effect {
  kind: EffectPip['kind'];
  n?: number;
  label?: string;
}

const MAX_PIPS = 3;
const ORDER: readonly EffectPip['kind'][] = [
  'damage',
  'push',
  'pull',
  'state',
  'shield',
  'heal',
  'other',
];
export const DIR_ARROW: Readonly<Record<Dir, string>> = {
  up: '↑',
  right: '→',
  down: '↓',
  left: '←',
};

const PLAIN: Readonly<Record<string, StateId>> = {
  ink: 'blot',
  oil: 'slick',
  steam: 'cloud',
  brass: 'plate',
};

/** "brandCloud" → "brand cloud". */
const words = (id: string): string => id.replace(/([A-Z])/g, ' $1').toLowerCase();

/** The layer a path has laid on its target tile so far, for the static mix (no unit layer). */
type Layer = StateId | CompoundId | null;

/** What one action rune does at its base. A rune with no number on the board gets none here. */
function actionEffects(rune: RuneId): Effect[] {
  switch (rune) {
    case 'strike':
      return [{ kind: 'damage', n: TUNING.strikeDamage }];
    case 'shove':
      return [{ kind: 'push', n: TUNING.shoveTiles }];
    case 'sentence':
      return [{ kind: 'push', n: ACTIONS.sentenceTiles }];
    case 'guard':
      return [{ kind: 'shield', n: TUNING.guardShield }];
    case 'levy':
      return [{ kind: 'shield' }];
    default:
      return [{ kind: 'other', label: rune }];
  }
}

/** A method's reading of its part's effects: Repeat acts twice, the rest read as the part. */
function inventionEffects(id: InventionId, lib: InventionLibrary, layer: Layer): Effect[] {
  const def = lib[id];
  if (!def) return [{ kind: 'other', label: id.slice(4) }];
  const part = def.parts[0];
  switch (def.method) {
    case 'conduct':
      return part ? walkRef(part, lib, layer) : [];
    case 'repeat':
      return part
        ? walkRef(part, lib, layer).map((e) => (e.n === undefined ? e : { ...e, n: e.n * 2 }))
        : [];
    case 'bind':
      return [{ kind: 'state', label: 'bind' }];
    case 'lift':
      return [{ kind: 'other', label: 'lift' }];
    case 'margin':
      return [];
  }
}

/** Effects of one non-kind rune reference. */
function walkRef(ref: RuneRef, lib: InventionLibrary, layer: Layer): Effect[] {
  return isInvention(ref) ? inventionEffects(ref, lib, layer) : actionEffects(ref);
}

/**
 * Walks the step tree. `layer` is the state the path has built on the target tile: consecutive
 * Kinds fold through the mix table (Ink then Oil is a Stain), and a Spark reads the burst row for
 * the layer it meets. A Fork or Split hands each branch its own copy of the layer.
 */
function walk(first: Step | null, lib: InventionLibrary, layer: Layer, out: Effect[]): void {
  let st = first;
  let at = layer;
  // The state effect the path wrote last, replaced when the next Kind mixes into it.
  let written: Effect | null = null;
  while (st) {
    switch (st.role) {
      case 'fork':
        walk(st.left, lib, at, out);
        walk(st.right, lib, at, out);
        return;
      case 'split':
        for (const b of st.branches) walk(b, lib, at, out);
        return;
      case 'seal':
        st = st.rest;
        continue;
      case 'kind': {
        const kind = st.rune;
        if (isInvention(kind)) {
          out.push(...inventionEffects(kind, lib, at));
        } else if (kind === 'spark') {
          const row = BURSTS.find((b) => b.on === at);
          out.push({ kind: 'damage', n: row?.damage ?? TUNING.sparkDamage });
          // The burst burns the layer the path laid: it no longer stands as a state.
          if (row && written) out.splice(out.indexOf(written), 1);
          at = null;
          written = null;
        } else {
          const mix = at ? MIXES.find((m) => m.kind === kind && m.on === at) : undefined;
          at = mix ? mix.makes : (PLAIN[kind] ?? null);
          const label = mix ? words(mix.makes) : kind;
          if (written) written.label = label;
          else {
            written = { kind: 'state', label };
            out.push(written);
          }
        }
        break;
      }
      case 'action':
        out.push(...walkRef(st.rune, lib, at));
        break;
      case 'trigger':
      case 'shape':
        break;
    }
    st = st.next;
  }
}

const same = (a: Effect, b: Effect): boolean => a.kind === b.kind && a.label === b.label;

/** Sums numbers of the same kind, merges equal labelled effects, orders by `ORDER`. */
function total(effects: readonly Effect[]): Effect[] {
  const sums: Effect[] = [];
  for (const e of effects) {
    const into = sums.find((s) => same(s, e));
    if (!into) sums.push({ ...e });
    else if (e.n !== undefined) into.n = (into.n ?? 0) + e.n;
  }
  return sums.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}

function textOf(e: Effect): string {
  switch (e.kind) {
    case 'damage':
      return `${e.n ?? 0} dmg`;
    case 'push':
    case 'pull':
    case 'shield':
    case 'heal': {
      const word = e.kind;
      return e.n === undefined ? word : `${word} ${e.n}`;
    }
    default:
      return e.label ?? e.kind;
  }
}

export function spellSummary(spell: Spell, inventions: InventionLibrary = {}): SpellSummary {
  const effects: Effect[] = [];
  walk(spell.first, inventions, null, effects);
  const all = total(effects);
  const shown = all.slice(0, MAX_PIPS);
  const parts = shown.map(textOf);
  if (all.length > MAX_PIPS) parts.push(`+${all.length - MAX_PIPS} more`);
  if (parts.length === 0) parts.push('no effect');
  const dir = spell.path[0]?.dir ?? null;
  const line = `${parts.join(' · ')}${dir ? ` ${DIR_ARROW[dir]}` : ''}`;
  return {
    source: spell.source,
    dir,
    pips: shown.map((e) => (e.n === undefined ? { kind: e.kind } : { kind: e.kind, n: e.n })),
    line,
  };
}
