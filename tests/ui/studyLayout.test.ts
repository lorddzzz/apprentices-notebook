import { describe, expect, test } from 'vitest';
import { framePage, worldToScreen } from '../../src/app/latticeViewport';
import { chainHidden } from '../../src/ui/components/lattice/chainScroll';
import {
  OPEN_FIT_MIN_PITCH,
  openingView,
  sameView,
} from '../../src/ui/components/lattice/openingView';
import { FRAMED_EDGES, LEAF_EDGES, pageBalance } from '../../src/ui/components/lattice/pageBalance';
import { trayTiles } from '../../src/ui/components/lattice/trayTiles';
import { snapWindow } from '../../src/ui/components/lattice/viewportSnap';

/** The surface's centre in page coordinates, given the borders and the balancing padding. */
function surfaceCentre(width: number, edges: { left: number; right: number }): number {
  const pad = pageBalance(edges);
  const left = edges.left + pad.left;
  const right = width - edges.right - pad.right;
  return (left + right) / 2;
}

describe('DR2-E3 the grid centres on the page, not on the paper between its borders', () => {
  test('the thicker binding edge is balanced by padding on the right', () => {
    expect(pageBalance(FRAMED_EDGES)).toEqual({ left: 0, right: 6 });
    expect(pageBalance(LEAF_EDGES)).toEqual({ left: 0, right: 8 });
    expect(pageBalance({ left: 4, right: 10 })).toEqual({ left: 6, right: 0 });
    expect(pageBalance({ left: 5, right: 5 })).toEqual({ left: 0, right: 0 });
  });

  test.each([
    ['framed', FRAMED_EDGES],
    ['leaf', LEAF_EDGES],
  ])('the %s page puts the surface centre at the page centre', (_name, edges) => {
    expect(surfaceCentre(367, edges)).toBe(367 / 2);
  });

  test('the whole-cell window has equal gutters on both sides of the page at 375 wide', () => {
    const pad = pageBalance(FRAMED_EDGES);
    const surface = {
      width: 367 - FRAMED_EDGES.left - FRAMED_EDGES.right - pad.right,
      height: 262,
    };
    const view = {
      anchor: { x: 0, y: 0 },
      offset: { x: 0, y: 0 },
      pitch: 60,
      mode: 'edit' as const,
    };
    const w = snapWindow(view, surface);
    expect(w).not.toBeNull();
    if (!w) return;
    const leftGutter = FRAMED_EDGES.left + w.left;
    const rightGutter = FRAMED_EDGES.right + pad.right + w.right;
    expect(leftGutter).toBe(rightGutter);
  });
});

describe('DR2-E4 the spell strip fades only while steps remain', () => {
  test('a chain that fits has nothing hidden', () => {
    expect(chainHidden(0, 240, 240)).toBe(false);
    expect(chainHidden(0, 240, 240.5)).toBe(false);
  });

  test('a long chain hides steps until it is scrolled to the end', () => {
    expect(chainHidden(0, 240, 400)).toBe(true);
    expect(chainHidden(100, 240, 400)).toBe(true);
    expect(chainHidden(160, 240, 400)).toBe(false);
  });
});

describe('DR2-E3 a chain opens on its chain, not on its first rune', () => {
  const phone = { width: 337, height: 262 };
  const row = (n: number) => Array.from({ length: n }, (_, x) => ({ x, y: 1 }));

  test('a small page keeps the usual frame', () => {
    const cells = row(3);
    expect(openingView(cells, phone)).toEqual(framePage(cells, phone));
  });

  test('five runes in a row centre as a block in the five-cell window', () => {
    const cells = row(5);
    const view = openingView(cells, phone);
    expect(view.mode).toBe('edit');
    // the chain's middle cell (x = 2) is at the surface centre
    const mid = worldToScreen(view, { x: 2, y: 1 });
    expect(mid.x + view.pitch / 2).toBe(phone.width / 2);
    // and the old framing would have put the first rune there
    const old = framePage(cells, phone);
    expect(worldToScreen(old, { x: 0, y: 1 }).x + old.pitch / 2).toBe(phone.width / 2);
  });

  test('a longer chain opens at Fit while the names stay readable', () => {
    const view = openingView(row(6), phone);
    expect(view.mode).toBe('fit');
    expect(view.pitch).toBeGreaterThanOrEqual(OPEN_FIT_MIN_PITCH);
  });

  test('a very long chain starts at its first rune at the window left', () => {
    const view = openingView(row(12), phone);
    expect(view.mode).toBe('edit');
    const first = worldToScreen(view, { x: 0, y: 1 });
    const w = snapWindow(view, phone);
    expect(w).not.toBeNull();
    expect(first.x).toBeCloseTo(w?.left ?? -1, 5);
  });

  test('sameView compares every field', () => {
    const a = framePage(row(3), phone);
    expect(sameView(a, { ...a })).toBe(true);
    expect(sameView(a, { ...a, pitch: a.pitch + 1 })).toBe(false);
  });
});

describe('DR2-E6 the resting rune tray shows whole tiles', () => {
  test('a whole number of tiles and their gaps exactly fill the tray', () => {
    for (const avail of [270, 300, 347, 360, 412]) {
      const { count, width } = trayTiles(avail, 4, 52);
      expect(count).toBeGreaterThanOrEqual(1);
      expect(width).toBeGreaterThanOrEqual(52);
      expect(count * width + (count - 1) * 4).toBeCloseTo(avail, 6);
    }
  });

  test('at 375 wide the tray holds six tiles', () => {
    expect(trayTiles(347, 4, 52).count).toBe(6);
  });

  test('wide cards (Fair copies) fill the tray the same way', () => {
    const { count, width } = trayTiles(347, 4, 150);
    expect(count).toBe(2);
    expect(width).toBeCloseTo(171.5, 6);
  });

  test('no measurement yet falls back to one minimum tile', () => {
    expect(trayTiles(0, 4, 52)).toEqual({ count: 1, width: 52 });
  });
});
