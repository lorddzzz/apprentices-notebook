# UX ending: briefs (ready to spawn)

Plan: [ux-ending-plan.md](ux-ending-plan.md). Spawn format: [templates.md](../../.claude/skills/implement/templates.md). Paste a brief's text into the prompt; delete it when its pack merges. All Claude, Default role (Sonnet 5.5 high, `pack-worker`). Pack Z is the orchestrator's. Review 3 resolutions are copied into the briefs. Dev ports for UE: **5195–5196** (UH 5191–5192, UT 5193–5194). Fixture ids are UF's only. Vitest is node-only: test pure logic in Vitest and exercise actual taps and navigation in a browser sequence; reload checks use a persisted test save in an isolated browser (fixtures lose their memory backend on refresh). Grant and merge order is recorded in the status file: App.svelte UF-13 → UH-13 → UE-8; flow.ts UT-2 → UE-4; Gallery UF-6/UF-7 → UD-3 → UE-6.

## Pack C: Larger screens (BL-73)

```
Pack C of docs/plans/ux-ending-plan.md: tasks UE-7 → UE-9 (probe) → UE-8.
Base commit: <main at spawn; UF-13 and UH-13's App.svelte changes merged (R1 order)>. Budget: 75 min pack, 30 min per command.

Before anything: capture a deterministic pre-wrapper 375×812 phone screenshot (fonts ready, motion settled) for the pixel-identical check.
Read: plan §2 (1–3), §3 (BL-73 risk); src/app/App.svelte; pattern: tests/ui/geometry.test.ts for a pure-function test.
Own: src/app/App.svelte (shell wrapper, its styles, imports and caller wiring only), src/app/shell.ts (new), src/ui/components/shell/OrientationHint.svelte (new), tests/app/shell.test.ts (new).
Contract (on main):
- Decision (Proposal 1–2): width < 600 → 'phone' (nothing changes, 375×812 pixel-identical); ≥ 600 → 'column': a wrapper `min(100%, 480px)` × `min(100%, 1000px)`, centred on the existing ink page background, faint shadow, `contain: layout` so `position: fixed` descendants (HouseholdShelf), sheets and UH-13's TransitionLayer stay in the column; landscape with height < 500 → still 'phone' but `hint` true: a **dismissible inline hint** "Hold the notebook upright" with an × (session only, not saved); **never a blocking gate**, the app is playable before and after dismissing.
- `shellMode(width: number, height: number): { mode: 'phone' | 'column'; hint: boolean }`, pure, no DOM. No edits to any screen, to theme.css, to UH's HouseholdShelf, or to gestures.
- Safe-area padding (`--safe-*`) stays on `main`.
Owed by this pack: the shell and shellMode; findings table for desktop input (report only).

Done when:
- UE-7: shell.test.ts passes for 375×812, 430×932, 599×800, 600×800, 768×1024, 1024×768, 1440×900, 812×375 (phone with hint).
- UE-9 (probe **the column itself**, before UE-8; use a throwaway wrapper, since a pre-wrapper report cannot establish containment): in the same column at 768×1024, 1024×768 and 1440×900 measure the household sheet, a toast, a going-out transition plate, the map's node/art registration and 44 px board hit boxes; report a table of what works and breaks with a mouse using the live Study, a fixture fight and a sheet: long-press, single-pointer lattice drag (the lattice has no two-finger pan: a second pointer cancels), wheel, board taps, sheet dismiss. Record observed behaviour. No gesture code changed.
- UE-8: screenshots at 768×1024, 1024×768, 1440×900 of Study, Map, Fight, Loot, Codex, Handover, Credits (last line and Skip inside the height cap), the open household sheet, a toast and a going-out transition: column centred, sheets and toasts inside it; 599 and 600 px boundary; 375×812 identical to the pre-wrapper capture; 812×375 shows the dismissible hint, the app is usable before dismissing, and the hint stays dismissed.

Verify: `pnpm exec vitest run tests/app/shell.test.ts --reporter=dot && pnpm exec tsc --noEmit`; Svelte autofixer on App.svelte and OrientationHint.
Phone check: yes, port 5196 (orientation hint at 812×375; unchanged 375×812).
```

## Pack Z: Close (orchestrator, not spawned; staged, one stage per ledger row UE-Z1…UE-Z6, UE-G1 in the plan)

1. **UE-Z1:** `pnpm check` (sims included), `pnpm art:check`, shipped bytes per scope vs C5 measured separately, Underjoin ink counted in the map total.
2. **UE-Z2a/b/c:** dev-fixture loops at 375×812 in three groups (home; trip and fight incl. `fight-<DistrictId>` × nine, `DISTRICT_REVIEW_BOARDS`, greyscale via `&grey=1`; Lab, Gallery and a real route loop), evidence under `docs/plans/ux-program-evidence/close/`, including Lab, Gallery, set-out, quiet doorway, household and See it.
3. **UE-Z3:** installed production offline reload with real saves, separate from the dev fixtures: service-worker control, shipped art and fonts, deployed commit recorded.
4. **UE-Z4:** `code-review` per subsystem; fix or log each finding.
5. **UE-Z5:** legacy usage audit (old tokens, `Button`, `BackLink`) before any deletion.
6. **UE-Z6:** records: DESIGN.md §11 (accepted redefinitions), ux-polish.md §0/§5 outcomes and §7 verification and desktop gaps, TECH.md §7, ROADMAP and ROADMAP-done with BL-135 / BL-73 done for delivered scope, BL-100 redraw archived but its invention name/art and shelf/geometry audit kept as a linked row, residual BL-75 left open, desktop gaps as new rows; plan `State: Built` only when the ledger shows no open and no prose-only tasks; stale-"Drafted" grep scoped to program files; ledger script clean.
7. **UE-G1 (= UX-G3):** give the player the deployed URL after CI is green, with the evidence set; collect look/UX notes; nothing blocks.
