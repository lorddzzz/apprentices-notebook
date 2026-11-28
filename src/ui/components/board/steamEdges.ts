import type { LayerId } from '../../../app/view';
import { CLOUD_LIKE } from './art';

/** Which sides of a cloud cell border a non-cloud cell (or the board's rim): only those get scallops. */
export interface CloudEdges {
  n: boolean;
  e: boolean;
  s: boolean;
  w: boolean;
}

export interface CloudCell {
  id: LayerId;
  at: { x: number; y: number };
  open: CloudEdges;
}

/** Every cloud cell with its open sides. Two adjacent cloud cells are joined: no edge between them. */
export function cloudCells(
  tiles: readonly { state: LayerId | null }[],
  width: number,
): CloudCell[] {
  const isCloud = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= width) return false;
    const t = tiles[y * width + x];
    return t !== undefined && t.state !== null && CLOUD_LIKE.has(t.state);
  };
  const out: CloudCell[] = [];
  tiles.forEach((t, i) => {
    if (t.state === null || !CLOUD_LIKE.has(t.state)) return;
    const x = i % width;
    const y = Math.floor(i / width);
    out.push({
      id: t.state,
      at: { x, y },
      open: {
        n: !isCloud(x, y - 1),
        e: !isCloud(x + 1, y),
        s: !isCloud(x, y + 1),
        w: !isCloud(x - 1, y),
      },
    });
  });
  return out;
}

const INSET = 13;

/**
 * One scalloped side of a cell, drawn for the top edge (rotate for the others): three bumps from the
 * corner to the corner, bulging out to the cell's rim from a body line `INSET` in. Filled it closes
 * with a chord; stroked it stays open, so a joined side never shows a line.
 */
export const SCALLOP_TOP = `M0 ${INSET} a16.67 ${INSET} 0 0 1 33.33 0 a16.67 ${INSET} 0 0 1 33.34 0 a16.67 ${INSET} 0 0 1 33.33 0`;

/** The side rotation about the cell centre for each edge (top drawn natively). */
export const SIDE_ROTATE: Record<keyof CloudEdges, number> = { n: 0, e: 90, s: 180, w: 270 };

/** The body rectangle: flush to the cell on joined sides, pulled in by INSET on open ones. */
export function bodyRect(open: CloudEdges): { x: number; y: number; w: number; h: number } {
  const x = open.w ? INSET : 0;
  const y = open.n ? INSET : 0;
  const r = open.e ? 100 - INSET : 100;
  const b = open.s ? 100 - INSET : 100;
  return { x, y, w: r - x, h: b - y };
}
