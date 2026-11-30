# UE-Z4 routes review (base fffc006, pre-UX 235d837a)

The worker reviewed the diff. Browser follow-up below used Tandem Preview with a memory-backed dev fixture. No sims ran as part of the review.

## Findings

1. **Medium, input/persistence.** Every AppHeader now carries MenuSheet (`src/ui/components/common/AppHeader.svelte:100`, `MenuSheet.svelte:75-90`), so Paste save and Start a new notebook are reachable mid-trip, in the doorway, in Threshold and in the Loot, Crossroads and Cleared screens. Before, they were Study-only. `game.importText` (`src/app/game.svelte.ts:267`) drops the battle but never calls `threshold.leave()`. A paste on `Threshold.svelte` can leave a stale `threshold.session` and `enteredKey` for the old profile. Unverified at runtime.
2. **Low, accessibility/route.** The "Read the notebook" links are gone from `Loot.svelte` and `Crossroads.svelte`. The Codex is now reachable only through the pocket sheet. Cleared and Wiped never had the link. This is probably intended (FT-27), but it needs a UX owner's confirmation.
3. **Low, input.** `Wiped.svelte` footer puts Home (the old quiet action) first and Read the trip second. The testids are unchanged, but the visual primary changed. `MenuSheet` keeps `pasted` text after close.
4. **Low, route.** `Lab.svelte:233` hides the Gallery link when `!devTools`, but `/gallery` stays routable. Only the Lab link and the menu entry are gated.

## Checked, no regression found
Crossroads push and home wiring (`CrossroadsChoices`, `CrossroadsActions`). Threshold intro keyed by room, so Retry stays entered. Map ink crops are `aria-hidden` with pointer-events off. Pocket controllers dispose on unmount.

## Orchestrator follow-up

- Reproduced finding 1. Open `threshold-canals`, enter the room, and paste a synthetic v9 save based on `seam-returned.json` with the canals heard but still barred and only Pell slotted. The app showed “Save loaded” and kept Joost in the battle. Retry rebuilt the room with Pell alone.
- Retested after `1522d1c` and `e9823e3`. At 375 × 812, invalid JSON showed “Not a valid save,” left Paste save open, and kept the entered room with Joost. The valid Pell-only save closed the sheet and returned to the canal lock intro. Enter opened a room with Pell alone. Retry kept it entered with Pell alone. [Post-import intro](ue-threshold-import-intro-phone.png)
- Findings 2 and 3 match the trip plan's UT-9 and UT-10 decisions. The pocket replaces the Codex fallback on the trip headers, and Home is primary on Wiped. The retained paste field after cancel is a separate low-priority input concern.
- The Gallery guard was checked against the deployed build. Direct `#/gallery` returned to Study. Explicit `?dev` opened Gallery with an empty fixture index and its explanatory line. [Release verification](z2-main-preview.md)

## Not read
Components under `components/trip`, `pocket`, `home`, `gallery`, `study`, `districts/*`, tests, `ThresholdIntro`, `PocketSheet` focus handling, and any contrast or rendering checks.

## Gate
pnpm check:fast passed: 481 files, 9236 tests, exit 0. No sims.
