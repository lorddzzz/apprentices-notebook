# UE-Z4 combat follow-up (static review)

Base `453683db`, branch `build/ue-z4-combat`. Read-only: no production, plan or other evidence file changed; no browser, no sims. Findings come from reading current code. Extends [code review](ue-z4-code-review.md) and [routes review](ue-z4-routes-review.md).

## Files covered

- Battle: `EndOverlay`, `Caption`, `TrickBanner`, `Readout`/`BeatCard`/`LogLine` (grep only: aria and font tokens), `BattleView` end/caption wiring (`:193-232`), `battle.svelte.ts` caption getters (`:125-190`), `endSummary.ts`.
- Board: `TileLayer` style block and flame markup.
- Pocket: `PocketSheet` tabs and lattice pane (`:66-110`), `PocketButton` (grep).
- Districts: all families grepped (`bathhouses bridges canals cartographers foundry inkQuarter lowerSeam seam inkedPage cards`) for click handlers on non-buttons, `svelte-ignore`, `tabindex`, `outline: none`, and keyframes without reduced-motion/`--dur-*`. No per-district rendering read.
- Screens: `Lab.svelte` (whole), `Gallery.svelte` (lines 1-330 read), `galleryDistricts.ts` (whole).
- Not read: Gallery 331-607, `RivalSheet`, `SpellSheet`, step layers, `UnitFigure`, `Study`/lattice internals, trip/home internals, contrast and rendering.

## Dispositions of the carried findings

| Item | Disposition against current code |
|---|---|
| EndOverlay `inspection` unused (code review 8) | **Confirmed, still open, Minor.** `EndOverlay.svelte:23` declares it and `:26` drops it; `BattleView.svelte:231` and `Combat.svelte:24,52` still pass it. `endSummary.ts:37-52` builds `firsts`/`decided` from the fight's own log, so no leak path today. Drop the prop or apply the mask. |
| EndOverlay semantics (9) | **Confirmed, Minor.** `EndOverlay.svelte:40-41` is `role="dialog"` with no `aria-modal`, no focus move. It is inline and replaces the stack (`BattleView.svelte:223-233`), so `region`/`status` plus a result announcement fits. Still imports legacy `Button` (`:13`). Browser/AT needed for the announcement claim. |
| Live caption chatter (5) | **Partly stale.** `BattleView.svelte:194-198` mounts `Caption` (the only `aria-live` region, `Caption.svelte:12`) only when not busy. During playback `Readout` shows and has no live region. So the one-announcement-per-step claim no longer holds. New risk, Minor: the region is created fresh with its text each time it mounts, which many screen readers do not announce, and playback itself is silent to AT. Needs a browser with a screen reader. |
| TileLayer flare (10) | **Confirmed, Minor.** `TileLayer.svelte:263-277`: `.flames` runs `flare 320ms` with no media query and no `--dur-*`. It ignores both the OS setting and the Quick pref. Fix: `animation-duration: calc(var(--dur-quick) * 0.8)` plus a `prefers-reduced-motion` none (`MarksLayer.svelte:61` is the pattern). |

## New findings

1. **Low, a11y: pocket tabs are half a tab pattern.** `PocketSheet.svelte:70-82` has `role="tablist"`/`role="tab"`/`aria-selected` but no `role="tabpanel"`, no `aria-controls`, no arrow-key movement, and no roving tabindex. Either complete it or use plain buttons with `aria-pressed`.
2. **Low, route: unknown Gallery `part`.** `Gallery.svelte:72` takes any `part` string, so a bad value renders an empty body with no chip marked current. Fall back to `glyphs`.
3. **Low, correctness: stale fixture index.** `Gallery.svelte:80-82` has no cancel guard, so a fast leave and return can set rows late. Cosmetic, dev-only.
4. **Nit, tokens:** `Lab.svelte:325` hardcodes `font: 15px Georgia, serif`; `TrickBanner.svelte:45,72` and `EndOverlay.svelte:92-103` use px sizes where `Caption` and `BeatCard` use `--type-*`. Lab still uses legacy `Button` (`:23`, 8 uses), and Gallery too (`:41`), which is UE-Z5's audit.
5. **Nit, a11y:** `Lab.svelte:233-235` duplicates the `devTools` guard already at `:225`. Merge the two blocks. Not a bug.

Districts: no handler, focus or reduced-motion findings; every keyframe file references motion, `--dur-*` or prefs. `galleryDistricts.ts`: pure, no findings.

## Autofixer

- `EndOverlay` and `Caption`: svelte-autofixer, no issues or suggestions. **Caveat:** I passed the full script and markup but abbreviated CSS, so the style block was not checked.
- **Tool gaps:** `Lab`, `Gallery`, `TrickBanner`, `BeatCard`, `LatticeEditor`, `AtticHeader`, `App` and the four recent UI fixes were **not** run. Pasting those whole files exceeded the budget. They remain open for UE-Z4's autofixer requirement.

## Claims needing a browser

- EndOverlay announcement and focus behaviour with VoiceOver at fight end.
- Whether `Caption` is announced on remount, and whether playback is silent.
- Flare under OS reduced motion and the Quick pref.
- Pocket tab keyboard behaviour; Gallery unknown-part rendering.
