# UX program status

**Updated 2026-12-02.** The UX program is in close verification. All worker work is on local `main`, and `main` is pushed to `origin`. The final full gate, the installed offline check and the deployment record remain open. The last confirmed deployed SHA is `dbbdbdc`. Seven superseded worker branches were removed. The SM-6 calibration branch and preservation tags are kept. Tandem's managed clones still need app-side cleanup. [Program and Tandem routing](ux-program.md)

**Builds.** `main` includes the Cartographers matte pair (`0191797`), UE-Z4 review fixes (`78e8c97`), Fight/Threshold fixtures (`2d3c5b6`), the UH-V home menu fix (`08c9fa2`) and the first-room district comparisons (`826d918`). The merged fast gate passed on the home-menu integration checkout with 9,254 tests in 483 files and 16 todos.

## Remaining packs

| Pack | Open work | Why it is needed | Evidence |
|---|---|---|---|
| **UE-Z4 review follow-up** | Screen-reader playback and result announcements; OS reduced motion; a failed lazy-load request; tab keyboard behaviour; whole-file Svelte autofixer for AppHeader and AtticHeader. | These are the review items that code reading cannot close. Reduced motion, focus order and lazy-load recovery only show up in a real browser. The repo rule requires the autofixer on changed components. | [Combat follow-up](ux-program-evidence/close/ue-z4-combat-followup.md) · [Home follow-up](ux-program-evidence/close/ue-z4-home-followup.md) · [Fix evidence](ux-program-evidence/close/ux-z4-fixes-phone.md) |
| **Parent phone and desktop Preview** | Desktop lattice drag and long-press; the 44/34 px iOS safe-area condition for the Study; 44 px trip targets in both dimensions; later-room readability; and the district interactions (bridge fracture and load, steam/cloud and dark figures, bell pulse, erase, postal stamps, lent heart with terms). | Targets, safe areas and interactions are the UX program's acceptance criteria (C6, C7). Phone is the primary platform, so each must be seen at 375×812 before release. | [Persisted routes](ux-program-evidence/close/ux-persisted-routes.md) · [Study probe](ux-program-evidence/close/ux-study-edit-scale.md) · [Map measurements](ux-program-evidence/close/ux-home-menu-fix.md#map-measurements) · [District comparisons](ux-districts-evidence/first-room-greyscale-grid.md) |
| **Fight type and board** | Glyph fit, truncation and emphasis checks; remaining overlap and input checks. | 17 small-hand substitutions are merged, but their fit has only been checked on two surfaces (the Gallery glyph row and The Seam boss header). Text clipping at 375 px would be a visible defect. | [Handwriting audit](ux-hand-audit.md) · [Fixture and playback evidence](ux-program-evidence/close/ux-ft-ut-fixtures-phone.md) |
| **District and art review** | Checks on later-room boards; review of Eraser/Registrar, Cartographers border corner, Ink Quarter floor B and the drawn-page palette; the clean-checkout portion of UA-P on the integrated assets. | Each district has to stay readable on the shared board. The shipped art has to rebuild from a clean checkout, otherwise the binary handoff is not reproducible. | [Cartographers evidence](ux-districts-evidence/cartographers-matte-room4.md) · [Pilot record](../../art-src/pilot/README.md) |
| **Final gate and release** (UE-Z1, UE-Z3, UE-Z6, UE-G1) | A full `pnpm check` on an idle machine; installed offline reload; deployment confirmation under the base path; the DESIGN §11, UX design doc and TECH §7 records; the ledger across the seven subsystem plans. | The release is not closed until one tested SHA passes the full gate and that same build is confirmed live. The earlier run timed out on nine sim cases under parallel load; all nine passed in isolation and on a single worker. | [Measurements](ux-program-log.md#close-build-measurements-ue-z1) |

Player items that do not block release: trip-scene similarity and floor liveliness (BL-136, asked at handover); the style-sheet pronoun discrepancy (prompts use neutral wording meanwhile); the optional whole-game playtest (UE-G1).

## Blockers

| Affected work | What it needs |
|---|---|
| Installed offline release (UE-Z3) and installed UA-P measurements | A browser or device that can install the PWA, show service-worker control and run it offline. The connected Preview exposes none of these controls. |
| Input and accessibility evidence (UE-Z2, UE-Z4, district gates) | A browser or device with pointer drag and cancel, OS reduced-motion emulation, real iOS safe areas, or a screen reader. Route and visual checks can run in `dev` now. |
| Whole-file Svelte autofixer (UE-Z4) | A Svelte MCP session that accepts full component source. Some earlier runs used abbreviated input. |
| Deployment (UE-Z6) | CI to finish on the pushed `main` and the live build to match the tested SHA. |

## Continuation prompt

> /implement by docs/plans/ux-program.md. Resume from docs/plans/ux-program-status.md. Check Git, CI, current usage and Preview, using regular pacing. Start with the UE-Z4 review follow-up, then the parent Preview items, the Fight glyph checks and the district interactions. Reuse the existing phone, desktop and first-room evidence. Keep device-only checks and release dependencies visible. Run the final full gate on the integrated build before closing the program.
