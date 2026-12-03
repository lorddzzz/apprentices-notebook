# UX program build log

## Tasks

| ID | Commit | Model / effort | Returns | Usage Δ | Note |
|---|---|---|---|---|---|
| UF-1, UF-3 | 5ad3cf5, 32bfbb2 | Opus / high | 0 | ~7% | tokens (C1, aliases kept), six C7 stubs, header.ts helpers, prefs stub; proposals accepted (.label under [data-world], --overlay-preview = --m-oil, --gold #c9a227) |
| UA-1, UA-2 | 89b1f39, bcae482 | Sonnet / high | 0 | ~8% | style sheet + review checklist + recipes; process.mjs/sheet.mjs/selftest (figure ground point, halo, role fail, A–D check); sharp 0.35.5 |
| UF-11, UF-12, UF-13 | 5554332..259f986 | Sonnet / high | 0 | ~9% | device prefs, MenuSheet (R4), stamp out of App.svelte; main.ts import added by orchestrator |
| FT-4 (FT Pack 0b) | 6f76e9e | Codex Sol / high | 0 | ~3% Codex | fightArt.ts, fightTheme, crestFor; 7 tests; crestSnippet got optional props (accepted) |
| UA-P (processing) | `ref/ua-pilot` / `d24182b` | Codex Sol / high (CLI) | 0 | ~25% Codex 5h | processed 4 pilot sources; tooling worked, sidecar gaps noted; generation half was done earlier by the player |
| FT-1, FT-2, FT-3, FT-3b | 2912ae1..7a955df (+FT-3b) | Codex Sol / high | 0 | ~25% Codex | projectBatch/firsts, hold table, input routing; 35 tests; FT-3b done by orchestrator (prefs guard for fake document) |
| UA-7, UA-8 (B2) | see git log art(anchors-2) | Codex Sol / high | 0 | ~10% Codex | map plate + Sestante anchors; 237 KB accepted; orchestrator looked at the sheet, looks right |
| UA-3..UA-6, UX-G1 (B1) | see git log art(anchors-1) | Codex Sol / high | 0 | ~25% Codex | 28 scratch anchors, 453 KB; two generation retries (Hanneke shadow/hook, vent brackets); 10 UX-G1 views |
| UF-8, UF-9, UF-10 | f4a8293, 88d6590, d7470fd | Sonnet / high | 1 (stopped/resumed for usage) | ~15% | AppHeader/ActionButton/Card/Unseen/StepMarker looks, Sheet size+swipe, Toasts; first report lost, reviewed from branch |
| UF-16 | bb330ab | Sonnet / high | 0 | ~4% | eight glyphs redrawn; 8 runeArt tests; 20/48 px colour+grey screenshots |
| UA floors-v2 | see git log art(floors-v2) | Codex Sol / high | 0 | ~15% Codex | repeat check in art:sheet + selftest; 13 floors 34.8 KB; 3 retries; lattice 4.8->0.24 |
| UF-5, UF-6, UF-7 | 93d2eaa..a717092 | Sonnet / high | 0 | ~12% | fonts (OFL, 170 KB), Gallery tokens/art pages, grey toggle; report lost, reviewed from branch |
| UT-1, UT-2, UT-3 | be58d3a, 6082736, 662bf6e | Codex Sol / high | 0 | ~25% Codex | tripUx.ts pure logic + flow.ts optional WipeSummary fields; 20 tests |
| UA-9 (party) | see git log art(party) | Codex Sol / high | 0 | ~20% Codex | 27 assets, 166 KB; 0 retries; masters uploaded by orchestrator |
| UH-0 | c461097 | Sonnet / high | 0 | ~4% | HomeStrip + RoomObject (hidden keeps footprint); proposals noted |
| UF-15c (D3) | dd6708e | Sonnet / high | 0 | ~5% | three static fight fixtures; report lost, reviewed from branch |
| FT-5s, FT-5, FT-6, FT-7, FT-8 | c37a157, b73c98a, cce6f8a | Sonnet / high | 1 (limit pause) | ~12% | layout spike + measured table, boardLayout, SceneLayer, tile art/stamps, five-layer board; 186 ui tests |
| UH-3, UH-4, UH-5 | fb6b3e6..885998d | Sonnet / high | 1 (limit pause) | ~12% | lattice readonly + notebook page + seat tabs + drawer overlay; gestures unchanged on phone; 5x5 sockets deferred to UH-A |
| UF-15a, UF-15b, UF-15f (D2) | see git log feat(dev) | Sonnet / high | 1 (limit pause) | ~10% | 26 fixtures + recipes; 3 pending visible todos; hand-merged over D3 |
| UF-14a, UF-14b, UF-14c (D1) | bfd8c69..80220b4 | Sonnet / high (+ medium rebase helper) | 1 (limit pause) | ~10% | 19 trip/wipe/ending fixtures; hand-rebase over D2/D3 delegated | 
| UA-10, UA-11 (D Seam fight) | see git log art(seam-fight) | Codex Sol / high | 0 | ~20% Codex | 36 assets 180 KB; 6 visual retries; floors per the no-baked-light rule; masters uploaded by orchestrator |
| UH-1, UH-2 | 86d7434, 7daa977 | Sonnet / high | 1 (limit pause) | ~12% | Study shell; page budget NOT met (double safe-area inset); 8 proposals/follow-ups in status |
| FT-13, FT-14, FT-15, FT-16, FT-16w | 28b6e19..955f85b | Sonnet / high | 1 (limit pause) | ~15% | spell chip, header, stack 200 px, wiring; 34 tests; 49.6 px cells at 812, 38.2 at 667 |
| UF-4 | be2c0e6 | Opus / high | 0 | ~5% | dev fixture loader (memory backend, go replace), burnt-threshold replay + study-fresh, grey=1; report lost, reviewed from branch |
| UF-2 | b49271d | Opus / high | 0 | ~6% | registry, artMeta, role art:check (both gates), inventory; 26+8+5 tests; proposals accepted (2 MiB single-asset cap, ±4 px ground tolerance) |
| FT-C2 (Pack C follow-ups 1-5) | 189a26f | Sonnet / medium | 0 | ~4% | speed to FxLayer/markers/BeatCard, caption hidden under Readout, Lab `named`, aimed unit anchor; item 6 (jar) not done; autofixer not run |
| UA-13 23 of 24, UA-16 3 of 4 | 88d3b5f, 393b58b (merge 40ddbcf) | Sonnet / medium (processing of Codex Terra medium raws) | 0 | ~14% | Lampwater + transitions processed, 26 masters uploaded; lamp-pool, rain-light owed; Codex H/I returned raws only (no registry) |
| FT-21, FT-22, FT-23 | 66a28ee..09d1758 (merge 16b78f0) | Sonnet / medium | 0 | ~12% | boss/rival header, boss cell, end overlay; 16 tests; Lab ending + rival-boss not screenshotted; EndOverlay `inspection` unused |
| UH-12, UH-13, UH-14 | b0f7832..72f45fd (merge 89f179f) | Sonnet / medium | 0 | ~12% | transition.ts + layer, homecoming page; reload/back/quick not browser-checked; rain-light fallback; fixtures.ts conflict (union) resolved by orchestrator |
| FT-24..FT-27 (Pack E) | 8c5a30c, bd24199 (merge fe2d6d3) | Sonnet / medium | 0 | ~10% | pocket sheet + controller, read-only lattice, fight/field mounts; 20 tests; 343 px lattice (not 351); browser taps/tabs not driven; fixtures.ts union by orchestrator |
| UF-15d, UF-15e (Pack D3) | 1d626c4, 09a4c49 (merge cdebdca) | Sonnet / medium | 0 | ~5% | fight-<id> for all nine districts (real board sizes), lab-play/board/lattices, gallery-glyphs/board/tokens/art; other gallery parts missing |
| UD-1, UD-2, UD-3 (Pack 0) | e64f6ba..a163058 (merge) | Sonnet / medium | 0 | ~11% | theme tests, mark harness + allowlists, DISTRICT_REVIEW_RECIPES x9; zero-art switch missing; one fresh load per fixture |
| UA owed cutouts 7 of 8 | 87f2e82..ac849d4 (merge) | Codex Terra / medium (recipe from Sol probe) | 0 | Codex ~4% | native alpha flag + references on every call worked; rain-light rejected; masters moved to R2 by orchestrator |
| UA-20 Verloren Corner 19 of 19 | 9 commits (merge art/inkQuarter) | Codex Terra / medium | 0 | Codex ~6% | full pack with offline processing in the clone; masters uploaded by orchestrator (19, sha ok); border cooler than palette |
| UA-18 trip scenes 14, UA-15 3 of 6 + door-plate | a7ea10d, 3906fd5 (merge) | Codex Terra raws -> Sonnet / medium | 0 | ~12% | 19 masters in R2 verified; scenes all blue-teal + amber (district distinction weak): playtest question; MASTERS.json union-merged by orchestrator |
| UA-21 Thermae 10 of 14 | 4 commits (merge art/bathhouses) | Codex Terra / medium | 0 | Codex ~6% | floor-b..d and border rejected twice (floor variants as edits of floor-a is the new recipe); bath-steward foe/portrait master name collision fixed |
| UA-23 Klokhof 16 of 16 | 10 commits (merge art/foundry) | Codex Terra / medium | 0 | Codex ~6% | full set incl. floors; one painted bell (tone variants are vector); import script /tmp/import-art.sh (see status) |
| UA-22 Fog Arches 19 of 19 | 21 commits (merge art/bridges) | Codex Terra / medium | 0 | Codex ~6% | span states differ by fracture; real-camera 7x9 review + UD-G3 readability gate still open (sheet has only a manual composite); lighting repeats on spans |
| UE-1, UE-2, UE-3 (Pack A) | f69284d (merge) | Sonnet / medium | 0 | ~16% | drawing table, handover, credits; profile write-through and history-back not browser-checked; autofixer on trimmed copies |
| Floors design (Opus high) | 43e17b4 | Opus / high | 0 | ~25% | docs/art/floors-design.md; 9 floor assets missing |
| UA-24 art Q retry (Codex Terra medium) then processing (Sonnet medium) | 1596238 | Terra medium → Sonnet medium | 0 (Codex gave raws only) | ~5% Codex, ~10% Claude | 15/15 shipped; floors procedural; border/outline have amber spots |
| UE-4, UE-5, UE-6 (Pack B) | merge of build/pack-ueb | Sonnet / medium | 0 | ~4% | dev gate (flow.ts), Lab, Gallery 14 parts; autofixer on trimmed copies; grey filter on district board unchecked |
| UA-21/26 floors (Codex Sol high, orchestrator shipped) | art/floors merge | Sol 6.2 high | 0 | ~7% Codex | 9/9; sharp layout + image-tool grain, no --tile; Codex sandbox has no network so orchestrator ran ship.sh + upload |
| UX-N3 | see git log for UX-N3 | Codex | 0 | — | Shipped A–D selection, outward border rotation and shared/vector fallbacks. Added selection and rendered SVG tests. |
| Credits controls (UE-Z4 follow-up) | `3991fa8` | Sonnet / medium | 1 | — | Keyboard Pause/Resume and scroll, pointer cleanup. Fast gate and both Credits test files passed. Phone and desktop Preview evidence in the close folder. |
| Shared Sheet focus (UE-Z4 follow-up) | `2feb625` | Sonnet / medium | 0 | — | Keyboard focus wraps in the active panel. Phone Set out and desktop household stack restore focus and dismiss correctly. Fast gate and targeted component tests passed. |
| Underjoin map ink (UE-Z2b follow-up) | `db917c2` | Sonnet / medium | 0 | — | Registered the artwork against stair state; first Seam heart adds one fresh marker without adding a node. Kept original golden formatting. Phone first visit, revisit and zero-art fallback checked. Whole-file Svelte autofixer unavailable in parent. |
| Threshold save import (UE-Z4 follow-up) | `42d0f9e` | Sonnet / medium | 1 | — | Rebuilds the live lock room and intro after a successful paste. Invalid paste preserves the session. App regression and phone replay cover stale party and normal Retry. Whole-file Svelte autofixer not run. |
| UE-Z5 | `fffc006` | Parent | 0 | — | Usage inventory below. Keep live aliases and both components. |
| UA-24 Cartographers matte pair | See the Cartographers integration commit | Codex built-in image tool, model unexposed | 0 | — | Player verified the two immutable R2 objects by SHA-256. Integrated the WebPs, silhouettes, sidecars and master records. Both figures rendered in colour and greyscale at phone size in room 4. [Evidence](ux-districts-evidence/cartographers-matte-room4.md) |
| UE-Z4 review fixes | Worker tip `f525711a`, integrated with this record | Claude Sonnet 5.5 / medium | 1 | — | Reduced-motion flare, single result status, contrast and lazy-load recovery. Worker fast gate passed. Parent ran 20 targeted tests and checked the fight results, text and standard Lab/Gallery loads at phone size. [Evidence](ux-program-evidence/close/ux-z4-fixes-phone.md) |
| FT-19 and UT-6 fixture fixes | Worker tip `751ba4f5`, integrated with this record | Claude Sonnet 5.5 / medium | 1 | — | Gold Bolt first-time fixture and real Threshold intro SSR check. Parent adjusted readiness for ordinary step overrides and replayed the default and override, Threshold Enter, live speed taps and occupied jar at phone size. [Evidence](ux-program-evidence/close/ux-ft-ut-fixtures-phone.md) |
| UH-V home menu | Worker tip `3780d637`, integrated with this record | Claude Sonnet 5.5 / medium | 0 | — | Mounts the shared menu outside the positioned home headers. Parent verified desktop and phone dismissal and focus return. Whole-file autofixer passed for HomeStrip. [Evidence](ux-program-evidence/close/ux-home-menu-fix.md) |
| Device review 2 fixture follow-up | Integrated with this record | Codex parent | 0 | Codex ~10% | Added the missing review fixtures and captured all nine heroes and the 360×780 Fight overlays. The Postmaster's room count still clips. Fast gate passed with four workers (491 files, 9,310 passed, 14 todos). [Evidence](ux-program-evidence/device-review-2/dr3-fixture-preview.md) |
| UA-P production binary handoff and flagged art preflight | `86cd8a9` (tested) | Codex parent | 0 | — | Clean clone, art checker, production build, 39 targeted tests. All 254 WebPs matched the build, 2,647,256 shipped bytes, all scopes within budget. The district phone pass and installed check remain open. [Evidence](ux-districts-evidence/production-art-preflight.md) |

The 2026-11-26 plan reviews, retired pack briefs and 2026-11-29 retrospective are available in Git at `42d0f9e:docs/plans/`.

UA-P's production clean-checkout check passed at `86cd8a9`. The remaining phone and installed-offline passes use the integrated production assets.

## Usage readings

| Time | Claude 5h / week | Codex 5h / week | Action |
|---|---|---|---|
| 2026-11-26 start | 1% / 19% | 3% / 61% | wave 0 spawn |
| 22:48 | 93% / 27% | 92% / 75% | throttled; B1 merged |
| 23:17 | 0% / 27% | 0% / 75% | windows reset; spawned UA floors + UA-C party (Codex), UF-A (Claude), resumed UF-B |
| 2026-11-28 16:40 | 1% / 54% | 0% / 0% | resumed; spawned Codex H, I (Terra medium), Sonnet FT-C2 |
| 2026-11-28 ~18:10 | 65% / 59% | 24% / 4% | Sol probe done (recipe in art briefs §0); D3 merged; spawned UD Pack 0, Codex owed-cutouts retry |
| 2026-11-28 18:25 | 81% / 61% | 83% / 13% | both tools Narrow: no new packs until reset (Claude 21:29, Codex 21:40 Belgrade); art M, N, P, trip scenes, owed cutouts merged |
| 2026-11-29 14:50 | 17% / 68% | 5% / 18% | resumed; UE Pack A merged (check:fast green on main); Codex art Q retry gave raws only, Claude processing pack running |
| 2026-11-30 18:09 Belgrade | 0% / 83% | 1% / 17% | started UE-Z2b and UE-Z2c; player set this session's Claude weekly threshold to 97% |
| 2026-11-30 18:21 Belgrade | 10% / 83% | 7% / 18% | both phone runs awaiting Preview approval; initial UE-Z4 findings received and full gate started |
| 2026-11-30 19:40 Belgrade | 33% / 85% | 92% / 32% | player requested wrap; finished the Threshold phone replay and retained the current batch locally |
| 2026-12-02 07:10 Belgrade | 0% / — | 1% / — | used five-hour readings only at the player's request. Started the two UE-Z4 Sonnet medium review packs and approved parent Preview opened on dev. |
| 2026-12-02 review reports | 8% / — | 14% / — | both review packs reported, with no returns. Each ran the fast gate on the same app code and passed 482 files and 9,245 tests. The two reports list partial coverage and remaining autofixer work. |
| 2026-12-03 fixture follow-up start | 88% / 16% | 2% / 0% | Codex handled the unblocked fixture and browser work. |
| 2026-12-03 fixture follow-up verification | 88% / 16% | 12% / 2% | Fixture and phone checks complete. |

The combined local fast gate passed at session close (481 files, 9,239 tests, 17 todos). Deployment and the full gate on final code remain open.

## Legacy usage audit (UE-Z5)

Inventory at `dbbdbdc`. Counts are literal `var()` references and files containing them under `src`, `tests` and `index.html`. The spacing tokens also appear as names in the Gallery token inventory. Every token has active references, so retain all of them for this close.

| Token | References | Files |
|---|---:|---:|
| `--parchment` | 336 | 130 |
| `--parchment-dark` | 75 | 56 |
| `--parchment-deep` | 17 | 14 |
| `--ink` | 431 | 163 |
| `--ink-soft` | 253 | 119 |
| `--ink-faint` | 55 | 31 |
| `--line` | 110 | 70 |
| `--accent` | 31 | 14 |
| `--lamp` | 49 | 25 |
| `--night` | 5 | 5 |
| `--wall` | 2 | 2 |
| `--wood` | 13 | 8 |
| `--wood-dark` | 15 | 9 |
| `--wood-deep` | 12 | 7 |
| `--hand` | 31 | 22 |
| `--mono` | 53 | 39 |
| `--space-1` | 168 | 63 |
| `--space-2` | 311 | 107 |
| `--space-3` | 133 | 63 |
| `--space-4` | 21 | 13 |
| `--space-5` | 1 | 1 |

`Button.svelte` has 21 importers. Retain it for Study, Bench, Gallery, TripPage, Lab, WelcomeSheet, GlyphSheet, ApprenticeFull, FairCopySheet, HouseholdShelf, ArgPicker, RevisionEditor, GlyphProfiler, EndOverlay, WriteSheet, LabInvention, LabKits, PocketSheet, CopySheet, LabLineup and DoorLine.

`BackLink.svelte` is still imported by `BeingRewritten.svelte`. Retain it for that screen.

## Close build measurements (UE-Z1)

Local production build at `dbbdbdc` passed. `pnpm art:check` accepted 254 shipped files. All nine district scopes were within 1.5 MB each. The map scope, including its Underjoin ink patch, was 0.315 MB of 0.800 MB. Shared and home art used 1.070 MB of 4.500 MB. Total shipped art used 2.655 MB of 15.000 MB.

Workbox reported 185 precache entries and 4,968.29 KiB. The generated service worker lists every emitted WebP (154) and WOFF2 (4). The bundle contains 100 inline WebP references. Vite warned that the `TrickBanner` chunk is 1,425.48 kB minified (562.73 kB gzip). Installed offline reload remains open.

`pnpm check` at `dbbdbdc` passed type checks, lint and art validation. Vitest completed in 666.57 s with 9,868 passing, 6 skipped, 17 todos and 9 failures (timeouts only). The timeouts occurred in `bathhouse-rooms12-play`, `bridges-calibration`, `bridges-rooms34-play`, `calibration-tables`, `canal-rooms-play`, `household-sweep` (D and D+S), `ink-rooms34-play` and `seam-rooms-play`. A rerun with `--maxWorkers=1 --testTimeout=400000` passed in 175.32 s (10 passed across those same eight files, including all nine timeout cases and the other matching canal test).
