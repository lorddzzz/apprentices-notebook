# UX/UI feedback 2026-12-19 · plan

Source: [feedback notes](../feedback/ux-ui-2026-12-19.md) (items 1–11). Design round: 2026-12-19, DESIGN §11. Roadmap: BL-135. Task prefix `UF`.

State: Built 2026-12-20 (all packs merged, full gate green; code review and device pass pending)

Scope: fix the eleven items from the player's two feedback batches. Rules, content and balance stay frozen (BL-135). Run it with `implement` at plan size: `ux-feedback-1219-status.md`, `ux-feedback-1219-log.md`, briefs in `ux-feedback-1219-briefs.md`.

## 1. Settled rules (design round 2026-12-19, all defaults taken)

| # | Item | Decision |
|---|---|---|
| 1 | Party tab glow | Glow or overlay uses the tab's own box (inset 0, same radius). Check the active and inactive tabs and the "+" tab |
| 2, 5 | Lattice panel edges | One minimal fade band, the same on all four edges, in **every** lattice panel (Study, Pocket notebook, any other). The grid may run under the toolbar buttons. No dead strip on any edge |
| 3 | Rune tiles in the drawer | **Token on paper, stamped count:** the token sits fully inside a squarer paper tile with even padding. The count is a small ink stamp in the corner, overlapping the edge, so it takes no height. The kind/shape ring stays on the token |
| 4 | Member badges | One shared **MemberBadge**: round crop of the existing portrait (`portraits/shared/<id>`) with a thin rim in the member's hue. It replaces letter badges **only where letters show today**. Log lines, turn order and pop-ups are unchanged. On the board, units keep their figures |
| 6 | Telling spells apart | **Sigil + effect line**, no names. Sigil: first rune in a ring with up to three **code-drawn** effect pips. Line: one computed summary ("2 dmg · push 1 ↓"). One shared spell card in the Crossroads strip, the battle spell picker, the Pocket notebook and the Study chain bar |
| 7 | Find screen | Shorter option cards (tighter padding, art beside text at a lower height, NEW tag on the border). Small height savings elsewhere, so options and the party table fit at 375×812 without scrolling. Trim the strip under the Take bar to the safe-area inset |
| 8 | Battle board fit | Fit the whole battle area (message line to End turn row), running under floating controls like "Next round". The whole map is always visible: no scroll, no zoom. The scene art fills the sides. Reclaim the band under End turn |
| 9 | Turning tile | The status line names the tile and what it does ("C2: turning tile, turns a unit 90° clockwise"). Art: a **worn brass turntable set into the floor** with an engraved curved arrow, painted like the other pieces |
| 10 | Long chains | **Ink trail + live number:** a thin ink line draws from tile to tile as the chain plays. Only the current step has a number; the last ~3 fade. "Step n of N" stays. The compound notice ("Compound: Stain") goes **in the message line**, not over the board, and the duplicate Skip goes. **Redefines** ux-polish §0 "a numbered marker per step" |
| 11 | Room briefing | Shorter banner, tighter objective card, no dead band under Enter, map preview scaled to fit the remaining height so tall maps show whole |

## 2. Proposals (the plan's own calls; *tune by playing*)

- **P-a Effect line content.** Up to three effects, ordered damage, push/pull, burn/stain/states, shield/heal, other. Totals are summed over the chain (all branches), with the source's direction arrow at the end. Over three effects: "+1 more". The picker sheet keeps `describeSpell` ("Bolt → Ink → Strike") as a second line. The Crossroads strip shows the effect line only.
- **P-b The summary is static.** It is read from the compiled spell and rune data (no simulation, no board), so it is the same everywhere and testable. Effects that depend on the board ("if it hits oil") are shown as their base effect.
- **P-c Pip marks** reuse the board's tactical vocabulary where one exists (damage, shield, push arrow), so the sigil teaches the board and vice versa.
- **P-d Trail look.** The trail is the overlay's ink colour at ~60 % with a dark under-stroke so it reads in greyscale. Older segments thin and fade with age but stay until the chain ends. The live number sits on the current tile in the existing StepMarker style.
- **P-e Turntable art.** One painted asset, mirrored for the other turn direction (the arrow must read correctly mirrored). One set for every district, like the painted field states.
- **P-f Badge fallback.** A member with no portrait gets a plain hue-rimmed circle with the token shape inside and no letter. Today all apprentices have portraits.

