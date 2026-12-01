# UE-Z4 code review (UX program close)

Base: `235d837a` (pre-program, last commit before the UX build program landed) → `dbbdbdc5`. Branch `build/ue-z4`. Read-only review: no production code changed, no sims, no browser runs (those stay with UE-Z2b/c). Findings are from reading the diff; none were reproduced in a browser.

On main, `3991fa8` addresses Credits findings 1–3 and `2feb625` addresses Sheet findings 6–7. Browser coverage and remaining input gaps are recorded in the [Credits check](ue-credits-pause.md) and [Sheet check](ue-sheet-focus.md). The [routes follow-up](ue-z4-routes-review.md) adds coverage of the trip screens. The findings below describe the reviewed build.

## Coverage

| Subsystem | Status |
|---|---|
| `src/app` presentation (App shell, flow, transition, prefs, shell, instance, tripUx, endSummary, homecoming, battle/playback session) | **Reviewed** |
| UE ending (Credits, Handover), shell column, OrientationHint, TransitionLayer, dev gate | **Reviewed** (Gallery/Lab only via `resolveScreen`) |
| Common a11y sweep (grep over all 169 changed `.svelte`: outline removal, svelte-ignore, non-button click handlers, positive tabindex, zoom lock) | **Reviewed**, clean apart from the notes below |
| UF tokens / common components | **Reviewed** in pass 2: `Sheet`, `MenuSheet`, `AppHeader` read; `theme.css` motion block and reduced-motion coverage grepped (the 239-line diff was not read line by line) |
| FT board / battle components | **Reviewed** in pass 2: `EndOverlay`, `LogSheet`, `BattleView` end wiring, `TileLayer`. `RivalSheet`, `SpellSheet`, step layers, `UnitFigure` not read |
| UH Study / lattice | **Pending** |
| UT Map / trip screens (`Map`, `Threshold`, `Crossroads`, `Loot`, `Wiped` beyond `markNavigation` wiring) | **Pending** (`tripUx.ts` logic reviewed) |
| UD districts (`src/ui/districts/*`) | **Partly reviewed** in pass 2: reduced-motion guard grep across all district keyframes only; no per-district rendering read |
| Gallery / Lab screens and `galleryDistricts` | **Pending** |

## Findings

No blocking route, state or persistence bug found in the reviewed scope.

### Important

1. **Credits roll has no non-pointer pause or stop** — `src/ui/screens/Credits.svelte:97-104,111-119`. The 50 s auto-scroll pauses only by a tap on a `role="presentation"` scroller. There is no pause button and no keyboard path, and the scroller has no `tabindex`. Skip does exist (`:146`), so the roll is escapable, but a keyboard or switch user cannot pause it (WCAG 2.2.2 expects a mechanism for auto-moving content longer than 5 s). The reduced-motion list also depends on the browser making scrollers focusable. Suggest a "Pause" ActionButton beside Skip that toggles `paused`, plus `tabindex="0"` and a label on the window.

### Minor

2. **`touching` can stick after a mouse release outside the window** — `Credits.svelte:79-86,110-113`. `release` is bound to `pointerup` on the element and there is no pointer capture or `pointerleave` handler. A mouse press inside followed by a release outside never clears `touching`, so the roll stays held until the next press. Touch is unaffected (implicit capture). This matters on the desktop column, where mouse input is plausible. Fix: `setPointerCapture` in `press`, or reset on `pointerleave`.
3. **Tap on "Back to the study" also toggles pause** — `Credits.svelte:140-142` sits inside the window, so its `pointerup` runs `release`. It is harmless today because the screen unmounts, but it is brittle.
4. **Stale navigation signal** — `src/app/transition.ts:70-83`. `markNavigation` is valid for 1500 ms and consumed only on a screen change. If a handler marks and the navigation is refused (denied `go`), a different path to the same `from→to` pair within 1.5 s (for example the hardware Back/Forward button) would play a plate. The window is small and the effect cosmetic; a `hashchange`-based clear would close it.
5. **Live-region chatter during playback** — `src/ui/components/battle/Caption.svelte:12` is `role="status" aria-live="polite"`, and `BattleSession.caption` (`src/app/battle.svelte.ts:183-186`) now takes `readout.text` on every playback step. At speed ×2 or ×3 a screen reader queues one announcement per step. Not tested with a screen reader. Consider announcing the step text only at rest, or mirroring only the final line.

