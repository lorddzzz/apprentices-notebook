# UX device review 3 · running notes (player, iPhone 17 Pro, installed app)

Working list kept across images. Each image adds rows; answers are recorded under the item they clarify. Status column added 2026-12-12.

Screen so far: Study (seat tabs, lattice board, rune flow strip, rune tray, city card).


## Status (updated 2026-12-12, after the first fix round on main)

Statuses come from reading the fix commits (be2a784, 871ee8e, b08a754, 788550c, 47d9280, 5dffa4c; DESIGN §11). None of the fixes has been re-checked on the device yet.

| Status | Meaning |
|---|---|
| ✅ Fixed | Done on main; only a glance on device needed |
| 🟡 Partly fixed / Fixed, verify | Something shipped; confirm on device or finish the rest |
| ⚪ Simple decision | One quick call from the player, no round needed |
| 🧭 Needs design round | Several options; run a `design-round` |
| 🎨 Needs art pass | Needs painted or textured assets |
| ❓ Needs clarification / testing | Question or check outstanding (see the lists below) |
| 📝 Note only | Reference |

**Counts:** 16 fixed · 7 partly or verify · 1 simple decision · 3 design round · 6 art pass · 1 note.

## Design round results (2026-12-12)

Decisions made with the player. Fine details are left to each task. One feedback item can produce several tasks.

### Tasks (code and layout)

| Task | From | What | Notes |
|---|---|---|---|
| T19a | #19 | Move the battle message line up, directly under the header rule | |
| T19b | #19 | Paint any spare height above or below the board with the room's scene, so no gap shows | Combination of move-up and paint |
| T19c | #19 | Message line becomes two lines tall (room for hints and warnings) | Restyle follows the fight art pass |
| T7 | #7 | Redesign the rune flow strip (Bolt → Ink → Strike) as a proper art element, not a revert | Must show order of effect and which rune is selected. Probe done ([flow-strip](../art/experiments/flow-strip/README.md)): start from variant A (painted parchment ribbon, round rune seals, inked arrows, order numerals 1-2-3, selected rune with a blue double ring matching the board's selection and a bolder label); B (handwritten scrap) is the compact reference to limit height. Code draws everything that reads or changes (names, glyphs, arrows, selection, branch connectors, charge pips, spell count); paint only the parchment, fold and wear, with a stretchable middle and end caps outside the content lane. Overflow: local horizontal scroll with a hint, selected node scrolls into view, branch exit gets room. Test six runes plus a branch at 375 px with the charge pips present |
| T15a | #15 | Trip map: selected district's detail as ink lettering on the map, soft paper stain or halo behind the letters only, no box | Probe done ([map-lettering](../art/experiments/map-lettering/README.md)): start from variant A, 34 px EB Garamond semibold name, 15 px upright tagline, warm near-black ink, flat cream CSS halo that follows the glyphs (tagline contrast 2.9:1 bare → 9.2:1). B (script, wash) is closer to the owner's hand but slower to read; C (underline) is a fallback; a generated PNG stain fades too early at the river edge, so use CSS. Optional short pen stroke only under the selected name. Anchor the label near its district; check river and route crossings on the iPhone. Replaces the boxed card. Needs a one-line style-sheet exception: code-rendered map labels with a halo are allowed (UA-D8 says no painted lettering, no texture behind labels; this is neither) |
| T15b | #15 | Selected district shows name plus one line; the quote and "Try the lock" move to the Set out sheet | |
| T15c | #15 | Entered districts keep small lettered names on the map; undiscovered stay pale and unnamed | |
| T21 | #25, #21 | Drop the corner tags (the "//" and square marks) on field states. Timers and hits-left stay as clear numbers or pips | The state art must read on sight |
| T34 | #34 | Re-check the dead-letter office on device. It is the Ink Quarter threshold room, so the district-art fix should apply; confirm the party shows as figures | Pieces (letters, desks) are in B5 |
| T-probe | #7, #15 | Codex subagent makes 2-3 quick looks each for map lettering and the flow strip, saved under `docs/art/experiments/` | Both probes done and merged |