## 3. Current code and risks (checked 2026-12-19)

- Letter badges come from `common/ApprenticeToken.svelte`, used in 15 files: `LatticeEditor` tabs (line ~292), `TripStrip`, `PartyStrip`, `CodexHousehold`, `HouseholdShelf`, `LootMark`, lab (`LabKits`, `Palette`, `LabLineup`), recruits (`WelcomeSheet`, `RecruitCard`), `bench/SubjectSwatches`, `UnitFigure` (board fallback: leave it), Gallery. `BadgeLayer` ghosts draw the token letter as text. Portrait chips already exist: `common/paper/PortraitChip.svelte` over `study/ApprenticePortrait.svelte`.
- Spells: `TripStrip` shows `RuneGlyph(source, dir)` + `Pips`. `battle/SpellSheet` shows the glyph + `describeSpell` (`engine/lattice.ts:748`, rune names only). Nothing computes effects yet. **Riskiest unknown: whether a static effect summary can be read from the compiled spell cleanly for every rune kind** (compounds, invented runes, branches). UF-6a settles it first, with tests.
- Chain playback: `board/StepLayer`, `StepMarkerLayer`, `common/StepMarker`, fed by `overlay.steps` (`app/overlay`, `app/fx`). The compound pop-up is `battle/BeatCard`. Skip is in `BeatCard` and `battle/Footer`.
- Board size: `board/BattleBoard.svelte` (viewBox from `boardViewBox(w, h, headroom)`, `geometry.ts`) inside `battle/BattleView` and `screens/Combat`. `SceneFill` already paints spare height.
- "Bare floor": `app/describe.ts tileLine` lists only state, jar and kit terrain (vent, water, grate, gate, lamp, drop). District pieces never reach it, through `app/peek.ts holdLine`. The turning tile is a Verloren Corner (ink quarter) piece or terrain: identify it from the `fight-inkQuarter` fixtures first.
- Lattice panels: `lattice/LatticeViewport`, `LatticeGrid`, the Pocket notebook's lattice view in `pocket/PocketSheet`. The rune drawer is `lattice/RuneShelf` + `trayTiles.ts` (painted paper behind each tile).
- Find screen: `screens/Loot.svelte`, `common/paper/PartySummary`, `trip/ChoiceCard`/`OfferCard`. Room briefing: `trip/ThresholdIntro` in `screens/Threshold`.

## 4. Contracts

Provides:
- `MemberBadge.svelte` (`src/ui/components/common/`): `{ def: Pick<ApprenticeDef,'id'|'look'|'name'|'token'>; size?: 'strip'|'ledger'|number; label?: boolean }`. Decorative by default, like ApprenticeToken. (UF-0)
- `spellSummary(spell, inventions?) → { source: RuneId; dir: Dir | null; pips: EffectPip[] (≤3); line: string }` in `src/app/spellSummary.ts`, plus `EffectPip = { kind: 'damage'|'push'|'pull'|'state'|'shield'|'heal'|'other'; n?: number }`. Pure, tested. (UF-6a)
- `SpellCard.svelte` (`src/ui/components/common/`): `{ spell; charges?: {left,max}; size?: 'strip'|'row'; detail?: boolean }`. (UF-6b)
- `boardFit(area: {w,h}, map: {w,h}, headroom) → { cell, x, y }` in `board/geometry.ts`, pure, tested. (UF-8a)
- `trailOf(steps, current) → { segments: {from,to,age}[]; live: StepDraw | null; fading: StepDraw[] }` in `src/app/` beside the overlay, pure, tested. (UF-10a)

