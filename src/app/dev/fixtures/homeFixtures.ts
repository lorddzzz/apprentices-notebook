import { newSave } from '$engine';
import type { Fixture } from '../fixtures';

/**
 * UF-15e (the cheap part): the Lab's three modes and the Gallery parts a screen plan is built
 * against. Own file; registered in `fixtures.ts` with one spread. The Lab has no URL param for
 * its mode, so a mode fixture taps the mode button once the Lab is up; a Gallery part is the
 * `part` param. Engine calls only, like every recipe.
 */

export type LabGalleryFixtureId =
  | 'lab-play'
  | 'lab-board'
  | 'lab-lattices'
  | 'gallery-glyphs'
  | 'gallery-board'
  | 'gallery-tokens'
  | 'gallery-art';

const SEED = 1;

const lab = (id: 'lab-play' | 'lab-board' | 'lab-lattices', mode: string): Fixture => ({
  id,
  route: 'lab',
  save: () => newSave(SEED),
  expect: 'lab',
  taps: mode === 'play' ? undefined : [`mode-${mode}`],
  note: `The Lab in ${mode} mode (the first scenario).`,
});

const gallery = (part: string, expect: string): Fixture => ({
  id: `gallery-${part}` as Fixture['id'],
  route: 'gallery',
  params: { part },
  save: () => newSave(SEED),
  expect,
  note: `The Gallery's ${part} part.`,
});

export const LAB_GALLERY_FIXTURES: Record<LabGalleryFixtureId, Fixture> = {
  'lab-play': lab('lab-play', 'play'),
  'lab-board': lab('lab-board', 'board'),
  'lab-lattices': lab('lab-lattices', 'lattices'),
  'gallery-glyphs': gallery('glyphs', 'glyphs'),
  'gallery-board': gallery('board', 'readout'),
  'gallery-tokens': gallery('tokens', 'tokens-page'),
  'gallery-art': gallery('art', 'art-page'),
};
