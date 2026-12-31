/** One ordinary room of a build. Two builds are matched by district, depth and name, or by the same board under a new name. */
export interface RoomCard {
  key: string;
  name: string;
  layout: string;
}
export interface RoomDiff {
  added: RoomCard[];
  changed: { before: RoomCard; after: RoomCard }[];
  removed: RoomCard[];
  same: { before: RoomCard; after: RoomCard }[];
}
export const depthOf = (key: string): string => key.slice(0, key.lastIndexOf('/'));
const idOf = (c: RoomCard): string => `${depthOf(c.key)}/${c.name}`;

export function diffRooms(before: readonly RoomCard[], after: readonly RoomCard[]): RoomDiff {
  const gone = new Map(before.map((c) => [idOf(c), c]));
  const out: RoomDiff = { added: [], changed: [], removed: [], same: [] };
  const fresh: RoomCard[] = [];
  for (const c of after) {
    const was = gone.get(idOf(c));
    if (!was) fresh.push(c);
    else if (was.layout !== c.layout) out.changed.push({ before: was, after: c });
    else out.same.push({ before: was, after: c });
    gone.delete(idOf(c));
  }
  for (const c of fresh) {
    const was = [...gone.values()].find(
      (x) => x.layout === c.layout && depthOf(x.key) === depthOf(c.key),
    );
    if (was) {
      gone.delete(idOf(was));
      out.same.push({ before: was, after: c });
    } else out.added.push(c);
  }
  out.removed = [...gone.values()];
  return out;
}
