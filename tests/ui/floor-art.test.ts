import { describe, expect, it } from 'vitest';
import { setZeroArt } from '$ui/art/registry';
import { floorArtAt } from '$ui/components/board/floorArt';

const board = { width: 7, height: 9 };

describe('battle floor art', () => {
  it.each(['bathhouses', 'inkedPage', 'seam', 'canals'] as const)(
    'mixes floor variants a–d by cell in %s with stable results',
    (district) => {
      const cells = Array.from({ length: 35 }, (_, i) => ({
        x: 1 + (i % 5),
        y: 1 + Math.floor(i / 5),
      }));
      const choose = (at: (typeof cells)[number]) => floorArtAt(district, at, board);
      const forward = cells.map(choose);
      expect([...new Set(forward.map((art) => art?.id))].sort()).toEqual(
        ['a', 'b', 'c', 'd'].map((variant) => `tiles/${district}/floor-${variant}`),
      );
      expect([...cells].reverse().map(choose).reverse()).toEqual(forward);
      expect(forward.every((art) => art?.rotation === 0)).toBe(true);
    },
  );

  it.each([
    [{ x: 3, y: 0 }, 0],
    [{ x: 6, y: 4 }, 90],
    [{ x: 3, y: 8 }, 180],
    [{ x: 0, y: 4 }, 270],
    [{ x: 0, y: 0 }, 0],
    [{ x: 6, y: 8 }, 180],
  ] as const)('faces the Thermae kerb outward at %j', (at, rotation) => {
    expect(floorArtAt('bathhouses', at, board)).toMatchObject({
      id: 'tiles/bathhouses/border',
      rotation,
    });
  });

  it.each(['cartographers', 'lowerSeam'] as const)(
    'accounts for %s right-facing source art',
    (district) => {
      expect(floorArtAt(district, { x: 3, y: 0 }, board)).toMatchObject({
        id: `tiles/${district}/border`,
        rotation: 270,
      });
      expect(floorArtAt(district, { x: 6, y: 4 }, board)?.rotation).toBe(0);
    },
  );

  it('uses regular floor art on the perimeter when a district has no border tile', () => {
    expect(floorArtAt('canals', { x: 6, y: 4 }, board)?.id).toMatch(/^tiles\/canals\/floor-[a-d]$/);
  });

  it('keeps the vector fallback for unthemed and zero-art boards', () => {
    const at = { x: 3, y: 0 };
    expect(floorArtAt(undefined, at, board)).toBeNull();
    setZeroArt(true);
    try {
      expect(floorArtAt('bathhouses', at, board)).toBeNull();
      expect(floorArtAt('bathhouses', { x: 3, y: 4 }, board)).toBeNull();
    } finally {
      setZeroArt(false);
    }
  });
});
