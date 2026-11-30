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

The painted map title truncates visually to “The owner’s map of …” at 375 px, while the accessibility tree retains the full heading. The first navigation to each dev server timed out in the harness and then rendered. The browser error log showed no page exceptions or failed local requests other than those initial navigation waits. Browser verification of the full real-save loop, release Lab, deployed offline reload, hit widths, and the district readability acceptance remains open.
