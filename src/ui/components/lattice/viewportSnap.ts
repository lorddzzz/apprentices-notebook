import { panView, type ViewSize, type ViewTransform } from '../../../app/latticeViewport';

/** Pixels kept free between the whole-cell window and the page edge. */
export const SNAP_INSET = 4;

export interface SnapWindow {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function wholeCells(length: number, pitch: number, inset: number): number {
  return Math.floor((length - 2 * inset + 1e-6) / pitch);
}

/**
 * The edit-scale window: as many whole cells as fit the surface (less `inset`), centred. It
 * depends on the surface and the pitch only, so it stays put while the paper is panned under it.
 * Fit, and a surface smaller than one cell, are not clipped (null).
 */
export function snapWindow(
  view: ViewTransform,
  size: ViewSize,
  inset: number = SNAP_INSET,
): SnapWindow | null {
  if (view.mode !== 'edit' || view.pitch <= 0) return null;
  const cols = wholeCells(size.width, view.pitch, inset);
  const rows = wholeCells(size.height, view.pitch, inset);
  if (cols < 1 || rows < 1) return null;
  const x = (size.width - cols * view.pitch) / 2;
  const y = (size.height - rows * view.pitch) / 2;
  return { left: x, top: y, right: x, bottom: y };
}

/** CSS `clip-path` for a window, or undefined when the view is not clipped. */
export function snapClip(window: SnapWindow | null): string | undefined {
  return window
    ? `inset(${window.top}px ${window.right}px ${window.bottom}px ${window.left}px)`
    : undefined;
}

/** Whether a surface point is inside the window (always true when there is none). */
export function inSnapWindow(
  window: SnapWindow | null,
  size: ViewSize,
  p: { x: number; y: number },
): boolean {
  return (
    !window ||
    (p.x >= window.left &&
      p.x <= size.width - window.right &&
      p.y >= window.top &&
      p.y <= size.height - window.bottom)
  );
}

function shift(offset: number, pitch: number, edge: number): number {
  const d = (edge - offset) % pitch;
  return d > pitch / 2 ? d - pitch : d <= -pitch / 2 ? d + pitch : d;
}

/**
 * Moves an edit view the shortest way (under half a cell) so cell boundaries meet the window's
 * edges: no socket straddles the clip. Fit views are returned as they are.
 */
export function alignView(
  view: ViewTransform,
  size: ViewSize,
  inset: number = SNAP_INSET,
): ViewTransform {
  const w = snapWindow(view, size, inset);
  if (!w) return view;
  const dx = shift(view.offset.x, view.pitch, w.left);
  const dy = shift(view.offset.y, view.pitch, w.top);
  return Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6 ? view : panView(view, { x: dx, y: dy });
}

/** UF-2: the one fade band every lattice panel has, the same on all four edges (CSS px). */
export const EDGE_FADE = 12;

/**
 * The panel's edge mask: a linear gradient per axis (the two are intersected in CSS), each going
 * from clear to solid over `band` px at both ends. One number, so the four edges cannot differ.
 */
export function fadeMask(band: number = EDGE_FADE): string {
  const axis = (to: string): string =>
    `linear-gradient(to ${to}, transparent, #000 ${band}px, #000 calc(100% - ${band}px), transparent)`;
  return `${axis('right')}, ${axis('bottom')}`;
}
