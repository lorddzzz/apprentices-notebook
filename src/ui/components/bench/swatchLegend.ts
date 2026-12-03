import { APPRENTICE_IDS, APPRENTICES, CODEX, ENEMIES, ENEMY_IDS } from '$data';

/**
 * DR2-K1. What a Bench swatch means, from data that already exists: a foe's blurb, a caster's
 * trade, a compound's Codex line. A swatch with no such line returns `null` and the tooltip
 * shows its name alone (no copy is invented here).
 */

// A swatch's Codex compound page, by palette token.
const COMPOUND_OF: Readonly<Record<string, string>> = {
  '!': 'deepMark',
  $: 'shackle',
  '{stain}': 'stain',
  '{brand}': 'brandCloud',
  '{pool}': 'pool',
  '{fog}': 'greaseFog',
  '{skid}': 'skidPlate',
  '{bank}': 'bank',
  '{kettle}': 'kettle',
  '{wall}': 'wall',
};

const TRADE = new Map<string, string>(
  APPRENTICE_IDS.map((id) => [APPRENTICES[id].token, APPRENTICES[id].trade]),
);
// The training dummy's blurb says "Lab and tests only", which is not a legend for the player.
const BLURB = new Map<string, string>(
  ENEMY_IDS.filter((id) => id !== 'dummy').map((id) => [ENEMIES[id].token, ENEMIES[id].blurb]),
);
const CODEX_TEXT = new Map<string, string>(CODEX.map((e) => [e.id, e.text]));

export function swatchMeaning(item: string): string | null {
  const compound = COMPOUND_OF[item];
  if (compound) return CODEX_TEXT.get(`compound:${compound}`) ?? null;
  return TRADE.get(item) ?? BLURB.get(item) ?? null;
}
