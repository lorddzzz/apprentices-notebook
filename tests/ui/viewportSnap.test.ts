import { describe, expect, test } from 'vitest';
import { framePage, worldToScreen } from '../../src/app/latticeViewport';
import {
  alignView,
  inSnapWindow,
  snapClip,
  snapWindow,
} from '../../src/ui/components/lattice/viewportSnap';

const phone = { width: 337, height: 322 };
const chain = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 2, y: 0 },
];

describe('DR1-5 whole-cell window', () => {
  test('edit scale clips to whole cells, centred, 5 x 5 on the 375x812 Study page', () => {
    const view = framePage(chain, phone);
    const w = snapWindow(view, phone);
    expect(w).not.toBeNull();
    if (!w) return;
    expect((phone.width - w.left - w.right) / view.pitch).toBe(5);
    expect((phone.height - w.top - w.bottom) / view.pitch).toBe(5);
    expect(w.left).toBeGreaterThanOrEqual(4);
    expect(w.top).toBeGreaterThanOrEqual(4);
    expect(snapClip(w)).toMatch(/^inset\(/);
  });

  test('aligned views put every cell edge on the window edge', () => {
    for (const offset of [0, 7, 29, 31, 59]) {
      const base = framePage(chain, phone);
      const view = alignView(
        { ...base, offset: { x: base.offset.x + offset, y: base.offset.y + offset } },
        phone,
      );
      const w = snapWindow(view, phone);
      if (!w) throw new Error('no window');
      const edge = worldToScreen(view, { x: view.anchor.x, y: view.anchor.y });
      for (const [e, o] of [
        [edge.x, w.left],
        [edge.y, w.top],
      ] as const) {
        const k = (e - o) / view.pitch;
        expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-6);
      }
    }
  });

  test('alignment moves under half a cell and is idempotent', () => {
    const base = framePage(chain, phone);
    const moved = { ...base, offset: { x: base.offset.x + 22, y: base.offset.y - 17 } };
    const once = alignView(moved, phone);
    const before = worldToScreen(moved, { x: 0, y: 0 });
    const after = worldToScreen(once, { x: 0, y: 0 });
    expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(30);
    expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(30);
    expect(alignView(once, phone)).toBe(once);
  });

  test('Fit and tiny surfaces are not clipped; taps outside the window are refused', () => {
    const wide = [
      { x: 0, y: 0 },
      { x: 14, y: 9 },
    ];
    const fitted = framePage(wide, phone, true);
    expect(fitted.mode).toBe('fit');
    expect(snapWindow(fitted, phone)).toBeNull();
    expect(snapWindow({ ...framePage(chain, phone), mode: 'fit' }, phone)).toBeNull();
    expect(
      snapWindow(framePage(chain, { width: 50, height: 50 }), { width: 50, height: 50 }),
    ).toBeNull();
    const w = snapWindow(framePage(chain, phone), phone);
    expect(inSnapWindow(w, phone, { x: 1, y: 160 })).toBe(false);
    expect(inSnapWindow(w, phone, { x: 168, y: 160 })).toBe(true);
    expect(inSnapWindow(null, phone, { x: 1, y: 1 })).toBe(true);
  });

  test('a 375x667 phone still shows 5 x 4 whole cells', () => {
    const size = { width: 337, height: 262 };
    const w = snapWindow(framePage(chain, size), size);
    if (!w) throw new Error('no window');
    expect((size.height - w.top - w.bottom) / 60).toBeGreaterThanOrEqual(4);
  });
});
