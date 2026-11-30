# UE-Z4 code review (UX program close)

Base: `235d837a` (pre-program, last commit before the UX build program landed) → `dbbdbdc5`. Branch `build/ue-z4`. Read-only review: no production code changed, no sims, no browser runs (those stay with UE-Z2b/c). Findings are from reading the diff; none were reproduced in a browser.

## Coverage

| Subsystem | Status |
|---|---|
| `src/app` presentation (App shell, flow, transition, prefs, shell, instance, tripUx, endSummary, homecoming, battle/playback session) | **Reviewed** |
| UE ending (Credits, Handover), shell column, OrientationHint, TransitionLayer, dev gate | **Reviewed** (Gallery/Lab only via `resolveScreen`) |
| Common a11y sweep (grep over all 169 changed `.svelte`: outline removal, svelte-ignore, non-button click handlers, positive tabindex, zoom lock) | **Reviewed**, clean apart from the notes below |
| UF tokens / common components | **Pending** (tokens CSS, `Sheet`, `MenuSheet`, `AppHeader` not read) |
| FT board / battle components (`EndOverlay`, `LogSheet`, `BattleBoard` beyond focus styles) | **Pending** |
| UH Study / lattice | **Pending** |
| UT Map / trip screens (`Map`, `Threshold`, `Crossroads`, `Loot`, `Wiped` beyond `markNavigation` wiring) | **Pending** (`tripUx.ts` logic reviewed) |
| UD districts (`src/ui/districts/*`) | **Pending** |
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

## Pending list (for a follow-up pass)

UF tokens + common; FT board/battle (`EndOverlay`, `LogSheet`, `RivalSheet`, `SpellSheet`, step markers); UH Study and lattice; UT Map/Threshold/Crossroads/Loot/Wiped screens; UD districts; Gallery/Lab screens.