Owed (later tasks fill):
- Every pack swaps `ApprenticeToken` → `MemberBadge` in the files it owns. Pack BS sweeps the rest and runs the grep `ApprenticeToken` (only `UnitFigure`, Gallery and MemberBadge's own fallback may remain).
- The ART pack's turntable art is mounted by the ART pack itself (the piece component). UF-9a's text fix does not depend on it.
- The ART pack's rune tile paper is consumed by UF-3 (Pack N).

## 5. Packs

Packs are grouped by **where the code lives** and **what context the worker must load**. Packs that run at the same time own disjoint files.

### Pack 0 · Member badge (orchestrator or Fast; UI; depends on: none)
Owns: new `common/MemberBadge.svelte`, its Gallery entry (`gallery/TokensPage.svelte`), `tests/ui/memberBadge.test.ts`.
Pattern: `common/paper/PortraitChip.svelte`.

| ID | Goal | Size | Done when |
|---|---|---|---|
| UF-0 | MemberBadge per the contract and P-f; Gallery row at 18/22/26/32 px, light and dark | S | test `memberBadge renders portrait with hue rim`, `falls back without letter`; Gallery screenshot |

### Pack S · Study and Pocket panels (Default; UI; depends on: UF-0)
Owns: `lattice/LatticeEditor.svelte` (tabs and panel frame only), `lattice/LatticeViewport.svelte`, `lattice/LatticeGrid.svelte`, `lattice/viewportSnap.ts`, `pocket/PocketSheet.svelte` (lattice view and its tabs), tests that pin them (`tests/ui/studyLayout*`, viewport tests).
Pattern: the DR3 grid-to-edge fade (2026-12-11 row).
Context: Study layout, lattice viewport geometry.

| ID | Goal | Size | Done when |
|---|---|---|---|
| UF-1 | Party tab glow/overlay matches the tab box exactly; tabs use MemberBadge | S | Study screenshots with Pell active, Joost active, "+" visible; no glow outside any tab |
| UF-2 | One equal minimal fade band on all four edges of every lattice panel; grid runs under the toolbar; Pocket panel loses its top strip (items 2, 5) | M | screenshots: Study panel, Pocket notebook > Lattices, zoomed in and fitted; edge band measured equal (note the px in the report) |

### Pack B · Battle frame (Default; UI; depends on: UF-0)
Owns: `screens/Combat.svelte`, `battle/BattleView.svelte`, `battle/Caption.svelte`, `battle/Footer.svelte`, `battle/BeatCard.svelte`, `battle/PartyStrip.svelte`, `board/BattleBoard.svelte`, `board/geometry.ts`, `battle/SceneFill.svelte`, tests pinning layout (`grep -l "battleView\|boardLayout\|BeatCard" tests/ui`).
Pattern: P1 fight layout (device review 3).
Context: battle screen layout, message line, beat cards.

| ID | Goal | Size | Done when |
|---|---|---|---|
| UF-8a | `boardFit` (tests first), board fills message line → End turn row, under "Next round"; band under End turn reclaimed | M | tests `boardFit contain for tall/wide/square maps`; screenshots: 5×9 Lampwater, a wide map, a square Seam map at 375×812 and 402×874 |
| UF-10b | Compound/burst notices render in the message line, not over the board; one Skip only | S | screenshot mid-chain with "Compound: Stain" in the message line, board unobstructed, single Skip |
| UF-4b | PartyStrip letters → MemberBadge | S | fight screenshot with Pell and Joost cards |

### Pack P · Chain playback and tile readout (Default; app + UI; depends on: none, parallel to B)
Owns: `board/StepLayer.svelte`, `board/StepMarkerLayer.svelte`, `common/StepMarker.svelte`, `board/BadgeLayer.svelte` (ghost letters), the steps part of `app/overlay.ts`/`app/fx.ts`, new `src/app/trail.ts`, `app/describe.ts` (`tileLine`), `app/peek.ts`, `ui/districts/inkQuarter/describe.ts`, their tests. Not `BattleBoard.svelte` (B owns it; keep layer props unchanged or ask).
Pattern: `StepMarkerLayer` timers and speed scale.
Context: the overlay/event log → board layers, the district describe hooks.

| ID | Goal | Size | Done when |
|---|---|---|---|
| UF-10a | `trailOf` (tests first) and the ink trail + live number per P-d; no per-step badge pile | M | tests `trailOf keeps last 3 fading`, `trail segments in step order`; screenshots of a 40+ step chain at step ~10 and ~41 |
| UF-9a | Turning tile readout: find the piece, route district pieces into the tile line (district describe hook), say what it does | S | test `tileLine names turning tile and turn direction`; screenshot of the status line on C2 |
| UF-4c | Ghost previews in BadgeLayer show MemberBadge (members) instead of letters | S | screenshot of a swap preview |

### Pack T · Trip screens (Default; UI; depends on: UF-0)
Owns: `screens/Loot.svelte`, `trip/ChoiceCard.svelte`, `trip/OfferCard.svelte`, `common/paper/PartySummary.svelte`, `trip/ThresholdIntro.svelte`, `screens/Threshold.svelte`, tests pinning them.
Pattern: page kit (`common/paper/`).
Context: trip flow screens, sticky action bars, safe-area insets.

| ID | Goal | Size | Done when |
|---|---|---|---|
| UF-7 | Find screen fits options + party table at 375×812 without scrolling; strip under Take = safe-area inset | M | screenshots of the find screen with three options incl. a NEW tag, at 375×812 and 402×874 |
| UF-11 | Briefing: shorter banner, tighter card, no band under Enter, map preview fits remaining height | M | screenshots of The Thermae dome (tall map) and a wide-map room, whole map visible |

### Pack SP · Spell identity (Default → Strong if UF-6a stalls; app + UI; depends on: UF-0)
Owns: new `src/app/spellSummary.ts`, new `common/SpellCard.svelte` (+ sigil inside it), `trip/TripStrip.svelte`, `battle/SpellSheet.svelte`, `app/spellChip.ts` if needed, `tests/app/spellSummary.test.ts`, tests pinning TripStrip/SpellSheet.
Pattern: `RuneGlyph` + `Pips`; pip marks from the board's tactical marks (P-c).
Context: compiled spells and rune data (`engine/lattice.ts`, `$data/runes`), no layout context.

| ID | Goal | Size | Done when |
|---|---|---|---|
| UF-6a | `spellSummary` per P-a/P-b, tests first, covering Bolt↓ vs Bolt→, a branch, a compound, an invention | M | tests `spellSummary distinguishes direction`, `sums branches`, `caps at three pips`, `invention reads its method` |
| UF-6b | `SpellCard` (sigil + line + charges, `strip` and `row` sizes) and Gallery entry | S | Gallery screenshot light/dark |
| UF-6c | Crossroads strip and battle spell picker use SpellCard; TripStrip letters → MemberBadge | S | screenshots: Crossroads with Pell's two Bolt spells told apart; picker sheet |

### Pack N · Notebook drawer and spell lists (Default; UI; wave 2; depends on: S, SP, ART-2)
Owns: `lattice/RuneShelf.svelte`, `lattice/trayTiles.ts`, `lattice/shelfCount.ts`, `lattice/SpellList.svelte`, `lattice/FlowStrip.svelte` (chain bar mount only), `pocket/PocketSheet.svelte` (spell list only), tests pinning them.
Pattern: SpellCard from SP; tray tile art from ART-2.

| ID | Goal | Size | Done when |
|---|---|---|---|
| UF-3 | Rune tile restyle: token fully on paper, stamped count, kind ring kept, all five rows | M | drawer screenshots (resting, expanded) light/dark; no token outside its tile |
| UF-6d | SpellCard in the Pocket notebook and the Study chain bar | S | screenshots of both |

### Pack BS · Badge sweep (Fast; UI; wave 2; depends on: UF-0; any free slot)
Owns: `codex/CodexHousehold.svelte`, `study/HouseholdShelf.svelte`, `trip/LootMark.svelte`, `lab/LabKits.svelte`, `lab/Palette.svelte`, `lab/LabLineup.svelte`, `recruits/WelcomeSheet.svelte`, `districts/cards/RecruitCard.svelte`, `bench/SubjectSwatches.svelte`, `map/SetOutSheet.svelte` if it still shows letters.
| ID | Goal | Size | Done when |
|---|---|---|---|
| UF-4d | Replace every remaining letter badge; grep audit per Owed | S | grep output in the report; screenshots of Codex > Household, Lab lineup, a recruit card |

### Pack ART · Art on Codex (Codex Git worker with image generation; art + small mount; wave 1, own slot)
Owns: new art under `src/assets/art/` + sidecars in `art-src/`, `art-src/MASTERS.json` records, the turning tile's piece component (found in UF-9a's notes or by the worker: the dashed-arrow piece in Verloren Corner), handoff dir for masters. Not `RuneShelf` (N mounts the tile).
Read: [style-sheet](../art/style-sheet.md), [review-checklist](../art/review-checklist.md), the painted field states (device review 3 P5) as the floor-inlay pattern.

