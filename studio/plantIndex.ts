import { BLIND_CONTROLS, BLIND_PLANTS } from './blind';
import { HELD_CONTROLS, HELD_PLANTS } from './heldout';
import { type Plant, READING_PLANTS, TUNING_CONTROLS, TUNING_PLANTS } from './plants';

const NONE: Plant = { id: 'none', expect: 'none', size: 1, apply: () => () => {} };
const DEV_ROOMS = ['seam/1/1', 'seam/3/3', 'canals/1/1', 'foundry/2/1'];
export interface PlantSet {
  plants: readonly (Plant & { rooms?: string[] })[];
  /** Rooms for plants that do not name their own. */
  rooms: string[];
}
export const SETS: Record<string, PlantSet> = {
  tuning: { plants: [...TUNING_PLANTS, ...TUNING_CONTROLS], rooms: DEV_ROOMS },
  reading: { plants: READING_PLANTS, rooms: DEV_ROOMS },
  blind: { plants: [...BLIND_PLANTS, ...BLIND_CONTROLS], rooms: [] },
  held: { plants: [...HELD_PLANTS, ...HELD_CONTROLS], rooms: [] },
};
export const PLANTS_BY_ID: ReadonlyMap<string, Plant> = new Map(
  [NONE, ...Object.values(SETS).flatMap((s) => s.plants)].map((p) => [p.id, p]),
);