### Art briefs (high level only; detail when each is worked on)

Order of work: B1, then B2, then B3 and B4, then B5, with B6 alongside Study (B2).

| Brief | From | Direction |
|---|---|---|
| B1 Notebook page kit | #18, #26, #32 | One shared treatment for the Set out sheet, loot party summary and ledger: page texture, table rows, section headers, dividers, stamps. Party people shown as small portrait chips cropped from the existing figure art, with HP and charge as drawn gauges. No new characters. No favourite screen; build the kit once |
| B2 Study flow strip | #7 | The redesigned flow strip (see T7) plus Study polish that rides with it |
| B3 Field states | #21 | Try to improve the current approach (tinted tile plus icon) first. If it is not clearly better, fall back to states painted onto the floor (oil as a glossy puddle, ink as a blot, plate set into the floor). Same state art in every district, tinted per district and blended into the floor. No per-district sets |
| B4 Imp | #28 | Re-make only the imp for silhouette and contrast. The player reviews the other foes during a later general art review, in several iterations |
| B5 Puzzle boards | #33, #34 | The Bench and the Ink Quarter threshold room reuse the fight board's painted tiles, figures and floor art, plus a small set of new pieces (letters, desks, subject tokens, rune swatches). Party members appear as their figure art |
| B6 Study backdrop | #10, #11 | One painted desk or wall backdrop behind all Study panels, so the gaps between panels and the area under the city card read as objects on a desk, not dark leftovers |

### Still open

- #3, #14, #24, #30 (scope check of every pop-up and toast), #34: need a device check before anything else.
- The cut-off items in the notices (purple sliver, "+" tab, "Ink 1" tile, ledger quote card): not yet decided; check on device.

### Browser check at 375×812 (2026-12-12, Claude, dev server, fresh save)

Screenshots in [ux-device-review-3-evidence/](ux-device-review-3-evidence/). A desktop Chromium phone preset, not the player's iPhone, so fine paint, fonts and touch feel still need the device. Not covered: announcements and toasts mid-fight (#30, #31), the ledger, the loot screen, Fit behaviour after moves, and the dead-letter office (#34).

| Item | Result |
|---|---|
| #3 Seat tabs | OK in the Study shot: name and stat line centred, selection line sits under the tab with no overlap (Pell selected). Joost selected not tried |
| #4 Fit / scale | OK: two round drawn buttons, small |
| #5 Board edges | OK: grid reaches the page edges with a soft fade |
| #11 Bottom | OK: the city card sits at the bottom with almost no dark band; the brown band is gone. B6 (desk backdrop) is about the dark gaps between panels, not the bottom |
| #7 Flow strip | Confirmed plain: three parchment chips, arrows, a row of small red squares at the right whose meaning is unclear. Needs the selected-rune cue (none today) |
| #16, #17 Map | OK: no cream band under the map. Selected-district card still boxed (T15). Unselected districts have no names, only pale shapes |
| #18 Set out sheet | Confirmed plain (flat cream sheet, flat grey-brown party cards). Party cards show a letter badge, no portrait |
| #19 Empty band | Confirmed: about 100 px of flat navy between the header and the message line, with the board centred below it. T19 stands |
| #20 Foes | OK: no dark ring, soft shadow. The rats read as standing |
| #21, #25 States | Tags confirmed: "//" above three rats' row, black squares at D2, C5 and the oil blot. They look like UI, not environment. The oil blot reads as a dark ink pool, not oil |
| #22 Pips | Row of grey pips under each party card; fine at 8. Joost's two-line case not seen |
| #24 Floor | The Seam's floor shows at 80% opacity; reads as one consistent green-grey floor with a faint inner frame. Room scene is only visible at the very top edge, so the player may still say it is barely visible. Verify on device |
| #27 Grid | One even hairline on every tile |
| #29 Black line | Gone |
| #33 Bench | Confirmed old design: flat cream page, plain grid with thin lines, a letter-badge token (D) for the subject, flat swatch row. Only the header strip is painted. Screenshot: bench.png |
| #34 Dead-letter office | Not reachable in a fresh save (`#/threshold?d=inkQuarter` says "You have not heard of this place yet"). Needs a save that has unlocked the Ink Quarter, so it is still a device check |
| Not reachable here | Ledger, loot screen, mid-fight announcements and toasts, Joost's two-line pips: all need play progress or a played fight. Still device checks |
| New | After one "End turn?" tap the primary button turns red and the caption warns; the red caption tick is fine. Nothing to change |

