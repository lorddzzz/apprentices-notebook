import { describe, expect, test } from 'vitest';
import { framePage, worldToScreen } from '../../src/app/latticeViewport';
import { chainHidden } from '../../src/ui/components/lattice/chainScroll';
import {
  OPEN_FIT_MIN_PITCH,
  openingView,
  sameView,
} from '../../src/ui/components/lattice/openingView';
import { trayTiles } from '../../src/ui/components/lattice/trayTiles';
import { EDGE_FADE, fadeMask, snapWindow } from '../../src/ui/components/lattice/viewportSnap';

describe('UF-2 one fade band on all four edges, no padding strip beside the grid', () => {
  test('the mask is one band: the same px at both ends of both axes', () => {
    const mask = fadeMask();
    const bands = [...mask.matchAll(/#000 (\d+)px, #000 calc\(100% - (\d+)px\)/g)];
    expect(bands).toHaveLength(2);
    for (const [, start, end] of bands)
      expect([Number(start), Number(end)]).toEqual([EDGE_FADE, EDGE_FADE]);
    expect(mask).toContain('to right');
    expect(mask).toContain('to bottom');
  });

  test('the band is the size asked for, and minimal (under one socket gap)', () => {
    expect(fadeMask(9)).toContain('#000 9px, #000 calc(100% - 9px)');
    expect(EDGE_FADE).toBeLessThanOrEqual(16);
  });

  test('the whole-cell window has equal gutters on both sides of the surface', () => {
    const view = {
      anchor: { x: 0, y: 0 },
      offset: { x: 0, y: 0 },
      pitch: 60,
      mode: 'edit' as const,
    };
    const w = snapWindow(view, { width: 331, height: 262 });
    expect(w).not.toBeNull();
    if (!w) return;
    expect(w.left).toBe(w.right);
    expect(w.top).toBe(w.bottom);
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
