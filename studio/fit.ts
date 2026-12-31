import type { DistrictId } from '$data';
import { confirm, type Finding, type Pair, suspects } from './judge';
import { ordinaryRooms, type RoomRef } from './room';

/**
 * A new room has no "before", so it is held against its siblings: the other layouts at the same
 * depth. A complaint stands only when the judge would make it against every one of them, so a room
 * may be different in any direction some sibling already is.
 */
export function fitIn(siblings: readonly { first: Pair; second?: Pair }[]): Finding[] {
  const [first, ...rest] = siblings.map((s) =>
    s.second ? confirm(s.first, s.second) : suspects(s.first),
  );
  if (!first) return [];
  return first.flatMap((f) => {
    const same = rest.map((l) => l.find((x) => x.what === f.what));
    if (same.some((x) => !x)) return [];
    // Quote the closest sibling, so the report never overstates the gap.
    const gap = (x: Finding) =>
      Math.abs((x.evidence[0]?.after ?? 0) - (x.evidence[0]?.before ?? 0));
    return [[f, ...(same as Finding[])].sort((a, b) => gap(a) - gap(b))[0] as Finding];
  });
}

export const siblingsOf = (r: RoomRef): RoomRef[] =>
  ordinaryRooms(r.district as DistrictId).filter((x) => x.room === r.room && x.layout !== r.layout);

const cells = (layout: string): string[][] => layout.split('\n').map((l) => l.trim().split(/\s+/));
const turn = (g: string[][]): string[][] =>
  (g[0] ?? []).map((_, x) => g.map((row) => row[x] as string).reverse());
/**
 * How alike two boards are, 0..1, over every turn and mirror: shared marks (foes, tiles, starts)
 * over all marks. Empty floor does not count, or every room would look alike.
 */
export function alike(a: string, b: string): number {
  const A = cells(a);
  let best = 0;
  let B = cells(b);
  for (let i = 0; i < 8; i++) {
    if (i === 4) B = B.map((r) => [...r].reverse());
    let same = 0;
    let any = 0;
    const h = Math.max(A.length, B.length);
    const w = Math.max(A[0]?.length ?? 0, B[0]?.length ?? 0);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const p = A[y]?.[x] ?? '.';
        const q = B[y]?.[x] ?? '.';
        if (p === '.' && q === '.') continue;
        any++;
        if (p === q) same++;
      }
    best = Math.max(best, any ? same / any : 1);
    B = turn(B);
  }
  return best;
}
