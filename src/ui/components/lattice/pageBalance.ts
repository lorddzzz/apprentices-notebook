/** The border widths a notebook page has on its left and right edge, in pixels. */
export interface PageEdges {
  left: number;
  right: number;
}

/** The painted frame: a binding edge on the left (18) and a torn leaf edge on the right (12). */
export const FRAMED_EDGES: PageEdges = { left: 18, right: 12 };

/** The CSS leaf without the frame art: 10 px of binding, a 2 px rim. */
export const LEAF_EDGES: PageEdges = { left: 10, right: 2 };

/** The padding each side of a page needs so the grid sits in the middle of the whole page, not of its paper. */
export interface PageBalance {
  left: number;
  right: number;
}

/**
 * A page whose left border is thicker than its right (the binding) would centre the grid on the
 * paper between the borders, which reads as a gutter on the left and cells touching the right
 * edge. Pad the thinner side by the difference so the grid centres on the page as a whole.
 */
export function pageBalance(edges: PageEdges): PageBalance {
  const gap = edges.left - edges.right;
  return { left: Math.max(0, -gap), right: Math.max(0, gap) };
}