## Issues

| # | Area | Issue | Priority (proposed) | Links to review 2 | Image | Status | Note |
|---|---|---|---|---|---|---|---|
| 1 | Study · opening | The yellow "The last tenant left the lamp lit" box pushes all content down. Shows on first visit only, for now; may return at special moments. | P1 | New | 1 | ✅ Fixed | First-evening note opens from the header line (be2a784). |
| 2 | Seat tabs | Every tab has a plain paper strip along its bottom. The custom texture covers the rest. | P1 | Related to #5 | 1 | ✅ Fixed | Tabs lose the flat paper strip (871ee8e). Confirm on device. |
| 3 | Seat tabs | After a fix round, text inside the tabs sits high and unbalanced. The selection line sits out of place and overlaps the stat line ("6 · 3" for Pell, "8 · 3" for Joost). Still present with Joost selected. | P1 | #5 | 1, 3 | 🟡 Partly fixed | Tab text centred; check on device that the selection line no longer overlaps the stat line. |
| 4 | Study · Fit / Edit scale | The two buttons are too large and hide a big part of the board. They use words where symbols would do. | P1 | #1 | 1 | ✅ Fixed | Fit and scale are now drawn marks, not words (be2a784). |
| 5 | Lattice board | The grid stops well short of the panel on all four edges, so the board looks cut inside its container. | P1 | #3 | 1 | ✅ Fixed | Grid runs to the page edges with a soft fade (be2a784). |
| 6 | Lattice board | Every move triggers a fit-the-whole-grid step. Happens every time; the player finds it unnecessary. | P1 | New | 1 | ✅ Fixed | Drag no longer snaps back (be2a784). Confirm per-move Fit is gone. |
| 7 | Rune flow strip (Bolt → Ink → Strike) | Regression from today: changed about two sessions ago. The new version is too plain; the previous one matched the remaining art better. | P1 | New | 1 | 🧭 Decided → task T7 | Not touched. Decide: revert to the previous flow strip, or restyle the new one to the art. |
| 8 | Runes header | The "Runes" title tab looks visually out of place, like a leftover from the old plain design. | P1 | New | 1 | ✅ Fixed | Drawer tabs wear the seat plate (871ee8e). |
| 9 | Rune tiles | A plain paper strip shows at the top and bottom of every tile. The custom texture covers the middle. | P1 | New | 1 | ✅ Fixed | Rune tiles lose the flat paper strips (871ee8e). |
| 10 | Section gaps | Dark gaps between the Study panel, flow strip, Runes panel and city card make the screen feel less like one whole. | P2 | New | 1 | 🟡 Partly fixed; decided → brief B6 | Seams tightened; verify on device that the dark gaps read as one whole. |
| 11 | Bottom of screen | Too much empty space at the bottom: the dark area below the city card and the brown band above it. | P1 | New | 1 | 🟡 Partly fixed; decided → brief B6 | Bottom band slimmed; the empty dark area under the city card was not addressed. Verify. |
| 12 | Seat tabs · selection line | Blue for the first seat, red for the second. Low priority; reference only. | Note | #5 | 1 | 📝 Note only | Reference; no action. |
| 13 | Lattice board · Fit | With Joost selected, the board entered fit mode and the empty grid cells disappeared: only the placed runes (a vertical column) remain. The player does not like this. | P1 | New | 3 | ✅ Fixed | Fit keeps empty sockets (be2a784). |
| 14 | Lattice board · bottom edge | A thin brown strip sits at the bottom of the board, below the parchment. It should be the board's bottom edge but is not in the right position. | P1 | New | 3 | 🟡 Fixed, verify | Board edge moved onto the box (871ee8e). Confirm the brown strip is gone. |
| 15 | Trip map · district labels | The detail for a selected district (here The Seam) appears as a boxed card over the middle of the map. The player finds it less immersive than the earlier version, where text was written on the map. Wanted: close to that earlier look, with readability improvements. Several options to try before deciding. | P1 | #10 (conflicting direction) | 4 | 🧭 Decided → task T15 | Not touched. Player wants on-map writing with better readability; try several options first (mockups). |
| 16 | Trip map · entering areas | Tapping the area's picture does nothing. The area responds only through its title, which is not obvious. The player found it by trial. | P1 (proposed; was P0 before the answer) | New | 4 | ✅ Fixed | A district's picture and mark now open it (b08a754). |
| 17 | Trip map · bottom edge | A cream band sits below the map, above the dark area. | P1 | #10 (cream band under the map, still present) | 4 | ✅ Fixed | Parchment band under the map removed (b08a754). |
| 18 | Set out sheet | The whole "Set out?" sheet (The Seam, party cards, route lines, Not yet / Set out) uses the old plain design. Can be improved in many ways: textured background, images for the people brought, fonts, etc. Not visually broken. | P2 | New | 5 | 🎨 Decided → brief B1 | Not touched. Textured background, party portraits, fonts. Not broken (P2). |
| 19 | Fight · board top | An empty band sits between the header rule and the battle message line. | P2 | New | 6 | ⚪ Decided → task T19 | Not touched. Remove or fill the empty band? Propose: remove it (P2). |
| 20 | Fight · rats | The rats look like they float: the black ring under each rat makes it look raised off the ground. | P1 | New | 6 | ✅ Fixed | Foes stand on a soft contact shadow, no dark ring (47d9280). |
| 21 | Fight · field states | Oil, ink and plate states do not feel part of the environment. Oil is the weakest. | P1 | New | 6 | 🎨 Decided → brief B3 | Not touched. Oil, ink and plate states need to sit in the environment; oil is weakest. |
| 22 | Fight · black health pips | The black health pips are first too big, then unclear, especially when they wrap to two lines. Seen on Joost. | P1 | New | 6 | ✅ Fixed | One slim HP row up to 8, a number beyond (47d9280). Check Joost on device. |
| 23 | Fight · cast arrows | Cast arrows are barely visible (e.g. the blue chevrons at D1 and B2). | P1 | New | 6 | ✅ Fixed | Larger arrows with dark and light under-stroke (47d9280). |
| 24 | Fight · room background | A room background or environment image seems to exist, but is only visible at the edges of the board. | P1 | New | 6 | 🟡 Fixed, verify | Floors 80% opaque so the room shows (47d9280). Confirm it reads on device. |
| 25 | Fight · state corner tags | The corner tags on states (e.g. the "//" and square marks) are too vague. | P1 | New | 6 | 🧭 Decided → task T21 (tags dropped) | Not touched. Corner tags are too vague; decide what they should convey (icons, legend, or drop). |
| 26 | Loot · party summary | The circled character part of the "A find" screen (CLEARED 1/4 · 0 FINDS, Pell and Joost with their HP and charge rows) is too plain. | P2 | New | 7 | 🎨 Decided → brief B1 | Not touched. Party summary on the loot screen (P2). |
| 27 | Fight · board grid | Some tiles are separated by a line and others are not. The player cannot tell why. | P1 | New | 8 | ✅ Fixed | One hairline outlines every real tile (47d9280). |
| 28 | Fight · imp | The imp is hard to read. It is distinguishable, but only just. | P2 | New | 8 | 🎨 Decided → brief B4 | Not touched. Imp silhouette and contrast (P2). |
| 29 | Fight · enemies | Enemies have a black vertical line on their right side. The player cannot tell what it means. It is not health: enemy health is the squares below the figure. | P1 | New | 8 | ✅ Fixed | The side bar is removed (47d9280). Meaning question is moot. |
| 30 | Fight · announcement pop-ups | In many pop-ups that announce something happened (here "FIRST TIME · Cashing In"), the blast image overlaps the text. | P1 | New | 9 | 🟡 Partly fixed | First-time flare moved to the flourish row. The scope check of every pop-up and toast is still open. |
| 31 | Fight · announcement pop-ups | Announcements disappear too fast. The player never manages to read them fully. | P1 | New | 9 | ✅ Fixed | Beat cards hold 1.5 s (2.6 s first time); toasts 4 s plus 60 ms a character past 40. Tune by playing. |
| 32 | Home from the Seam · ledger | The ledger table (Spell, Casts, Damage, Kills) is too plain. | P2 | New | 10 | 🎨 Decided → brief B1 | Not touched. Ledger table (P2). |
| 33 | The Bench · board and pieces | The board and the pieces (grid, subject tokens, rune swatches) look like the old design. | P2 | New | 11 | 🎨 Decided → brief B5 | Not touched. Bench board, tokens, swatches (P2). |
| 34 | Dead-letter office · party and objects | The party characters (Joost, Pell) have no character images on this board; they show only as plain tokens. The letter and desk objects (e.g. the 12/12 letter token, the desks) look like the old design. | P1 | New | 12 | 🟡 Partly fixed; decided → brief B5 + check | Threshold fights wear district art (5dffa4c). The dead-letter office board, character images and desk objects were not checked. Clarify whether this screen is the threshold room. |

