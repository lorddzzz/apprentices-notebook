/** UH-8. The tab after `current`, or null on the last (the Codex's "Next page ›"). */
export function nextTab<T extends string>(tabs: readonly T[], current: T): T | null {
  const at = tabs.indexOf(current);
  return at >= 0 && at < tabs.length - 1 ? (tabs[at + 1] ?? null) : null;
}

/**
 * DR2-8. Where a scrolling tab row should rest so the tab at [left, left + width) sits fully
 * inside the row with `margin` px of room on both sides (the row fades at its edges). Returns the
 * current scroll when the tab is already clear, and never goes below 0.
 */
export function tabScrollTarget(
  tab: { left: number; width: number },
  view: { scroll: number; width: number },
  margin = 32,
): number {
  const left = tab.left - margin;
  const right = tab.left + tab.width + margin;
  if (left < view.scroll) return Math.max(0, left);
  if (right > view.scroll + view.width) return Math.max(0, right - view.width);
  return view.scroll;
}
