# UE-Z2a: home loop findings

375×812 (study, household, desk also at 430 and 480), Playwright chromium, each screen with art and with `zeroArt=1`. Screenshots: `home-<screen>[-zero].jpg` (JPEG q60). Measured with getBoundingClientRect (buttons, links) and computed font-size (hand face = Pinyon Script).

Screens: study (mid, first evening), quiet doorway, codex (all 11 tabs; Papers only appears once a paper is held, so it is not shot), bench, bench trial, desk (empty, row, expanded), household sheet (open, locked, drag lock toast), trip page (first, quiet, repeat), drawing table, handover (first, last), credits, ⋯ menu. No console errors, no horizontal overflow, no missing zero-art fallback seen on any screen.

| Screen | Finding | Where | Status |
|---|---|---|---|
| Bench | solvent chips 40 px tall | `components/bench/SolventRow.svelte` .chip | fixed (85f862a) |
| Desk | "All" filter 31 px wide | `screens/Desk.svelte` .filters button | fixed (85f862a) |
| Study, household, menu | third seat name "Hanneke" ellipsised ("Hann…") at 375 | `.mname` seat tab (HouseholdShelf/Study seat row) | open |
| Drawing table | empty tab "a district not yet drawn" clipped by ellipsis; hand text 13 px | `components/drawing/PageTabs.svelte` .empty .what | open |
| Drawing table | "a shallow page" depth line 16 px in hand face | `.depth` in drawing/ depth meter | open |
| Credits | apprentice names 18 px in hand face | `screens/Credits.svelte` (span names) | open |
| Handover | letter body and signature 19 px in hand face | `components/ending/EndingScene.svelte` .body, .sig | open |
| Household (locked) | doorway title ribbon "Rewire the pages with what yo…" ellipsised | study field-mode caption (`.paper`) | open |
| 430/480 wide | nothing new | | ok |
