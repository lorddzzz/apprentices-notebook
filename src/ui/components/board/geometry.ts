import type { Coord, Dir } from '$engine';

/** Board drawing space: 100 units per cell, plus a label gutter on the left and top. */
export const CELL = 100;
export const GUTTER = 24;

export function cellOrigin(c: Coord): Coord {
  return { x: c.x * CELL, y: c.y * CELL };
}

export function cellCenter(c: Coord): Coord {
  return { x: c.x * CELL + CELL / 2, y: c.y * CELL + CELL / 2 };
}

/**
 * `headroom` adds drawing units above the label gutter, for a large figure in the top row (FT-22):
 * the board is then a little smaller, but a 2-cell-tall boss is never clipped.
 */
export function boardViewBox(width: number, height: number, headroom = 0): string {
  return `${-GUTTER} ${-GUTTER - headroom} ${width * CELL + GUTTER} ${height * CELL + GUTTER + headroom}`;
}

/** A standing figure rises a third of a cell into the row above (FT-D10). */
export const LAP = CELL / 3;

/** FT-D9's fight budget in CSS px: header, bottom stack, the gap between blocks, side padding. */
export const FIGHT_BUDGET = { header: 56, stack: 208, gap: 6, padX: 8 } as const;

export interface Size {
  w: number;
  h: number;
}

/** The rectangle left for the board (label gutter included) on a phone of `screen` px with safe insets. */
export function fightBoardRect(screen: Size, safe: { top: number; bottom: number }): Size {
  const { header, stack, gap, padX } = FIGHT_BUDGET;
  return {
    w: screen.w - 2 * padX,
    h: screen.h - safe.top - safe.bottom - header - stack - 2 * gap,
  };
}

export interface BoardLayout {
  /** Px per drawing unit; the board is exactly as large as the rectangle allows, never larger. */
  scale: number;
  /** One cell's side in px: the visual size and the hit target. */
  cell: number;
  /** The board with its label gutter, in px. */
  width: number;
  height: number;
  /** The label gutter on the left and top, in px. */
  gutter: number;
  /** How far a standing figure rises into the row above, in px (a third of a cell). */
  lap: number;
  /** Px from the top of the rectangle to the top of row 1: the gutter plus the slack a wide rectangle leaves. */
  headroom: number;
}

/**
 * Fits a `cols` x `rows` board with its label gutter into the available rectangle (FT-D9). Mirrors
 * the svg's `viewBox` + `meet` scaling: the rectangle includes the gutters, and the scale is never
 * clamped up, so a board can never overflow the rectangle it was given.
 */
export function boardLayout(
  cols: number,
  rows: number,
  availW: number,
  availH: number,
  extraTop = 0,
): BoardLayout {
  const unitsW = cols * CELL + GUTTER;
  const unitsH = rows * CELL + GUTTER + extraTop;
  const scale = Math.max(0, Math.min(availW / unitsW, availH / unitsH));
  const height = unitsH * scale;
  const cell = CELL * scale;
  return {
    scale,
    cell,
    width: unitsW * scale,
    height,
    gutter: GUTTER * scale,
    lap: LAP * scale,
    headroom: (GUTTER + extraTop) * scale + (Math.max(availH, 0) - height) / 2,
  };
}

/** The caption / playback readout strip above the board (DR2-G21), in CSS px. */
export const STRIP_H = 24;
/** The strip under the board that holds the gauges and the Next round toggle (44 px button + 2 px), in CSS px. */
export const REACH_H = 46;

export interface FightStack {
  /** The board's fit: the same cell as `boardLayout` gives for the rectangle left after the strips. */
  layout: BoardLayout;
  /** The caption strip plus the board: the block that sits against the party strip. */
  stageH: number;
  /** The gauges / toggle strip under the board (0 when a room with no gauges is height-bound). */
  reach: number;
  /** Height left over, all of it above the stage (header side). */
  spare: number;
}

