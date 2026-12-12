import { describe, expect, test } from 'vitest';
import { compileLattice, parseLattice, type Spell } from '$engine';
import {
  FLOW_COL_WIDTH,
  flowLayout,
  flowScrollTarget,
  hiddenEdges,
  selectedFlowNodes,
} from '../../src/ui/components/lattice/flowStrip';

const spellOf = (ascii: string): Spell => {
  const [spell, ...more] = compileLattice(parseLattice(ascii)).spells;
  if (!spell || more.length > 0) throw new Error('expected exactly one spell');
  return spell;
};

const FORKED = `
  .     .    Strike
  .     .    Ink
  Bolt> Ink  Fork
  .     .    Spark
`;

describe('T7 flow strip layout', () => {
  test('a straight chain is one row, numbered in order, each step pointing at the next', () => {
    const layout = flowLayout(spellOf('Bolt> Ink Strike'));
    expect(layout.nodes.map((n) => [n.order, n.rune, n.col, n.row])).toEqual([
      [1, 'bolt', 0, 0],
      [2, 'ink', 1, 0],
      [3, 'strike', 2, 0],
    ]);
    expect(layout.nodes.map((n) => n.arrowNext)).toEqual([true, true, false]);
    expect(layout.nodes.every((n) => n.branchFrom === null)).toBe(true);
    expect(layout.cols).toBe(3);
    expect(layout.rows).toBe(1);
  });

  test('a lone Source is a single node with no arrow', () => {
    const layout = flowLayout(spellOf('Bolt>'));
    expect(layout.nodes.map((n) => [n.rune, n.arrowNext])).toEqual([['bolt', false]]);
  });

  test('a fork keeps the left branch in the row and drops the right branch under it', () => {
    const layout = flowLayout(spellOf('. Oil .\nBolt> Fork .\n. Spark .'));
    expect(layout.nodes.map((n) => [n.order, n.rune, n.col, n.row, n.arrowNext])).toEqual([
      [1, 'bolt', 0, 0, true],
      [2, 'fork', 1, 0, true],
      [3, 'oil', 2, 0, false],
      [4, 'spark', 2, 1, false],
    ]);
    const spark = layout.nodes[3];
    expect(spark?.branchFrom).toBe(1);
    expect(layout.rows).toBe(2);
    expect(layout.cols).toBe(3);
  });

  test('orders walk the whole left branch before the right one', () => {
    const layout = flowLayout(spellOf(FORKED));
    expect(layout.nodes.map((n) => [n.order, n.rune, n.col, n.row])).toEqual([
      [1, 'bolt', 0, 0],
      [2, 'ink', 1, 0],
      [3, 'fork', 2, 0],
      [4, 'ink', 3, 0],
      [5, 'strike', 4, 0],
      [6, 'spark', 3, 1],
    ]);
    expect(layout.nodes[5]?.branchFrom).toBe(2);
    expect(layout.nodes[4]?.arrowNext).toBe(false);
    expect(layout.cols).toBe(5);
  });

  test('a fork whose branch is empty draws only the branch that exists', () => {
    const layout = flowLayout(spellOf('Boltv .\nFork Ink'));
    expect(layout.nodes.map((n) => n.rune)).toEqual(['bolt', 'fork', 'ink']);
    expect(layout.rows).toBe(1);
  });
});

describe('T7 flow strip selection follows the board', () => {
  const layout = flowLayout(spellOf('Bolt> Ink Strike'));

  test('the node on the tapped socket is selected', () => {
    expect(selectedFlowNodes(layout, { x: 1, y: 0 })).toEqual([1]);
    expect(selectedFlowNodes(layout, { x: 0, y: 0 })).toEqual([0]);
  });

  test('nothing is selected for no tap or a socket outside this spell', () => {
    expect(selectedFlowNodes(layout, null)).toEqual([]);
    expect(selectedFlowNodes(layout, { x: 9, y: 9 })).toEqual([]);
  });

  test('a branch rune is found on its own socket', () => {
    const forked = flowLayout(spellOf(FORKED));
    expect(selectedFlowNodes(forked, { x: 2, y: 3 })).toEqual([5]);
  });
});

describe('T7 flow strip scroll target', () => {
  const view = { scrollLeft: 100, width: 200, scrollWidth: 600 };
  const at = (left: number) => ({ left, width: FLOW_COL_WIDTH });

  test('a node already inside the view needs no scrolling', () => {
    expect(flowScrollTarget(at(150), view)).toBeNull();
  });

  test('a node past the right edge scrolls it just inside, with room for its exit', () => {
    const target = flowScrollTarget(at(400), view);
    expect(target).not.toBeNull();
    // the node's right edge plus the exit margin ends at the view's right edge
    expect((target ?? 0) + view.width).toBeGreaterThanOrEqual(400 + FLOW_COL_WIDTH);
    expect(target).toBeGreaterThan(view.scrollLeft);
  });

  test('a node left of the view scrolls back to it', () => {
    const target = flowScrollTarget(at(20), view);
    expect(target).toBeLessThan(view.scrollLeft);
    expect(target).toBeLessThanOrEqual(20);
  });

  test('the target never leaves the scrollable range', () => {
    expect(flowScrollTarget(at(0), view)).toBe(0);
    expect(flowScrollTarget(at(590), view)).toBe(400);
  });

  test('a strip that fits never scrolls', () => {
    expect(flowScrollTarget(at(150), { scrollLeft: 0, width: 300, scrollWidth: 300 })).toBeNull();
  });
});

describe('T7 flow strip hint that more is hidden', () => {
  test('nothing is hidden when the chain fits', () => {
    expect(hiddenEdges(0, 240, 240)).toEqual({ before: false, after: false });
  });

  test('unscrolled, only the right side hides steps', () => {
    expect(hiddenEdges(0, 240, 400)).toEqual({ before: false, after: true });
  });

  test('part way, both sides hide steps', () => {
    expect(hiddenEdges(80, 240, 400)).toEqual({ before: true, after: true });
  });

  test('at the end, only the left side hides steps', () => {
    expect(hiddenEdges(160, 240, 400)).toEqual({ before: true, after: false });
  });
});
