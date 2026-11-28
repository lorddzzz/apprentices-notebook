import type { DistrictUi } from '..';
import BlankPageCrest from '../BlankPageCrest.svelte';
import LentTermBanner from './LentTermBanner.svelte';
import PagesSlot from './PagesSlot.svelte';

/**
 * The drawn pages' UI module: their row under the Seam after the stair (EN-7). The pages borrow
 * pieces, foes and banners from the authored districts, so the board art stays theirs; the page's
 * own fight theme is its scene and the blank-page crest (never the Seam's). Floor tiles are owed to
 * UA-26, so none are named here (the shared vector floor draws).
 */
export const INKED_PAGE_UI: DistrictUi = {
  fightTheme: { id: 'inkedPage', scene: 'scenes/inkedPage/fight', crest: BlankPageCrest },
  showsBorrowed: true,
  banners: [LentTermBanner],
  underPages: PagesSlot,
};

export { heartWords, pageFacts, pageLine, ruleWords } from './words';