/**
 * DR2-16: the Fight board is anchored to the party strip. The wrap is `w` x `h` px; its bottom is the
 * party strip's top. From the bottom up: the gauges strip, the board, the caption strip, then the
 * spare height. The cell is the one `boardLayout` gives for the rectangle left after the strips; it
 * never scales to fill the spare. The gauges strip is kept whenever it costs no cell (so the board's
 * bottom edge is the same in every room that has height to spare), and otherwise only when the room
 * needs it (`needsReach`: it has gauges or a Next round toggle).
 */
export function fightStack(
  w: number,
  h: number,
  cols: number,
  rows: number,
  headroom: number,
  needsReach: boolean,
): FightStack {
  const fit = (reach: number): BoardLayout =>
    boardLayout(cols, rows, w, h - STRIP_H - reach, headroom);
  const bare = fit(0);
  const free = h - STRIP_H - bare.height >= REACH_H;
  const reach = needsReach || free ? REACH_H : 0;
  const layout = reach === 0 ? bare : fit(reach);
  const stageH = STRIP_H + layout.height;
  return { layout, stageH, reach, spare: Math.max(0, h - stageH - reach) };
}

export function pointsAttr(points: readonly Coord[]): string {
  return points.map((p) => `${round(p.x)},${round(p.y)}`).join(' ');
}

const round = (n: number): number => Math.round(n * 10) / 10;

const UNIT_VECTORS: Record<Dir, Coord> = {
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

export const dirVector = (d: Dir): Coord => UNIT_VECTORS[d];

const along = (p: Coord, d: Dir, by: number): Coord => ({
  x: p.x + UNIT_VECTORS[d].x * by,
  y: p.y + UNIT_VECTORS[d].y * by,
});

/** Perpendicular offset (left of travel) used to flare an arrowhead. */
const sideways = (d: Dir): Coord => ({ x: -UNIT_VECTORS[d].y, y: UNIT_VECTORS[d].x });

export interface IntentArrow {
  tail: Coord;
  tip: Coord;
  /** Arrowhead triangle: tip + two back corners. */
  head: [Coord, Coord, Coord];
}

/**
 * The danger arrow of an intent: leaves the edge of the enemy's token and ends with its tip inside
 * the hit tile. `hit` is the tile the arrow points at (the adjacent tile for a bite).
 */
export function intentArrow(from: Coord, hit: Coord, dir: Dir): IntentArrow {
  const tail = along(cellCenter(from), dir, 34);
  const tip = along(cellCenter(hit), dir, 8);
  const base = along(tip, dir, -26);
  const s = sideways(dir);
  const flare = 15;
  return {
    tail,
    tip,
    head: [
      tip,
      { x: base.x + s.x * flare, y: base.y + s.y * flare },
      { x: base.x - s.x * flare, y: base.y - s.y * flare },
    ],
  };
}

/** A small ">" chevron beside a unit pointing along `dir` (playback-time intent marker). */
export function chevron(at: Coord, dir: Dir, size = 1): Coord[] {
  const tipPos = along(cellCenter(at), dir, 44);
  const back = along(tipPos, dir, -14 * size);
  const s = sideways(dir);
  const half = 11 * size;
  return [
    { x: back.x + s.x * half, y: back.y + s.y * half },
    tipPos,
    { x: back.x - s.x * half, y: back.y - s.y * half },
  ];
}

/** A jagged line from a to b (cell centres), `teeth` alternating offsets of `amp` units. */
export function zigzag(a: Coord, b: Coord, teeth = 5, amp = 9): Coord[] {
  const pa = cellCenter(a);
  const pb = cellCenter(b);
  const dx = pb.x - pa.x;
  const dy = pb.y - pa.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) return [pa];
  const nx = -dy / len;
  const ny = dx / len;
  const pts: Coord[] = [pa];
  for (let i = 1; i < teeth; i++) {
    const t = i / teeth;
    const sign = i % 2 === 0 ? 1 : -1;
    pts.push({ x: pa.x + dx * t + nx * amp * sign, y: pa.y + dy * t + ny * amp * sign });
  }
  pts.push(pb);
  return pts;
}
