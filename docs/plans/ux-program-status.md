# UX program status

**Updated 2026-12-03.** The UX program is in close verification. Round 3 is on `origin/main` as of `da49608`; the fixture follow-up is on local `main`. The final full gate, installed offline check and deployment record remain open. The last confirmed deployed SHA is `dbbdbdc`. [Program and Tandem routing](ux-program.md)

**Builds.** `main` includes the Cartographers matte pair (`0191797`), UE-Z4 review fixes (`78e8c97`), Fight/Threshold fixtures (`2d3c5b6`), the UH-V home menu fix (`08c9fa2`) and the first-room district comparisons (`826d918`). The merged fast gate passed on the home-menu integration checkout with 9,254 tests in 483 files and 16 todos.

## Device review 2 (2026-12-03)

Packs E, F, G (round 2) and H, I, J, K (round 3) are merged and pushed (`b07485f`), with a green fast gate. Codex completed the unblocked fixture follow-up and captured phone evidence for the review states and the Fight beat and result overlays. The Postmaster's room count clips at 360 and 375. Next is the player's device pass on rounds 2 and 3, then the district and art pass and final gate. [Review findings](ux-device-review-2.md) · [Fixture evidence](ux-program-evidence/device-review-2/dr3-fixture-preview.md)

## Order of remaining work

Set by the player on 2026-12-02:

1. **Parked: UE-Z4 review follow-up.** Moved out of the program to roadmap BL-137. The player decides when and how to take it up.
2. **Manual device review (player).** One review on the phone and desktop covering the Preview checks: routes, Study and Codex targets, the map, the home menu, desktop lattice and About/Credits. Its evidence is linked below.
3. **Fight type and board.** Browser audit in Pack G plus the fixture follow-up. The remaining review findings and physical device checks are in the device review record.
4. **After the player's review and any fixes.** District and art review.
5. **Final gate and release** (UE-Z1, UE-Z3, UE-Z6, UE-G1), after items 3 and 4.

## Remaining work

| Step | Open work | Why it is needed | Evidence |
|---|---|---|---|
| **1 · Parked (BL-137)** | Screen-reader playback and result announcements; OS reduced motion; a failed lazy-load request; tab keyboard behaviour; EndOverlay masking; live captions; the retained paste field; whole-file Svelte autofixer for AppHeader, AtticHeader and others. | Parked by the player. Recorded in the roadmap so it is not lost. | [Combat follow-up](ux-program-evidence/close/ue-z4-combat-followup.md) · [Home follow-up](ux-program-evidence/close/ue-z4-home-followup.md) · [Fix evidence](ux-program-evidence/close/ux-z4-fixes-phone.md) |
| **2 · Manual device review** | Desktop lattice drag and long-press; the 44/34 px iOS safe-area condition for the Study; 44 px trip targets in both dimensions; map registration at 430 px; About dismissal; paused crest overlap; pointer cancel and reduced motion. | One review on the player's device covers the phone target (375×812) and desktop. Targets, safe areas and interactions are the program's acceptance criteria (C6, C7). Browser-only evidence can't cover pointer cancel, reduced motion or iOS safe areas. | [Persisted routes](ux-program-evidence/close/ux-persisted-routes.md) · [Study probe](ux-program-evidence/close/ux-study-edit-scale.md) · [Map measurements](ux-program-evidence/close/ux-home-menu-fix.md#map-measurements) |
| **3 · Fight type and board (important)** | Postmaster room count, physical device overlap and input checks, and a browser check for a 5×5 Fight room. | Pack G covered the small handwriting surfaces and the fixture follow-up checked the beat and result overlays at 360×780. | [Pack G audit](ux-program-evidence/device-review-2/g-audit.md) · [Fixture follow-up](ux-program-evidence/device-review-2/dr3-fixture-preview.md) |
| **4 · District and art review** | Distinct district interactions (bridge fracture and load, steam/cloud and dark figures, bell pulse, erase, postal stamps, lent heart with terms); later-room boards; review of Eraser/Registrar, Cartographers border corner, Ink Quarter floor B and the drawn-page palette; the clean-checkout portion of UA-P on the integrated assets. | Each district has to stay readable on the shared board. The shipped art has to rebuild from a clean checkout, otherwise the binary handoff is not reproducible. | [District comparisons](ux-districts-evidence/first-room-greyscale-grid.md) · [Cartographers evidence](ux-districts-evidence/cartographers-matte-room4.md) · [Pilot record](../../art-src/pilot/README.md) |
| **5 · Final gate and release** (UE-Z1, UE-Z3, UE-Z6, UE-G1) | A full `pnpm check` on an idle machine; installed offline reload; deployment confirmation under the base path; the DESIGN §11, UX design doc and TECH §7 records; the ledger across the seven subsystem plans, with UE-Z4 recorded as "parked, BL-137". | The release is not closed until one tested SHA passes the full gate and that same build is confirmed live. The earlier run timed out on nine sim cases under parallel load; all nine passed in isolation and on a single worker. | [Measurements](ux-program-log.md#close-build-measurements-ue-z1) |

Player items that do not block release: trip-scene similarity and floor liveliness (BL-136, asked at handover); the style-sheet pronoun discrepancy (prompts use neutral wording meanwhile); the optional whole-game playtest (UE-G1).

## Blockers

| Affected work | What it needs |
|---|---|
| Installed offline release (UE-Z3) and installed UA-P measurements | A browser or device that can install the PWA, show service-worker control and run it offline. The connected Preview exposes none of these controls. The player's device review may cover this if it can. |
| Pointer cancel, reduced motion and iOS safe areas (step 2) | The player's device. The connected Preview can't emulate these reliably. |
| Deployment (UE-Z6) | CI to finish on the pushed `main` and the live build to match the tested SHA. |
| Fixture follow-up push | GitHub Actions was unreachable from the current session. Check the last run before pushing local `main`. |

## Continuation prompt

> /implement by docs/plans/ux-program.md. Resume from docs/plans/ux-program-status.md. Check Git, CI, current usage and Preview, using regular pacing. Do not start the parked UE-Z4 follow-up (BL-137) or the player's manual device review. After the player's device review, take the Fight type and board checks, then the district and art review (with any fixes from the review), then the final gate and release. Reuse the existing phone, desktop and first-room evidence. Keep device-only checks and release dependencies visible.