### Verified OK (no action)

- Dev gate: `resolveScreen` falls through to normal trip/wipe resolution for a denied `gallery` (`src/app/flow.ts:110-115`); the Lab and Codex stay open in release. `?dev` is read from `location.search`, which survives the hash router.
- Fixture sessions use `memoryBackend()` only under `import.meta.env.DEV`, so the real save is not touched (`src/app/instance.ts`).
- Prefs: stored under their own key, never the save; unreadable or blocked storage falls back to `normal` (`src/app/prefs.svelte.ts`, `prefs.ts`).
- Credits "seen" fires once via `seenOnce` on end, Skip or unmount; Handover writes only on closing the last page and a replay writes nothing (`Handover.svelte:25-42`).
- `outline: none` appears only on `.act:focus` (with a `:focus-visible` replacement) and on SVG `.hit` (with `:focus-visible`): `ActionBar.svelte:179`, `BattleBoard.svelte:337`. One `svelte-ignore`, justified (`GlyphProfiler.svelte:96`).
- The shell column avoids `transform`/`contain` on purpose, so the `position: fixed` drag ghost is not re-parented (`App.svelte` style comment).

## Pass 2 findings (UF/common, FT battle, UD)

### Important

6. **`Sheet` declares `aria-modal="true"` but manages no focus** — `src/ui/components/common/Sheet.svelte:57-63`. Nothing moves focus into the dialog, traps Tab, or restores focus to the trigger on close (a repo-wide grep finds no `.focus()` outside `DrawingEditor.svelte:36`). Keyboard and screen-reader users stay on the page behind the scrim, and `aria-modal` hides that page from AT while focus sits in it. About 20 screens mount a Sheet, so a fix in the one component covers them all. Phone touch use is unaffected.
7. **Escape closes every open Sheet** — `Sheet.svelte:50` is a window-level `keydown` guarded only by its own `open`. `HouseholdShelf.svelte:75,98–121` opens an apprentice detail Sheet while the household Sheet remains open. Both listeners handle the same Escape. Only the active modal should close, and its trigger in the household Sheet should regain focus. Confirm with the household flow in Preview.

### Minor

8. **`EndOverlay` takes `inspection` but never uses it** — `EndOverlay.svelte:23,28` (destructured away), passed from `BattleView.svelte:231` and `Combat.svelte:24`. The doc comment says the overlay obeys the RV-8 witnessed mask, and nothing masks `summary.decided` or `firsts`. Today the names come from the just-finished fight so a leak is unlikely, but the contract is dead code. Either apply the mask or drop the prop.
9. **`EndOverlay` is `role="dialog"` with no focus move and no `aria-modal`** — `EndOverlay.svelte:44-50`. It is an inline panel replacing the action stack, so `role="region"` or `status` with an announcement of the result would fit better. A screen-reader user gets no cue that the fight ended. It also still imports the legacy `Button` (`:14`), which is UE-Z5's audit.
10. **Fixed-duration, unguarded animation** — `src/ui/components/board/TileLayer.svelte:266` (`flare 320ms`). It is the only keyframe file under districts, board, battle or home with no reduced-motion or `--dur-*` reference, so it ignores both the Quick pref and reduced motion. It is a short scale-and-fade.

### Verified OK

- `MenuSheet`: always resets to the list on open; clipboard failure falls back to a select-by-hand view; `resetAll` clears the save, routes, then reloads (`MenuSheet.svelte:56-90`). The Gallery entry uses the same dev predicate as `resolveScreen`.
- `Sheet` swipe starts only on the grip, ignores buttons, uses pointer capture, and has a reduced-motion fade.
- Every other district and board animation file references reduced motion, `--dur-*` or prefs.

## Pending list (for a follow-up pass)

`theme.css` line-by-line (contrast of the new tokens, safe areas); FT `RivalSheet`, `SpellSheet`, step layers, `UnitFigure`; UD per-district rendering. UH Study/lattice, UT Map/trip screens and Lab/Gallery belong to the other reviewer.
