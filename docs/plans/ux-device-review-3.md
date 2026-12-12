# UX device review 3 · work plan

The player's third device review (iPhone 17 Pro, installed app), the design round that followed, and the plan for the rest of the work. Part of BL-135.

- First fix round: on main (be2a784, 871ee8e, b08a754, 788550c, 47d9280, 5dffa4c). None of it has been checked on the device yet.
- Design round (2026-12-12): decided. Recorded in DESIGN §11 (2026-12-11 and 2026-12-12 rows). Briefs are below.
- Probes for the flow strip and map lettering: done and merged ([flow-strip](../art/experiments/flow-strip/README.md), [map-lettering](../art/experiments/map-lettering/README.md)). The style-sheet exception for code-drawn map labels is in [style-sheet.md](../art/style-sheet.md).
- Browser check of the fixes at 375×812: done, screenshots in [ux-device-review-3-evidence/](ux-device-review-3-evidence/). Results are folded into the item index at the end.

What is left: 6 code tasks, 6 art briefs, 1 browser audit, and one device pass by the player.

## 1. Work order at a glance

```
Wave 1 (parallel, 4 packs)        Wave 2 (parallel, 3 packs)        Wave 3          Close
──────────────────────────        ──────────────────────────        ───────         ─────
P1 Fight layout (T19a-c, T21) ──► P5 Field states (B3) ───────────► P8 Puzzle  ──► full gate,
P2 Map lettering (T15a-c) ──────► P4b Page kit on Set out ┐          boards (B5)    browser loop,
P3 Study flow strip (T7) ───────► P6 Study backdrop (B6)  │                         device
P4a Page kit + loot + ledger (B1) ────────────────────────┘                         review 4 list
A1 Pop-up and clipping audit (#30, notices; small, any time in wave 1)
P7 Imp (B4): asset only, slots in wherever an art slot is free after P4a

Player device pass (D1): any time, never blocks. Findings become small fix tasks.
```

The player's art order (B1, then B2, then B3 and B4, then B5, with B6 alongside B2) holds for the **painting** work. P3 runs in wave 1 even though it is B2, because its painted base already exists from the probe; it takes no painting time from B1.

## 2. Packs

Each pack is one agent run on its own branch. Packs that run at the same time own different files. The orchestrator traces the exact Owns list when writing each brief (see the `implement` skill); the areas below are a starting point.

### Wave 1

**P1 · Fight layout** (T19a, T19b, T19c, T21) · code · area: `src/ui/components/battle/`, `src/ui/screens/Combat.svelte`
- T19a: move the battle message line up, directly under the header rule. Today there is about 100 px of flat navy between them.
- T19b: fill any spare height above or below the board with the room's scene (the floor art already exists per district), so no flat band shows at any phone height.
- T19c: make the message line two lines tall so hints and warnings fit. Get the height and layout right now. The visual restyle waits for the fight art pass.
- T21: drop the corner tags on field states (the "//" and small square marks). Timers and hits-left stay as clear numbers or pips. Do not change the state art itself; that is P5.
- Done when: screenshots at 375×812 and 402×874 (iPhone 17 Pro) of a fight with oil, ink and plate states and a two-line message; no flat band above the board; no corner tags; timers still readable.

**P2 · Map lettering** (T15a, T15b, T15c) · code · area: `src/ui/screens/Map.svelte`, `src/ui/components/map/`, the Set out sheet's quote and lock rows
- T15a: replace the boxed district card with ink lettering on the map. Start from probe variant A: 34 px EB Garamond semibold name, 15 px upright tagline, warm near-black ink, flat cream CSS halo that follows the glyphs. No box, no PNG stain. An optional short pen stroke goes only under the selected name. Anchor the label near its district.
- T15b: the selected district shows its name plus one line. The quote and "Try the lock" move to the Set out sheet.
- T15c: entered districts keep small lettered names; undiscovered districts stay pale and unnamed.
- Done when: map screenshots with a selected district near the river and one near a route line, plus one with several entered districts, and the Set out sheet showing the moved quote and lock. Tagline contrast at least 4.5:1 on its halo.
- Touches the Set out sheet lightly. P4b restyles that sheet later, so P2 must merge before P4b.

