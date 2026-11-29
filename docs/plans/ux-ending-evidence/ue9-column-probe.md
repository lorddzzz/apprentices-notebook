# UE-9: column probe (mouse, Chromium desktop, dev port 5196)

Probed the UE-7 column itself (`.shell.column`, `transform` + `contain: layout`) at 768×1024, 1024×768 and 1440×900. Fixtures: `household-full`, `study-mid`, `map-frontier`, `fight-seam`. Script was throwaway (`/tmp/uec/probe.mjs`); screenshots `ue9-*.png` here. No gesture code changed.

Column measured: 480 × min(100%, 1000), centred (x 144 / 272 / 480; y 12 at 768×1024, else 0).

| Item | Result | Notes |
|---|---|---|
| Household sheet + scrim | Works | Sheet 480 wide, scrim covers the column only; both inside it at all three sizes |
| Sheet dismiss (Escape) | Works | |
| Sheet dismiss (scrim click), "About" tile sheet | Not measured | Probe closed the household sheet with Escape first, so the tile click timed out; probe error, not an app finding |
| Household card drag (mouse down, hold 600 ms, move) | **Breaks** | The drag ghost is `position: fixed` inside a containing block made by `transform`/`contain`, so it lands offset by the column's origin: pointer (850,888) → ghost centre (994,888) at 768×1024, same at the other sizes (offset = column x/y). Ghost leaves the column (right edge 1036 > 624). Cause: HouseholdShelf `.ghost` fixed + shell containment. Not a mouse problem as such, a shell problem; touch would break the same way on a tablet |
| Toast | Works | 371 × 39, inside the column |
| Going-out plate (mid-transition) | Works | Plate layer 448 wide, x inside the column; its tall (1900) box is clipped by `main` overflow hidden, as on a phone |
| Map node/ink registration | Consistent, art unmeasured | Nodes and ink crops are placed in % of the same 448 × 1900 layer, so they stay registered with each other; node centres x 0.25/0.5, y 0.384…0.751 at every size. Map art does not render in the dev server (no `<img>`), so cover-crop drift of the plate against the % nodes was not measured: the layer is 448 wide at every desktop size vs the phone's width, so its aspect differs from the phone's |
| Map node size | Works | Smallest node 144 × 144 px |
| Board hit boxes | Works | 36 hit rects, 74 × 74 px each (>= 44) |
| Board tap (mouse click) | Works | Click on a cell focuses "C2: empty" |
| Wheel on Study | Nothing to see | Study does not scroll (scrollTop 0 → 0 at all sizes); wheel over the lattice changed nothing (no wheel zoom/pan exists) |
| Lattice single-pointer drag on an empty cell | Inconclusive | No scroll or transform change from my selector (`.viewport`); the pan state is not observable that way. Not claimed as working or broken |
| Long-press (mouse hold 900 ms) on a placed rune | Inconclusive | Rune detail did not appear for the selector used (`.socket.filled`); I did not confirm which element the hold handler is on |

Headline: the column holds sheets, toasts and plates; **the household drag ghost breaks** (offset by the column origin). Fix applied in UE-8 by centring without a containing-block-creating `transform`/`contain` (see that commit); HouseholdShelf is not edited. Lattice drag and long-press need a follow-up probe with the real handler elements.

## Follow-up (UE-8)

After removing `transform`/`contain` from the column (centred with `position: absolute; inset: 0; margin: auto`), the household drag ghost centre equals the pointer at all three sizes (e.g. pointer 233,476 → ghost centre 233; screenshots `ue8-ghost-*.png`). Sheets stay inside the column because `Sheet` overlays are `position: absolute` in `main`, not fixed. Caveat: the first probe loaded fixtures with a reload, which drops the fixture's memory save, so its Study-based lattice/long-press/About-tile rows ran on the real (fresh) save and stay inconclusive.
