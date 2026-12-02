/** What a shelf tile says about its ink: one number, with the untrained price kept in words. */
export interface CostLabel {
  /** The number on the tile: what it costs this apprentice. */
  text: string;
  /** True when the school's discount applies, so the tile carries a small marker. */
  trained: boolean;
  /** Full words for assistive tech and the long tooltip: "1 ink, trained, 2 untrained". */
  words: string;
}

export function costLabel(slot: { cost: number; base?: number }): CostLabel {
  const trained = slot.base !== undefined && slot.base > slot.cost;
  return {
    text: String(slot.cost),
    trained,
    words: trained ? `${slot.cost} ink, trained, ${slot.base} untrained` : `${slot.cost} ink`,
  };
}
