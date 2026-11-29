import type { DistrictId } from '$data/types';
import type { Coord, Dir } from '$engine';
import { deriveSeed } from '$engine/rng';
import type { BoardView } from '../../../app/view';
import { firstArt } from './art';
import { FIGHT_KITS, fightArtIds } from './fightArt';

const VARIANTS = ['a', 'b', 'c', 'd'] as const;
const ROTATION: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 };

function outerEdge(at: Coord, { width, height }: Pick<BoardView, 'width' | 'height'>): Dir | null {
  // Each corner has one tile. Keep the top and bottom kerbs continuous.
  if (at.y === 0) return 'up';
  if (at.y === height - 1) return 'down';
  if (at.x === 0) return 'left';
  if (at.x === width - 1) return 'right';
  return null;
}

export function floorArtAt(
  district: DistrictId | undefined,
  at: Coord,
  board: Pick<BoardView, 'width' | 'height'>,
) {
  if (district) {
    const edge = outerEdge(at, board);
    const border = edge && firstArt([`tiles/${district}/border`]);
    if (edge && border) {
      const source = FIGHT_KITS[district]?.borderEdge ?? 'up';
      return { ...border, rotation: (ROTATION[edge] - ROTATION[source] + 360) % 360 };
    }

    const variants = VARIANTS.map((variant) =>
      firstArt([`tiles/${district}/floor-${variant}`]),
    ).filter((art) => art !== null);
    if (variants.length > 0) {
      const floor = variants[deriveSeed(at.x, at.y) % variants.length];
      if (floor) return { ...floor, rotation: 0 };
    }
  }

  const floor = firstArt(fightArtIds(district, { kind: 'tile', material: 'floor' }));
  return floor && { ...floor, rotation: 0 };
}
