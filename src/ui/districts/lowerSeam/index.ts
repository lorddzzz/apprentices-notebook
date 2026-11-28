import type { DistrictUi } from '..';
import UnderjoinCrest from '../UnderjoinCrest.svelte';
import DoorLine from './DoorLine.svelte';
import StairSlot from './StairSlot.svelte';

/** The lower Seam's UI module: its stair under the Seam node (SM-11) and the sealed door's line on its bottom screen (SM-10). */
export const LOWER_SEAM_UI: DistrictUi = {
  // Floor and border tiles resolve by convention (`tiles/lowerSeam/*`); the vector floor is the shared one.
  fightTheme: { id: 'lowerSeam', scene: 'scenes/lowerSeam/fight', crest: UnderjoinCrest },
  showsBorrowed: true,
  crossroadsLine: DoorLine,
  underNode: StairSlot,
};

export { type DoorLine, doorLine, doorRow } from './door';
