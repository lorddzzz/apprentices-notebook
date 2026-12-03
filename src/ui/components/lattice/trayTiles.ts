export interface TrayTiles {
  /** Whole tiles in view at rest. */
  count: number;
  /** Each tile's width in pixels: `count` of them and their gaps exactly fill the tray. */
  width: number;
}

/**
 * The resting tray scrolls sideways. A fixed tile width ends on a half tile at the right edge (the
 * last tile cut, DR2-E6); choosing the width so a whole number of tiles fills the tray makes every
 * scroll stop (with snapping) land on a tile edge. `min` is the narrowest a tile may be.
 */
export function trayTiles(available: number, gap: number, min: number): TrayTiles {
  if (!(available > 0) || min <= 0) return { count: 1, width: Math.max(min, 0) };
  const count = Math.max(1, Math.floor((available + gap) / (min + gap)));
  return { count, width: (available - gap * (count - 1)) / count };
}
