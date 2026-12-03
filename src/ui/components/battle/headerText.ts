/**
 * The fight header's subtitle. With a boss or rival line the subtitle shares the title's row
 * (AppHeader), where "Round 1 · Room 4/5" squeezed a district name to "Lampw…" at 360 px
 * (DR2-G11), so that case drops "ound": the title keeps its whole name.
 */
export function fightSubtitle(
  round: number,
  room: number,
  rooms: number,
  sharesTitleRow: boolean,
): string {
  return sharesTitleRow
    ? `R${round} · Room ${room}/${rooms}`
    : `Round ${round} · Room ${room}/${rooms}`;
}
