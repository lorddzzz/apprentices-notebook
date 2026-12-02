# UE-Z4 home follow-up (static review)

Base `453683db` on `build/ue-z4-home`. Read-only: no production files, plan, other evidence or browser touched. Nothing here was reproduced at runtime. Boundaries: the [code review](ue-z4-code-review.md) and [routes review](ue-z4-routes-review.md) coverage lists.

## Files covered

- `src/ui/theme.css`, lines 1-60 and 195-362: tokens, motion, legacy aliases, dark block. Contrast computed from token hex values (below). Lines 60-195 (hue and material tokens) not read.
- Common: `Sheet.svelte` (1-140, current with the focus/stack fix `2feb625`), `MenuSheet.svelte` (whole), `BeingRewritten.svelte`.
- Study/lattice: `AtticHeader.svelte`, `LatticeEditor.svelte` (225-300 plus handler grep), `drag.svelte.ts` (40-141), `RuneShelf.svelte` (72-95), `MethodRow.svelte`.
- Trip/home: `HomecomingFirsts.svelte`, `TransitionLayer.svelte`, `PocketSheet.svelte` (header only), `transition.ts` (55-135).
- Also `App.svelte`, `SeamMargin.svelte`, `EndOverlay.svelte` (props and markup), `TileLayer.svelte` (flare), `Caption.svelte`.
- Not read: `RivalSheet`/`SpellSheet`/step layers/`UnitFigure` beyond one CSS spot, per-district rendering, Lab/Gallery internals, the rest of `LatticeEditor`, `GlyphSheet`/`FairCopySheet`/`HouseholdShelf`, `components/trip/*` beyond the grep, `CityScene`.

## Findings

| # | Sev | Where | Finding |
|---|---|---|---|
| 1 | Low | `RivalSheet.svelte:95,114` | `.hp` and `.charges` (11px mono, informational) use `--ink-faint`, about 2.6:1 on paper. They are also below `--type-xs` (12px). Use `--ink-soft` (6.8:1). |
| 2 | Low | `Codex.svelte` `.empty` and `.blank`, `SeatCard.svelte:147` | `--ink-faint` text, about 2.5-2.6:1. The `SeamMargin` `.mark` use (`:51`) is decorative `???` and is fine. |
| 3 | Low | `theme.css:55` `--city-stone-light` | 2.47:1 on `--city-night`. It is only a swatch in `TokensPage`; I found no text use in `src/ui`. Do not use it for text. |
| 4 | Low | `LatticeEditor.svelte:255-262` | The seat bar is `role="tablist"` with `role="tab"` buttons, but there are no `aria-controls`/tabpanel and no arrow-key roving. Plain buttons with `aria-pressed` would fit better. Not verified with a screen reader. |
| 5 | Low | `App.svelte:81-87` | The lazy `{#await import(Gallery/Lab)}` has no `{:catch}`. A failed chunk (offline, first visit) renders a blank screen. Lab stays in release builds. |
| 6 | Info | `EndOverlay.svelte:23,28` | The `inspection` prop is still destructured away. This is the same as finding 8 in the code review: unchanged and open. |
| 7 | Info | `MenuSheet.svelte:80` | `loadPasted` also clears on success only (see dispositions). |

No leaked listener or timer in `drag.svelte.ts`, `RuneShelf`, `HomecomingFirsts` or `TransitionLayer` (each cleans up on destroy or effect teardown). `HomecomingFirsts` hides unrevealed lines with `aria-hidden`, and reduced motion shows all lines.

## Dispositions

- **Stale navigation (code review 4).** Confirmed as written. `markNavigation` is called before `go`/`game.*` at `Study.svelte:317`, `Cleared:67`, `Wiped:67`, `Crossroads:80`. `takeNavigation` drops it after 1500 ms (`transition.ts:75-83`), and `observe` also requires `from`/`to` to match (`:122-123`). So a refused `go` can only mis-fire on the identical pair within 1.5 s, for example hardware Back/Forward. The effect is a cosmetic plate, never a route change. **Accepted, low.** Optional hardening: clear the intent on `hashchange` or after a microtask when the screen did not change. File as a small follow-up; no fix needed for release.
- **Retained paste text (routes review 3).** Confirmed. `pasted` (`MenuSheet.svelte:35`) is cleared only on a successful import (`:77`). `close()` (`:53-56`) and the Back button reset `view` but not `pasted`. After Cancel or a failed import, reopening Paste save shows the old text. The text is the user's own save, held in memory only until reload. It does not leak. It can be mistaken for a fresh field, and the "Replace my save" action then replaces the notebook. **Low, small fix**: in the existing open effect (`:39-41`) set `pasted = ''` and `copyText = ''`. Follow-up; a failed import keeping its text while the sheet stays open is reasonable.
- **Reduced-motion flare (code review 10).** Still open. `TileLayer.svelte:266` is unchanged, with a fixed 320 ms scale-fade and no reduced-motion or `--dur-quick` use. Low. Suggested: use `calc(var(--dur-quick) * 1.28)` or the reduced guard.
- **Live captions (code review 5).** Still open. `Caption.svelte:12` is unchanged (`role="status" aria-live="polite"`). Needs a screen-reader or browser check; no static fix is certain.
- **EndOverlay semantics/masking (code review 8-9).** Still open. `role="dialog"` with no `aria-modal` and no focus move (`:40-41`); `inspection` is unused. Low. Pick the mask or drop the prop; use `role="status"` or `region`.
- **Already fixed and not re-opened.** Credits keyboard (`3991fa8`), Sheet focus/stack (`2feb625`), Threshold import (`42d0f9ec`). I confirmed in `Sheet.svelte:30-70` that the stack, Tab trap and focus restore are present. A MenuSheet view switch removes the focused button, so focus drops to the panel (`tabindex=-1`); the trap handles that case.

## Contrast (computed from token hex)

`--ink-soft` on paper 6.84, on `--home-paper-deep` 4.9. `--accent` on paper 6.18. `--city-ink` on night 11.2, `--city-rain` 7.4. `--vent` on paper 5.18. `--ink-faint` 2.5-2.6 on paper and paper-dark (below 4.5 for text, fine for borders).

## Svelte autofixer

Remote MCP server, code passed inline.
- **Whole file, no issues:** `BeingRewritten`, `MethodRow`, `SeamMargin`.
- **Abridged only (not whole file):** `AtticHeader` (no issues), `App` (suggestion only: `go()` inside `$effect`; it is the router redirect and does not write `$state` here, so ignore).
- **Not run, tool gap:** `LatticeEditor` (942 lines), `Credits`, `Sheet`, `Map`, `Threshold`, `RivalSheet`, `EndOverlay`, `WriteSheet`, `RuneGlyph`, `DistrictNode`, `PagesSlot`, `StairSlot`, `Combat`, `Handover`, `BossHeader`. No CLI autofixer exists in the repo (`node_modules` had no Svelte MCP package), so each file must be pasted whole. Owed to a session that can pass full files.

## Claims needing a browser

1. Findings 1-3: contrast on the painted paper (the art can raise or lower the real ratio).
2. Finding 4 and the Caption: screen-reader behaviour.
3. Paste text retained after Cancel and after a failed import, and that a fix keeps a failed import's text.
4. Stale plate on hardware Back/Forward within 1.5 s of a refused door.
5. Finding 5: a failed Gallery/Lab chunk load offline.
6. Italic small-hand fit in `RivalSheet`, `BossHeader` and `RuneGlyph` (already owed to the phone pass per `1217228d`).
