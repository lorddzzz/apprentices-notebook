import type { RuneRef } from '$data';
import { type Coord, key, type Spell, type Step } from '$engine';

/** Width of one step column and height of one lane, in CSS px (B's tighter spacing). */
export const FLOW_COL_WIDTH = 68;
export const FLOW_ROW_HEIGHT = 56;
/** Clear space kept beside a node that is scrolled into view, so its arrow or branch exit shows. */
export const FLOW_EXIT_ROOM = FLOW_COL_WIDTH * 0.6;

export interface FlowNode {
  /** Position in walk order (0-based); also the 1-based `order` less one. */
  index: number;
  /** The numeral shown on the node: Source first, a fork's left branch before its right. */
  order: number;
  /** The lattice cell (a Glyph's socket), so a board tap finds its node. */
  at: Coord;
  rune: RuneRef;
  col: number;
  row: number;
  /** An arrow runs from this node to its right neighbour in the same row. */
  arrowNext: boolean;
  /** For the first node of a lower branch: the fork that it hangs from. */
  branchFrom: number | null;
}

export interface FlowLayout {
  nodes: FlowNode[];
  cols: number;
  rows: number;
}

/**
 * Lays a spell out as the strip draws it: the Source, then the chain left to right. A fork keeps
 * its left branch in the row and the right branch takes a new row beneath, starting one column on.
 * A Glyph's extra exit (`split`) hangs its branches from the step before it.
 */
export function flowLayout(spell: Spell): FlowLayout {
  const nodes: FlowNode[] = [];
  let rows = 1;

  const add = (at: Coord, rune: RuneRef, col: number, row: number, from: number | null): number => {
    nodes.push({
      index: nodes.length,
      order: nodes.length + 1,
      at,
      rune,
      col,
      row,
      arrowNext: false,
      branchFrom: from,
    });
    return nodes.length - 1;
  };

  // Walk `step` as a chain starting at (col,row). `prev` is the node it follows; `branch` marks
  // that the first node starts a lower row, so it hangs from `prev` instead of getting an arrow.
  const walk = (step: Step | null, prev: number, col: number, row: number, branch: boolean): void => {
    let at: Step | null = step;
    let from = prev;
    let c = col;
    let first = true;
    while (at) {
      if (at.role === 'split') {
        // Not a node of its own: its branches leave `from`.
        at.branches.forEach((b, i) => {
          if (i === 0) walk(b, from, c, row, false);
          else lower(b, from, c);
        });
        return;
      }
      const rune: RuneRef = at.role === 'fork' ? 'fork' : at.rune;
      const hang = first && branch;
      const me = add(at.at, rune, c, row, hang ? from : null);
      const parent = nodes[from];
      if (parent && !hang) parent.arrowNext = true;
      from = me;
      c += 1;
      first = false;
      if (at.role === 'fork') {
        walk(at.left, me, c, row, false);
        lower(at.right, me, c);
        return;
      }
      at = at.role === 'seal' ? at.rest : at.next;
    }
  };

  // A branch that has steps takes the next free row beneath the others.
  const lower = (step: Step | null, from: number, col: number): void => {
    if (!step) return;
    walk(step, from, col, rows++, true);
  };

  const source = add(spell.at, spell.source, 0, 0, null);
  walk(spell.first, source, 1, 0, false);
  const cols = nodes.reduce((m, n) => Math.max(m, n.col + 1), 1);
  return { nodes, cols, rows };
}

/** The nodes standing on a board socket: the selected rune (a Glyph's inner steps all share it). */
export function selectedFlowNodes(layout: FlowLayout, at: Coord | null): number[] {
  if (!at) return [];
  const k = key(at);
  return layout.nodes.filter((n) => key(n.at) === k).map((n) => n.index);
}

export interface FlowView {
  scrollLeft: number;
  /** Visible width of the scroller. */
  width: number;
  scrollWidth: number;
}

/**
 * Where to scroll so a node (its left offset and width inside the scrolled content) is fully
 * visible with room for its exit, or null if it already is. Clamped to the scrollable range.
 */
export function flowScrollTarget(
  node: { left: number; width: number },
  view: FlowView,
  room: number = FLOW_EXIT_ROOM,
): number | null {
  const max = Math.max(0, view.scrollWidth - view.width);
  if (max === 0) return null;
  const left = node.left - room;
  const right = node.left + node.width + room;
  let target = view.scrollLeft;
  if (left < view.scrollLeft) target = left;
  else if (right > view.scrollLeft + view.width) target = right - view.width;
  target = Math.min(max, Math.max(0, target));
  return Math.abs(target - view.scrollLeft) < 1 ? null : target;
}

/** Which sides of the strip still hide steps (for the edge fades and the "more" hint). */
export function hiddenEdges(
  scrollLeft: number,
  visible: number,
  total: number,
): { before: boolean; after: boolean } {
  return { before: scrollLeft > 1, after: total - (scrollLeft + visible) > 1 };
}
