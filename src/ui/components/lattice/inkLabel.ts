/** What the Study ink pot says: always what you have, with a pending shelf cost kept apart. */
export interface InkLabel {
  /** The pot's count: "8 / 8", or "8 / ∞" with no limit. Never includes the pending cost. */
  count: string;
  /** The separate chip beside the pot ("−2") while a shelf rune is selected, else null. */
  chip: string | null;
  /** The notebook already holds more ink than the budget: the pot keeps its warning look. */
  over: boolean;
  /** Placing the selected rune would go past the budget: the chip takes the warning look too. */
  chipOver: boolean;
  /** For assistive tech: the count, and the pending cost in words. */
  words: string;
}

export function inkLabel(used: number, capacity: number | null, pending = 0): InkLabel {
  const cost = Math.max(0, pending);
  const over = capacity !== null && used > capacity;
  const chipOver = cost > 0 && capacity !== null && used + cost > capacity;
  const have =
    capacity === null ? `${used} ink used, unlimited` : `${used} of ${capacity} ink used`;
  const next =
    cost > 0 ? `, the selected rune costs ${cost}${chipOver ? ', more than is left' : ''}` : '';
  return {
    count: `${used} / ${capacity === null ? '∞' : capacity}`,
    chip: cost > 0 ? `−${cost}` : null,
    over,
    chipOver,
    words: have + next,
  };
}
