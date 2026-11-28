import type { DistrictId } from '$data';
import type { FixtureId } from '../../app/dev/fixtures';

/**
 * UD-3 (Pack 0): the review recipe of every district, onto UF's staged `fight-<id>` sessions
 * (UF-15c/d: the district's first room at its real size, idle, the party to move). Nothing here
 * runs a fight: the Gallery adapter (`screens/galleryDistricts.ts`) turns a recipe into the fixture
 * link, and the district packs' evidence (`docs/plans/ux-districts-evidence/`) is taken from it at
 * 375×812 in colour, greyscale and 3 px blur, with zero art.
 */

/** The phone frame the readability gate uses (CSS px): the safe-area insets that eat the screen. */
export const SAFE_INSETS = { top: 44, bottom: 34 } as const;

export interface DistrictReviewRecipe {
  /** UF's staged fight session (canals → fight-lampwater, seam → fight-seam). */
  fixture: FixtureId;
  /** The board the fixture stages (first room), in cells. */
  size: { w: number; h: number };
  /** Every real board size of the district (plan §3), widest last: the gate checks the largest and one mid size. */
  sizes: readonly string[];
  /** Testids tapped in order after `end-turn` mounts, when the recipe needs a state beyond idle. */
  taps?: readonly string[];
  /** The frozen SHOWN ordinal of a replay (`&step=n`), when the recipe freezes one. */
  step?: number;
  /** Always reviewed with zero art (C2): the painted pass is the second, separate run. */
  zeroArt: true;
  safeInsets: typeof SAFE_INSETS;
  /** What the reviewer looks for on this board (decorative marks and the district's tactical signals). */
  expected: readonly string[];
}

const COMMON = [
  'HP, intents and the preview stay legible over every mark',
  'colour, greyscale and 3 px blur agree',
] as const;

const recipe = (
  fixture: FixtureId,
  w: number,
  h: number,
  sizes: readonly string[],
  expected: readonly string[],
): DistrictReviewRecipe => ({
  fixture,
  size: { w, h },
  sizes,
  zeroArt: true,
  safeInsets: SAFE_INSETS,
  expected: [...expected, ...COMMON],
});

/** One review recipe per district id (UD-3). */
export const DISTRICT_REVIEW_RECIPES: Readonly<Record<DistrictId, DistrictReviewRecipe>> = {
  seam: recipe(
    'fight-seam',
    6,
    6,
    ['5×6', '6×6', '6×7', '6×8', '7×8'],
    ['the Marginalia and the hands are shape-first stamps inside their own cell'],
  ),
  canals: recipe(
    'fight-lampwater',
    5,
    9,
    ['5×9', '6×9', '7×7', '7×8'],
    [
      'the current reads as directional ripples with a crisp flow indicator (tactical, overlay group)',
    ],
  ),
  inkQuarter: recipe(
    'fight-inkQuarter',
    6,
    8,
    ['6×8', '6×9', '7×9'],
    [
      'Return to Sender, Forwarding and Standing Order are three distinct stamps',
      'standing-order triggers sit in the overlay group (tactical)',
    ],
  ),
  bathhouses: recipe(
    'fight-bathhouses',
    6,
    8,
    ['6×8', '6×9', '7×8', '7×9'],
    [
      'cloud edges show exactly which cells join (tactical, shared steam layer); the pressure gauge has a readable threshold',
    ],
  ),
  bridges: recipe(
    'fight-bridges',
    7,
    9,
    ['5×7', '6×6', '6×7', '6×9', '7×9'],
    [
      'sound, chipped, cracked and collapsing stone differ by fracture shape and edge',
      'fracture perimeter, load path and carry arrow sit in the overlay group (tactical)',
    ],
  ),
  foundry: recipe(
    'fight-foundry',
    5,
    7,
    ['5×7', '5×9', '6×7', '6×8', '7×9'],
    [
      'bells match by pattern as well as hue; pulse rings and the brass path are tactical (overlay group)',
    ],
  ),
  cartographers: recipe(
    'fight-cartographers',
    6,
    8,
    ['6×8', '7×8', '7×9'],
    [
      'ghosted pencil, solid ink and erased space are three distinct reads; erased-space danger is tactical',
    ],
  ),
  lowerSeam: recipe(
    'fight-lowerSeam',
    7,
    8,
    ['6×8', '7×8'],
    [
      'the Seam scene tint stands in until Underjoin art lands; the crest is the Seam crest with a dashed line',
    ],
  ),
  inkedPage: recipe(
    'fight-inkedPage',
    5,
    6,
    ['5×6 … 7×9', 'lent 7×7', 'lent 7×8', 'lent 7×9'],
    ['a lent heart keeps its visible tell; the crest is the blank page, never the Seam crest'],
  ),
};

/** A review board beyond a district's first room: the lent hearts, a mid size, a stamp board. */
export interface ExtraReviewRecipe extends DistrictReviewRecipe {
  title: string;
}

const extra = (
  title: string,
  fixture: FixtureId,
  w: number,
  h: number,
  expected: readonly string[],
): ExtraReviewRecipe => ({ ...recipe(fixture, w, h, [`${w}×${h}`], expected), title });

/** UF follow-ups: the boards the district evidence lacked. Thermae's 1-cell cloud and Sestante's planted ink are not staged (no room has them). */
export const EXTRA_REVIEW_RECIPES: readonly ExtraReviewRecipe[] = [
  extra('Lent heart 7×7 (Marginalia frame)', 'fight-lowerSeam-7x7', 7, 7, [
    'a lent heart keeps its visible tell; the crest is the blank page',
  ]),
  extra('Lent heart 7×8 (Steward frame, boil-over)', 'fight-lowerSeam-7x8', 7, 8, [
    'the lent boil-over gauge stays visible on a drawn page',
  ]),
  extra('Lent heart 7×9 (Postmaster frame, writs)', 'fight-lowerSeam-7x9', 7, 9, [
    'the lent writs stay visible on a drawn page',
  ]),
  extra('Drawn page, mid room 6×7', 'fight-inkedPage-mid', 6, 7, [
    'borrowed pieces keep their look at a mid size',
  ]),
  extra('Fog Arches, 5×7', 'fight-bridges-mid', 5, 7, [
    'the narrow end: fracture shapes and the load path still read',
  ]),
  extra('Verloren Corner stamps, 6×9', 'fight-inkQuarter-stamps', 6, 9, [
    'Forwarding and Standing Order are two distinct stamps beside Return to Sender',
  ]),
];
