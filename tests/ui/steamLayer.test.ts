import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import type { BoardView, TileView } from '../../src/app/view';
import SteamLayer from '../../src/ui/components/board/SteamLayer.svelte';
import { cloudCells } from '../../src/ui/components/board/steamEdges';

/** A board of rows: `~` is a cloud cell, anything else is bare ground. */
function viewOf(rows: string[]): BoardView {
  const tiles = rows.flatMap((r) =>
    r
      .split(' ')
      .map((c) => ({ state: c === '~' ? 'cloud' : null, rounds: 0 }) as unknown as TileView),
  );
  return {
    width: (rows[0] ?? '').split(' ').length,
    height: rows.length,
    tiles,
    units: [],
    round: 1,
    phase: 'player',
  } as unknown as BoardView;
}

const scallops = (body: string, edge?: string): number =>
  (body.match(edge ? new RegExp(`data-edge="${edge}"`, 'g') : /data-edge=/g) ?? []).length;

describe('cloud outline follows joins', () => {
  test('a 1-cell cloud has scallops on all four edges', () => {
    const v = viewOf(['. . .', '. ~ .', '. . .']);
    expect(cloudCells(v.tiles, v.width)[0]?.open).toEqual({ n: true, e: true, s: true, w: true });
    expect(scallops(render(SteamLayer, { props: { view: v } }).body)).toBe(4);
  });

  test('two joined cells draw no scallops between them', () => {
    const v = viewOf(['. . . .', '. ~ ~ .']);
    const [a, b] = cloudCells(v.tiles, v.width);
    expect(a?.open.e).toBe(false);
    expect(b?.open.w).toBe(false);
    const body = render(SteamLayer, { props: { view: v } }).body;
    expect(scallops(body, 'e')).toBe(1);
    expect(scallops(body, 'w')).toBe(1);
    expect(scallops(body)).toBe(6);
  });

  test('a 3-cell L-shaped cloud has outline only on outer edges', () => {
    const v = viewOf(['~ ~ .', '~ . .']);
    const cells = cloudCells(v.tiles, v.width);
    expect(cells.length).toBe(3);
    // 3 cells x 4 sides = 12, minus 2 per join (2 joins) = 8 outer edges
    expect(scallops(render(SteamLayer, { props: { view: v } }).body)).toBe(8);
  });
});
