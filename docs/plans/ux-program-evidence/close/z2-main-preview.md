# UE-Z2b/c Tandem Preview checkpoint

Source `edf8b20` (same app code as `dbbdbdc`). Tandem Chromium phone preset, 375 × 812 CSS pixels, touch on. The player-approved `dev-alt` and `dev-alt2` instances were ready in the parent chat. The Claude worker sessions separately returned `approval_required`, and have no screenshots.

| Check | Observed |
|---|---|
| Fresh Map → The Seam → Set out | Painted map visible. The Seam node opens a `Set out?` dialog, with three party members and their inscribed spells. Tapping Set out opens the Seam battle board. [Screenshot](z2b-main-set-out.png) |
| Set out dialog keyboard focus | After tapping The Seam, that node remained active. Tab moved to `The owner's margin` in the map behind the still-open dialog. |
| Map after clearing the Seam | Underjoin stair and **Go down** were present. |
| Threshold, Loot, Crossroads and Cleared fixtures | The canal lock has an Enter button. The Seam loot offers, crossroads forward choice, and cleared screen rendered. |
| Wiped fixture | Tapping **See it** opens **How it ended**, with a battle board and close control. |
| Gallery and Lab | Dev Gallery navigation opens the Districts list with colour, greyscale and zero-art links for nine districts. The dev Lab shows Play, Board and Lattices. |
| Fog Arches | First-room 7 × 9 battle at phone size. The repeated connection bars compete with the Warden outline and action label on the painted board. [Colour](z2b-main-bridges-colour.png), [greyscale](z2b-main-bridges-grey.png), [zero art](z2b-main-bridges-zero.png). |
| Nine district fights | All 27 combinations of district and first-room fixture mode (colour, greyscale, zero art) rendered the correct district heading, accessible battle board, and End turn. Each fixture loaded from a fresh document. This confirms rendering, with visual readability acceptance still open. |
| Real save, Study to the Seam and home | Opened the first-evening page, walked out from Study, selected The Seam and set out. Won the drainage cut on round 3 with Inkfire, picked Brass, then returned from Crossroads with one find. The Study's Brass entry still showed `1 ink` after a full browser reload. [Study after the reload](z2c-main-study-after-return.png) |
| Lab district scenario | Opened the dissolved-bather scenario. The board and pressure gauge rendered, with the bather and all four cloud cells in the accessibility tree. [Lab screenshot](z2c-main-lab-bather.png) |
| Handover write-through and back | In the memory-backed `handover-ready` fixture, closing page six showed the owner’s arrival. To the study → The household showed Marit. Browser Back reopened Handover. Its final replay action was **Close the book**. |
| Stacked household dialogs | Opened Marit above The household. Both dialogs were present, and pressing Escape once removed both. [Before Escape](z2c-main-household-stacked.png) |

The painted map title truncates visually to “The owner’s map of …” at 375 px, while the accessibility tree retains the full heading. The first navigation to each dev server timed out in the harness and then rendered. The browser error log showed no page exceptions or failed local requests in the initial fixture batch after those waits. Longer real-save routes through Cleared, a wipe, and the quiet doorway remain open, as do release Lab, deployed offline reload, hit widths, and district readability acceptance.
