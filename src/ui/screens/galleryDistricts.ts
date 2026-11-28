import { DISTRICT_IDS, DISTRICTS, type DistrictId } from '$data';
import {
  DISTRICT_REVIEW_RECIPES,
  type DistrictReviewRecipe,
  EXTRA_REVIEW_RECIPES,
} from '../districts/fixtures';

/**
 * UD-3: the Gallery adapter. It hands the district review recipes to the Gallery (UE-6 renders
 * them) as plain rows: a title, the staged board and the fixture links, colour and greyscale. The
 * links open only in dev builds (the fixture loader is dev-only); zero art is the review's setting,
 * not a switch of the link.
 */

export interface DistrictReviewRow {
  id: DistrictId;
  title: string;
  recipe: DistrictReviewRecipe;
  /** `#/fixture?…` for the recipe, in colour. */
  href: string;
  /** The same with the greyscale toggle (UF-6). */
  hrefGrey: string;
  /** The same with art switched off (`zeroArt=1`): the C2 zero-art review. */
  hrefZeroArt: string;
}

/** The fixture hash of a recipe; `grey` adds `&grey=1`. */
export function recipeHash(recipe: DistrictReviewRecipe, grey = false, zeroArt = false): string {
  const q = new URLSearchParams({ name: recipe.fixture });
  if (recipe.step !== undefined) q.set('step', String(recipe.step));
  if (grey) q.set('grey', '1');
  if (zeroArt) q.set('zeroArt', '1');
  return `#/fixture?${q.toString()}`;
}

/** One row per district, in the registry's order. */
export function districtReviewRows(): DistrictReviewRow[] {
  return DISTRICT_IDS.map((id) => {
    const recipe = DISTRICT_REVIEW_RECIPES[id];
    return {
      id,
      title: `${DISTRICTS[id].name}: ${recipe.size.w}×${recipe.size.h}`,
      recipe,
      href: recipeHash(recipe),
      hrefGrey: recipeHash(recipe, true),
      hrefZeroArt: recipeHash(recipe, false, true),
    };
  });
}

export interface ExtraReviewRow {
  title: string;
  recipe: DistrictReviewRecipe;
  href: string;
  hrefGrey: string;
  hrefZeroArt: string;
}

/** The extra boards (lent hearts, mid sizes, stamps), in the recipes' order. */
export function extraReviewRows(): ExtraReviewRow[] {
  return EXTRA_REVIEW_RECIPES.map((recipe) => ({
    title: recipe.title,
    recipe,
    href: recipeHash(recipe),
    hrefGrey: recipeHash(recipe, true),
    hrefZeroArt: recipeHash(recipe, false, true),
  }));
}
