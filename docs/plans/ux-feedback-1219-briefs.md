# UX feedback 2026-12-19 briefs

Task text and settled rules: [plan](ux-feedback-1219-plan.md) §1–§5. Briefs add Owns, patterns, contracts. Remove a brief when its pack merges. Wave 2 briefs (T, N, BS) are written when their dependencies merge.
Common: budget 90 min per pack, 30 per command. Screens 375x812 and 402x874. No balance tuning. `svelte-autofixer` on each changed component (Claude), `pnpm check:fast` before the last commit. Evidence screenshots: `docs/plans/ux-feedback-1219-evidence/<ID>-<state>.png`. Every pack swaps `ApprenticeToken` -> `MemberBadge` in the files it owns once UF-0 is on main.

## Pack 0 (UF-0) — Claude haiku high
Owns: new `src/ui/components/common/MemberBadge.svelte`, `src/ui/components/gallery/TokensPage.svelte` (add a MemberBadge row only), new `tests/ui/memberBadge.test.ts`.
Read: plan §1 row 4, P-f; pattern `common/paper/PortraitChip.svelte` + `study/ApprenticePortrait.svelte` (art id `portraits/shared/<id>`); `common/ApprenticeToken.svelte` (fallback shape).
Contract: `{ def: Pick<ApprenticeDef,'id'|'look'|'name'|'token'>; size?: 'strip'|'ledger'|number; label?: boolean }`. Round crop of the portrait, 1–2px rim in `var(--hue-<look.hue>)`, decorative (aria-hidden) unless `label`. No portrait art => hue-rimmed circle with the token shape (ApprenticeToken shape without letter; if it cannot omit the letter, draw the shape inline). Sizes: strip 22, ledger 18 like ApprenticeToken.
Done when: tests `memberBadge renders portrait with hue rim`, `falls back without letter`; Gallery row at 18/22/26/32 px light and dark, screenshot `UF-0-gallery-{light,dark}.png`.
Verify: `pnpm exec vitest run tests/ui/memberBadge.test.ts --reporter=dot`. Phone check: no (Gallery screenshot with your own `pnpm dev --port 5191 --strictPort`).

## Pack ART (ART-1, ART-2) — Codex gpt-6.3-astra medium, Git worker with image generation
Owns: new art under `src/assets/art/` + sidecars in `art-src/`, `art-src/MASTERS.json` records, the Verloren Corner turning-tile piece component (the dashed-arrow piece; find it via the `fight-inkQuarter` fixtures and `src/ui/districts/inkQuarter/`), raw handoff dir (scratch).
Read: `docs/art/style-sheet.md`, `docs/art/review-checklist.md`, `docs/plans/ux-art-briefs.md` (handoff steps), the painted field states (device review 3 P5, `art-src/` + their mount) as the floor-inlay pattern.
Done when:
- ART-1: a worn brass turntable set into the floor, engraved curved arrow, one painted asset mirrored in CSS/SVG for the counter-clockwise tile (the arrow must read correctly mirrored), same set for every district. Mounted in place of the dashed glyph. Contact sheet on the ink-quarter floor beside props and states; greyscale + squint check; Verloren Corner fight screenshot.
- ART-2: rune tray paper tile, squarer, clean edges for a token, a free corner spot for a count stamp; light/dark variants only if the current tray has them (see `lattice/trayTiles.ts`). Contact sheet with tokens laid over it at drawer size.
- `pnpm art:check` green; masters + `MANIFEST.md` rclone lines in the handoff dir (follow the Art worker addendum). One commit per task.
- Free to improve other art if it clearly helps looks, within the style sheet: list it under Proposals.
Verify: `pnpm art:check`, `pnpm check:fast`. Phone check: screenshot only (own port 5192).

## Pack S (UF-1, UF-2) — Claude sonnet high
Owns/Read/Done: plan §5 Pack S. Pattern: DR3 grid-to-edge fade (2026-12-11 row). Contract: one fade band, same px on all four edges, in every lattice panel (`LatticeViewport`, Pocket lattice view); grid runs under toolbar buttons; no dead strip. Tabs use `MemberBadge` (contract in Pack 0 brief). Report the measured edge px. Phone check: yes, port 5193.

## Pack B (UF-8a, UF-10b, UF-4b) — Codex gpt-6.2-sol high
Owns/Done: plan §5 Pack B. Contract: `boardFit(area:{w,h}, map:{w,h}, headroom) -> {cell,x,y}` in `board/geometry.ts`, pure, tests first (`boardFit contain for tall/wide/square maps`). Whole map always visible, no scroll/zoom, under floating controls, taps still hit cells. Compound/burst notices in the message line (`Caption`), duplicate Skip removed. Phone check: yes, port 5194 (Codex: screenshots with the browser tools you have; else report as unverified).

## Pack SP (UF-6a, UF-6b, UF-6c) — Claude sonnet high (Strong if UF-6a stalls)
Owns/Done: plan §5 Pack SP. Contract: `spellSummary(spell, inventions?) -> { source: RuneId; dir: Dir|null; pips: EffectPip[] (<=3); line: string }` in `src/app/spellSummary.ts`; `EffectPip = { kind:'damage'|'push'|'pull'|'state'|'shield'|'heal'|'other'; n?: number }`; P-a/P-b/P-c in plan §2. UF-6a first, tests first, report if a rune kind cannot be summarised statically. `SpellCard` per plan §4. Phone check: yes, port 5195.

## Pack P (UF-10a, UF-9a, UF-4c) — Codex gpt-6.2-sol high
Owns/Done: plan §5 Pack P. Contract: `trailOf(steps, current) -> { segments:{from,to,age}[]; live: StepDraw|null; fading: StepDraw[] }` in `src/app/trail.ts`, pure, tests first. Look per P-d. Keep `StepLayer` props unchanged (B owns BattleBoard). `tileLine` must name the turning tile and its turn direction. Phone check: yes (animation), port 5196.