| ID | Goal | Size | Done when |
|---|---|---|---|
| ART-1 | Brass turntable floor inlay per P-e (one painted asset, mirrored for counter-clockwise), mounted in place of the dashed glyph | M | contact sheet on the ink-quarter floor beside props and states; greyscale + squint check; fight screenshot of Verloren Corner; `pnpm art:check` green |
| ART-2 | Rune tray paper tile, squarer, with clean edges for the token and a corner spot for the count stamp (light and dark variants if the current tray has them) | S | contact sheet with tokens laid over it at drawer size; `pnpm art:check` green |

### Close (orchestrator)
Full gate; full-loop browser check at 375×812 (Study → Pocket → map → briefing → fight with a long chain → find → Crossroads); one `code-review` of the plan diff; DESIGN §11 build row, ux-polish §0 row update, TECH §7 if `boardFit`/`spellSummary` merit it; item index below; ledger clean; resource cleanup; device-pass list for the player.

## 6. Verification

- Tests first for the app-layer logic: `spellSummary`, `boardFit`, `trailOf`, `tileLine`. Everything else is accepted on screenshots at 375×812 (and 402×874 for layout items 7, 8 and 11), light and dark where the screen has both.
- **Phone check by the pack:** UF-8a (board under floating controls, taps still hit cells), UF-10a (new animation that carries meaning). Others are checked by the orchestrator at wave end.
- `svelte-autofixer` on every changed component. `pnpm check:fast` before each pack's last commit. No sim changes expected.