**P3 · Study flow strip** (T7, the code half of B2) · code + process one existing painted asset · area: the flow strip component under `src/ui/components/study/`
- Redesign the Bolt → Ink → Strike strip from probe variant A, using B's tighter spacing to keep it short. Code draws everything that reads or changes: names, glyphs (`RuneGlyph`), arrows, order numerals, the selected rune (blue double ring matching the board's selection plus a bolder label), branch connectors, charge pips and spell count. Paint only the parchment, fold and wear, with a stretchable middle and end caps outside the content lane.
- The probe's `painted-ribbon.png` is the base. Run it through `pnpm art:process` with a sidecar per the [style sheet](../art/style-sheet.md), or regenerate it from `ribbon-prompt.txt` if it doesn't stretch cleanly.
- Overflow: horizontal scroll local to the strip, a hint that more content is hidden, the selected node scrolls into view when the board selection changes, and room for the branch exit.
- Also explain the row of small red squares at the right end (charge pips?). They must read as what they are, or carry a label.
- Done when: screenshots of the three-rune default, six runes plus a branch at 375 px with pips present (scrolled and unscrolled), and the selection following a board tap.

**P4a · Notebook page kit** (B1, part 1) · art + code · area: a new shared paper-kit component or styles under `src/ui/components/common/`, plus `src/assets/art/`, `Loot.svelte` (party summary), and the ledger screen
- Build the kit once: page texture, table rows, section headers, dividers, stamps. Party members appear as small portrait chips cropped from the existing figure art, with HP and charge as drawn gauges. No new characters.
- Apply it to the loot party summary (#26) and the ledger table (#32).
- Done when: a contact sheet for the kit (`pnpm art:sheet`), `pnpm art:check` green, and screenshots of the loot screen and the ledger from fixtures.

**A1 · Pop-up and clipping audit** (#30 scope, the cut-off notices) · browser audit + small fixes · mostly read-only
- Use the Gallery and fixtures to show every announcement pop-up and toast (beat cards, first-time cards, toasts, district banners) at 375×812 and 402×874. Check that no flare or blast image overlaps text and that hold times are long enough to read.
- Check the cut-off notices at both widths: purple sliver at the top-left of the Study board panel, the "+" seat tab cut at the right edge, the rightmost rune tile ("Ink 1") cut at the tray edge, and the ledger quote card that starts cut off.
- Fix only small layout bugs, and only in files no other pack owns. Anything bigger goes back to the list as a new item.
- Done when: an evidence note in `ux-device-review-3-evidence/` with one screenshot per pop-up type and per notice, each marked OK, fixed, or new item.

### Wave 2

**P4b · Page kit on the Set out sheet** (B1, part 2) · code · starts after P2 and P4a merge
- Apply the kit to the Set out sheet (#18): textured page, party portrait chips instead of letter badges, kit fonts and dividers, keeping the quote and lock rows P2 added.

**P5 · Field states** (B3) · art + code · area: the field state layer in `src/ui/components/battle/` and its art · starts after P1 merges
- Try to improve the current approach (tinted tile plus icon) first. If it is not clearly better, fall back to states painted onto the floor: oil as a glossy puddle (today it reads as dark ink), ink as a blot, plate set into the floor. One set for every district, tinted per district and blended into the floor. No per-district sets.
- Show the player both versions side by side (screenshots) and let them choose. That is a quick call, not a design round.
- Done when: contact sheet, `pnpm art:check` green, fight screenshots in two districts with all three states.

**P6 · Study backdrop** (B6, plus any Study polish that rides with B2) · art + code · area: `Study.svelte` layout and the Study background art · starts after P3 merges
- One painted desk or wall backdrop behind all Study panels, so the gaps between the board, the flow strip, the rune tray and the city card read as objects on a desk, not dark leftovers (#10). The bottom band is already slim (#11 OK in the browser).
- Done when: Study screenshots at both widths, with the drawer resting and opened.

**P7 · Imp** (B4) · art only · any free art slot after P4a
- Re-make only the imp for silhouette and contrast, using the figure recipe. The other foes wait for the player's later art review.
- Done when: contact sheet against the other Seam foes on a fight floor, `pnpm art:check` green.

### Wave 3

**P8 · Puzzle boards** (B5) · art + code · area: `Bench.svelte`, `src/ui/components/bench/`, `Threshold.svelte` · starts after P5 merges (it reuses the final floor and state art)
- The Bench (#33) and the Ink Quarter threshold room, the dead-letter office (#34), reuse the fight board's painted tiles, figures and floor art. Add a small set of new pieces: letters, desks, subject tokens, rune swatches. Party members appear as their figure art, not letter tokens.
- The dead-letter office can't be reached in a fresh save (`#/threshold?d=inkQuarter` says "You have not heard of this place yet"). Add a Gallery fixture or a debug save for it first.
- Done when: screenshots of the Bench and the dead-letter office at 375×812.

### Close

- `pnpm check` (full gate, sims included) on main.
- One browser full-loop run at 375×812: Study → map → Set out → fight → loot → home ledger.
- Write the list for the player's next device pass (review 4): every item marked "verify" below plus everything the packs changed.
- Update BL-135 in [ROADMAP.md](../ROADMAP.md) and log the build in DESIGN §11.

## 3. Player device pass (D1)

Never blocks other work. Take it whenever convenient; it is quick. The browser can't check fine paint, fonts, safe areas or touch on the real iPhone.

1. #2, #9: no flat paper strip under the seat tabs or on the rune tiles.
2. #3: tab text centred; the selection line doesn't overlap the stat line, with Pell **and** Joost selected.
3. #6: moving a rune no longer triggers Fit.
4. #10, #11: how the gaps between Study panels feel now (B6 will address them anyway).
5. #14: the thin brown strip at the board's bottom edge is gone.
6. #22: Joost's HP row is one line.
7. #24: the room scene reads behind the fight board (it shows at 80 % opacity).
8. #31: announcements stay long enough to read.
9. #34: open the dead-letter office if your save reaches it; do the party members show as figures?
10. Notices: purple sliver at the Study board's top-left, the "+" tab and the rightmost rune tile cut at the right edge, the ledger quote card cut at the top.

Anything that fails becomes a small fix task in whichever pack owns that screen, or a separate small fix if that pack has merged.

## 4. Execution guidance

- **Run it with `implement` at plan size.** This doc is the plan. Create `ux-device-review-3-status.md` and keep briefs in `ux-device-review-3-briefs.md`. Run two or three packs at a time. In wave 1, P1, P2 and P3 are the code packs; start P4a when a slot frees, or alongside if usage allows. A1 is small enough for a fast model or for the orchestrator itself.
- **Model choice:** code packs (P1, P2, P3, P4b) on the default role. Art packs (P4a, P5, P6, P7, P8) need image generation, so give them to the runner that has it (the probes were done by a Codex subagent) and give the orchestrator time to review them against the [review checklist](../art/review-checklist.md).
- **Acceptance is screenshots,** not tests, except where a pack adds view-model logic (for example the flow strip's ordering or scroll-into-view target), which gets unit tests first. Every changed component goes through `svelte-autofixer`. `pnpm check:fast` before each commit.
- **Widths:** check at 375×812 (project target) and 402×874 (the player's iPhone 17 Pro).
- **Art rules:** shipped art follows the [style sheet](../art/style-sheet.md): masters go to the archive, sidecars go in `art-src/`, `pnpm art:check` must stay green. Raw generations stay in `/tmp`.
- **Don't tune numbers.** Hold times and sizes stay at their *Proposal* values; the player tunes them by playing.
- **Small player calls, not rounds:** P5 (improved tile versus painted floor) and any T15 fallback (variant C) are one-question calls with screenshots. Ask in batches at wave boundaries.
- **Records:** each merged pack adds a line to DESIGN §11 if it settles a design detail, and updates the item index below (status column).

## 4b. Build result (2026-12-12)

All packs merged (P1 to P8, A1); full gate green (533 files, 10,000 tests); phone check at 375×812 of map, Study and fight on merged main. Evidence in [ux-device-review-3-evidence/](ux-device-review-3-evidence/). Player chose painted field states (B). Open follow-ups are in [the status file](ux-device-review-3-status.md) Owed list. Items marked 🔵 in the index below now need the player's device pass (review 4).

## 5. Item index

Status: ✅ fixed on main (glance on device) · 🔵 verify on device (D1) · ▶ open, owned by a pack · 📝 note.

| # | Area | Issue (short) | Status | Owner / note |
|---|---|---|---|---|
| 1 | Study | Yellow first-visit box pushed content down | ✅ | Note opens from the header line (be2a784) |
| 2 | Seat tabs | Plain paper strip along each tab's bottom | 🔵 | Strip removed (871ee8e) · D1 |
| 3 | Seat tabs | Tab text high; selection line overlapped the stat line | 🔵 | Text centred; browser OK with Pell · D1 with Joost |
| 4 | Study | Fit and scale buttons too big, used words | ✅ | Drawn marks; browser OK |
| 5 | Lattice | Grid stopped short of the panel edges | ✅ | Runs to the edges with a fade; browser OK |
| 6 | Lattice | Fit ran after every move | 🔵 | Drag no longer snaps back · D1 |
| 7 | Flow strip | New strip too plain (a regression) | ✅ | P3 merged; 🔵 verify on device |
| 8 | Runes header | "Runes" tab looked like old design | ✅ | Wears the seat plate |
| 9 | Rune tiles | Plain paper strips at top and bottom | 🔵 | Removed (871ee8e) · D1 |
| 10 | Study | Dark gaps between panels | 🔵 | Seams tightened; P6 (B6) |
| 11 | Study | Empty dark area at the bottom | ✅ | Browser OK: city card sits at the bottom, brown band gone |
| 12 | Seat tabs | Selection line blue for seat 1, red for seat 2 | 📝 | Intended; no action |
| 13 | Lattice | Fit hid empty sockets | ✅ | Fit keeps empty sockets |
| 14 | Lattice | Brown strip near the board's bottom | 🔵 | Edge moved onto the box (871ee8e) · D1 |
| 15 | Map | Boxed district card; wanted on-map writing | 🔵 | P2 (T15a-c) |
| 16 | Map | Tapping a district's picture did nothing | ✅ | Picture and mark open it |
| 17 | Map | Cream band under the map | ✅ | Removed; browser OK |
| 18 | Set out | Sheet uses the old plain design | 🔵 | P4b (B1) |
| 19 | Fight | Empty band above the message line | 🔵 | P1 (T19a-c); browser confirmed about 100 px |
| 20 | Fight | Rats looked like they float | ✅ | Soft contact shadow; browser OK |
| 21 | Fight | Field states don't sit in the environment; oil weakest | 🔵 | P5 (B3) |
| 22 | Fight | HP pips too big, wrapped to two lines (Joost) | 🔵 | One slim row up to 8 · D1 for Joost |
| 23 | Fight | Cast arrows barely visible | ✅ | Larger, under-stroked |
| 24 | Fight | Room scene visible only at the edges | 🔵 | Floors at 80 %; browser shows little of the scene · D1; P1's T19b also helps |
| 25 | Fight | State corner tags too vague | 🔵 | P1 (T21: dropped) |
| 26 | Loot | Party summary too plain | 🔵 | P4a (B1) |
| 27 | Fight | Grid lines inconsistent | ✅ | One hairline per tile; browser OK |
| 28 | Fight | Imp hard to read | 🔵 | P7 (B4) |
| 29 | Fight | Black vertical line on enemies | ✅ | Removed; browser OK |
| 30 | Pop-ups | Blast image overlaps text | ▶ | Flare moved; A1 audits every pop-up and toast |
| 31 | Pop-ups | Announcements vanish too fast | 🔵 | 1.5 s / 2.6 s first time; toasts 4 s + · D1 |
| 32 | Ledger | Table too plain | 🔵 | P4a (B1) |
| 33 | Bench | Board and pieces look like old design | 🔵 | P8 (B5); browser confirmed, `bench.png` |
| 34 | Dead-letter office | Party as plain tokens; letters and desks old design | 🔵 | It is the Ink Quarter threshold room. P8 (B5) · D1 |
| N1 | Study | Purple sliver at the board panel's top-left | 🔵 | A1 audited (see a1-audit.md) · D1 |
| N2 | Seat tabs | "+" tab cut at the right edge | 🔵 | A1 audited (see a1-audit.md) · D1 |
| N3 | Rune tray | Rightmost tile ("Ink 1") cut at the right edge | 🔵 | A1 audited (see a1-audit.md) · D1 |
| N4 | Ledger | Quote card starts cut off at the top | ▶ | A1 (may be scroll position) · D1 |

Settled along the way: the tray count's "▾" arrow stays (the player's call, DESIGN §11). The pale rounded shapes on the map are undiscovered districts; they stay unnamed (T15c).