**Notices, image 10 (not prioritised):**
- ❓ The quote card above "The ledger" starts cut off at the top ("sender, lies in the attic."). Could be scroll position; to confirm.

**Notices, not prioritised:**
- ❓ Not addressed: a purple sliver at the top-left edge of the Study board panel (seen in images 1 and 3).
- ❓ Not addressed: the "+" seat tab is cut at the right edge.
- ❓ Not addressed: the "Ink 1" rune tile is cut at the right edge of the tray (image 1). In image 3 the rightmost tile is cut in the same place.

## Questions and answers

- **Yellow box (#1):** first visit only for now; may return at special moments.
- **Seat tabs (#2):** every tab has the plain bottom strip.
- **Selection line (#3, #12):** blue is the selection marker and changes colour with the selection. Blue and red for the first and second seat; low priority.
- **Fit (#6):** happens on every move.
- **Board edges (#5):** all four edges.
- **Flow strip (#7):** changed about two sessions ago, during today; the previous version matched the art better.
- **Gaps (#10):** the dark gaps between sections.
- **Bottom of screen (#11):** both the dark area below the city card and the brown band above it.

- **#13 (Fit):** yes, the empty grid cells should stay visible at all times, whatever Fit does.
- **#14 (bottom edge):** the brown strip sits on the parchment, almost at its bottom, not at the edge.

## Answers (image 6)

- **Pips (#22):** the two-line case is on Joost.
- **Corner tags (#25):** the "//" marks and the small square marks are the corner tags.
- **Enemy black line (#29):** not health (enemy health is the squares below the figure). Meaning unknown to the player.

## Open questions

- 🟡 **Pop-ups (#30, #31):** answered: all announcements need checking, not only the two in this image. Scope for the check: every announcement pop-up and toast in the game.

- ✅ Resolved (the arrow stays, the player's call; DESIGN §11) **Rune counts (image 3):** the tray counts now read "1 ▾" with a small arrow; they read "2" in image 1. Is the arrow new and intended?
- ✅ Resolved by #16 fix. **Entering areas (#16):** tapping the picture did nothing; the title is the live part. Found by trial.
- 🧭 Open, see #15. **Map text (#15):** close to the earlier on-map writing, with readability improvements. Try a few options before deciding.
- **Pale rounded shapes:** these are the areas to discover (not yet entered).
