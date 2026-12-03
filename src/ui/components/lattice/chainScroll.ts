/** Whether the spell strip's chain still has steps beyond its right edge (so the edge should fade). */
export function chainHidden(scrollLeft: number, visible: number, total: number): boolean {
  return total - (scrollLeft + visible) > 1;
}
