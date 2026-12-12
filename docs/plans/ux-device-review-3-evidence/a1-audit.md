# A1 · Pop-up and clipping audit

Run at 375×812 (phone preset, DPR 3) and 402×874, dev server, fixtures and a new Gallery part (`#/gallery?part=popups&dev=1`, added in this task so every beat card and toast can be shown on demand). File names say the width used; a pop-up shot at one width was checked at the other where noted.

## Pop-ups

Hold times come from `src/app/timing.ts` and `src/app/toasts.svelte.ts`. Nothing needed changing.

| Pop-up | Screenshot | Result |
|---|---|---|
| Beat card: burst | `a1-beat-burst-375x812.png` | OK. The flourish/blast sits in its own 40 px row above "BURST" and the name; no overlap. Holds 1.5 s at normal speed (short name). |
| Beat card: compound | `a1-beat-compound-375x812.png` | OK. Same layout. |
| First-time card: first burst (longest name, "Tidal Surge of the Lower Seam") | `a1-beat-first-burst-375x812.png`, `a1-beat-first-burst-402x874.png` | OK at both widths. Name stays on one line, flare stays in the flourish row (DR3-30 holds). Holds 2.6 s. |
| First-time card: first compound | `a1-beat-first-compound-375x812.png` | OK. |
| First-time card: "first time" kind | `a1-beat-first-time-375x812.png` | OK. |
| Toasts (info, warn, long warn stacked) | `a1-toasts-375x812.png` | OK. Stack above the action bar, no overlap with text, warn keeps its "!" mark. Hold is 4 s + 60 ms per char over 40 (the 63-char line holds about 5.4 s). |
| District banner: Ink Quarter (step strip) | `a1-banner-inkquarter-375x812.png` | OK. |
| District banner: Bathhouses (encounter title + pressure gauge) | `a1-banner-bathhouses-boil-375x812.png` | OK. |
| District banner: Foundry (encounter title) | `a1-banner-foundry-encounter-375x812.png` | OK. |
| District banner: Seam (encounter title) | `a1-banner-seam-encounter-375x812.png` | OK. |
| District banner: Lower Seam (encounter title, "Next round" chip) | `a1-banner-lowerseam-encounter-375x812.png` | OK. |

Not shown: the Bridges, Cartographers, Inked Page banners; the Seam cycle strip and the Foundry tune banner only draw in states the static fixtures do not reach. They are drawn in-flow in the HUD (no flare art), so the overlap risk is low. Say if you want a stepped fixture for them.

## Cut-off notices

| Notice | Screenshot | Result |
|---|---|---|
| N1 purple sliver, top-left of the Study board panel | `a1-n1-board-corner-402x874.png` | OK, not reproducible: no purple at either width; the binding strip (`.page.framed::before`) already covers the frame art's ribbon. Residual: the gold top rule of the frame stops at the strip instead of wrapping the corner. Cosmetic art alignment, in the Study panel art → **new item for pack P6**. |
| N2 "+" seat tab cut at the right edge | `a1-n2-seat-tabs-375x812.png` | **New item for pack P6.** The tab is whole (44 px, 4 px inside the desk padding) at both widths. It reads as cut because the painted seat plate has flat, unfinished left and right ends and the "+" has no neighbour to its right. Needs plate art with finished side edges. It is not a layout bug. |
| N3 rightmost rune tile ("Ink 1") cut at the tray edge | `a1-n3-tray-scrolled-end-375x812.png` (resting tray in `a1-study-overview-375x812.png`) | OK. The tray scrolls sideways with a 28 px fade on the right while more tiles are hidden; scrolled to the end, "Ink 1" and the last tile are whole with a 5 px margin and the fade is off. The cut look is the scroll hint. |
| N4 quote card starts cut off | `a1-n4-desk-quote-402x874.png` (Desk), `a1-n4-study-note-title-fixed-375x812.png` | Desk footnote quote: OK (not reproducible; the Desk is a P4a file anyway). Found at 375 on the Study (`study-three-seats`): the header note "The last tenant left the lamp lit." wraps to two lines and covered the lower half of the "The Study" title. **Fixed** in `AtticHeader.svelte` (title rides up 14 px when a note is shown, as the doorway already does). Checked after the fix at 375. |

## Other changes

- Gallery gets a `popups` part (beat card samples and toast buttons).
- Svelte autofixer: Caption and Readout, no issues. The pasted code was reduced to the script and markup plus a few style lines. BattleView, Map, LatticeEditor and FlowStrip were not run through the autofixer (too large to paste through the tool in the time budget). They pass `svelte-check` in `pnpm check:fast`.