## 7. Open questions for the player

None blocking. The device pass after the build checks feel: the trail's fade speed, the effect line's wording, the badge size in the Study tabs.

## 8. Execution notes

```
Wave 0: Pack 0 (MemberBadge, small)
Wave 1: S · B · SP   (Claude, 3 slots)        ART (Codex, when a slot frees or on its own runner budget)
        P starts in the first free slot (parallel-safe with B)
Wave 2: T · N (after S, SP, ART-2) · BS (Fast, any free slot)
Close
```

- Critical path: UF-0 → SP (UF-6a is the riskiest) → N. ART-2 must merge before N starts. ART-1 does not block anything.
- Size: 9 packs, 19 tasks, about 4 L in total.
- Models: Default (Sonnet high / Sol 6.2 high) for S, B, P, T, SP, N. Fast for 0 and BS. ART on a Codex runner with image generation, reviewed against the checklist by the orchestrator.

## 9. Item index

| # | Item | Task(s) | Status |
|---|---|---|---|
| 1 | Party tab glow | UF-1 | 🔵 |
| 2 | Lattice fade uneven | UF-2 | 🔵 |
| 3 | Rune tiles overflow | ART-2, UF-3 | 🔵 |
| 4 | Letter badges | UF-0, UF-1, UF-4b–d, UF-6c | 🔵 |
| 5 | Pocket lattice strip | UF-2 | 🔵 |
| 6 | Spells indistinguishable | UF-6a–d | 🔵 |
| 7 | Find screen too tall | UF-7 | 🔵 |
| 8 | Battle board too small | UF-8a | 🔵 |
| 9 | Turning tile text and art | UF-9a, ART-1 | 🔵 |
| 10 | Step badge pile-up | UF-10a, UF-10b | 🔵 |
| 11 | Briefing map cut off | UF-11 | 🔵 |
