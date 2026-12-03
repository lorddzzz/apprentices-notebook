import { PAPER } from '$data/tuning';
import type { Coord } from '$engine';
import { pageBounds } from '$engine/page';
import { framePage, type ViewSize, type ViewTransform } from '../../../app/latticeViewport';
import { SNAP_INSET } from './viewportSnap';

/** Fit is a fair first view down to this pitch (the rune names still fit under their sockets). */
export const OPEN_FIT_MIN_PITCH = 30;

function wholeCells(length: number): number {
  return Math.floor((length - 2 * SNAP_INSET + 1e-6) / PAPER.editPitch);
}

export function sameView(a: ViewTransform, b: ViewTransform): boolean {
  return (
    a.mode === b.mode &&
    a.pitch === b.pitch &&
    a.anchor.x === b.anchor.x &&
    a.anchor.y === b.anchor.y &&
    a.offset.x === b.offset.x &&
    a.offset.y === b.offset.y
  );
}

/**
 * The view a page with no remembered view opens at. `framePage` centres a long chain's first rune
 * in the window, which leaves the left half empty and runs the chain off the right edge. Here:
 * a chain that fits the window's whole cells is centred as a block; a longer one opens at Fit
 * while the names stay readable; a longer one still starts at its first rune at the window's left.
 */
export function openingView(cells: readonly Coord[], size: ViewSize): ViewTransform {
  const base = framePage(cells, size);
  if (cells.length === 0) return base;
  const margined = pageBounds(cells);
  const roomy =
    margined.width * PAPER.editPitch <= size.width &&
    margined.height * PAPER.editPitch <= size.height;
  const cols = wholeCells(size.width);
  const rows = wholeCells(size.height);
  if (roomy || cols < 1 || rows < 1) return base;

  const tight = pageBounds(cells, 0);
  if (tight.width <= cols && tight.height <= rows) {
    return {
      anchor: {
        x: tight.origin.x + Math.floor(tight.width / 2),
        y: tight.origin.y + Math.floor(tight.height / 2),
      },
      offset: {
        x: size.width / 2 - ((tight.width % 2) * PAPER.editPitch) / 2,
        y: size.height / 2 - ((tight.height % 2) * PAPER.editPitch) / 2,
      },
      pitch: PAPER.editPitch,
      mode: 'edit',
    };
  }

  const fit = framePage(cells, size, true);
  if (fit.mode === 'fit' && fit.pitch >= OPEN_FIT_MIN_PITCH) return fit;

  const first = cells.reduce((a, c) => (c.y < a.y || (c.y === a.y && c.x < a.x) ? c : a));
  return {
    anchor: first,
    offset: {
      x: (size.width - cols * PAPER.editPitch) / 2,
      y: (size.height - rows * PAPER.editPitch) / 2,
    },
    pitch: PAPER.editPitch,
    mode: 'edit',
  };
}
