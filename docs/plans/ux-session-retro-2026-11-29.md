# Session retrospective 2026-11-29 (routine orchestrator, Sonnet 5.5; draft by the orchestrator, to be reviewed)

Session: resumed UX program at 14:32 (Claude 5h 1%, Codex 0%), closed 16:40 (Claude 78%, Codex 53%). Merged: UE Packs A/B/C, UE-Z2a home loop + fix pack; art Q 15, floors 9, finds 7, ending 5, map 9. CI green on the one push read. Returns to workers: 0 of 12 packs.

## Session rules the player set, and whether they helped
| Rule | Verdict |
|---|---|
| Codex only for art packs, Claude for everything else | Helped: Claude never hit its limit, Codex produced 45 assets. But Codex weekly was 17-26% (the status file still carried the old "weekly 88%" text), so the rule was stricter than the real headroom; Codex could have run more (reviews, experiments, processing). |
| Claude subagents Sonnet medium / Haiku high only | Helped usage: a Sonnet medium pack cost 4-10% of the 5h window; one Opus high design agent cost about 25%. No pack needed a return, so medium was enough for pattern-following UI. The player's one override (Opus design doc, then Sol high) paid off: it found the real cause of floor failures. |
| Codex Terra 6.1 medium / Sol 6.2 medium | Fine for assets with a clear anchor (finds, ending, map). Terra's Q retry (figures, tiles) produced drafts that were never accepted without a second pass; Sol high with a design doc finished floors first time. Model choice mattered less than the quality of the brief. |
| No new Claude task above 80% 5h | Helped: held at 78%, no limit hit. The reading lags (earlier overnight limit hit at a "60%" reading), so 80% as a hard line is tight when two packs are running. |
| "report in under 200 words" | Helped: reports were short and uniform; the orchestrator context stayed small. A few reports hid important caveats in the last line (autofixer on trimmed copies); put "what you could not verify" as a mandatory field (it is, in the brief, and workers followed it). |
| Close the session gracefully when better | Helped: the status file's Next block was rewritten and the stale running-notes paragraph removed. |

## What went well
- Resume from the status file alone was fast (one read, one usage reading, one CI check).
- Briefs files + prepared worktrees: UE packs spawned with a 15-line prompt pointing at the brief, zero returns.
- Running at most 2-3 packs at once on disjoint files: no merge conflicts in code. Fast gate green on every merged batch except formatting of art-src.
- The Opus design doc (docs/art/floors-design.md) diagnosed the root cause of three failed Codex floor attempts (`--tile` offset-wrap ghosts a square; the numeric repeat check misses it) and prescribed sharp-layout + image-tool grain. The next Codex run passed 9/9.
- Codex handoff pattern that worked: worker processes with host sharp (NODE_PATH), commits assets + sidecars + MASTERS.json records, saves master PNGs and `rclone` lines in /tmp/<pack>-raw/MANIFEST.md and the mbox in /tmp. The orchestrator uploads and sha-verifies (9 lines of shell) and applies the mbox: no extra spawn. Without this (Q retry) a whole Claude processing pack was needed.
- Orchestrator doing import and upload itself (a script run) was cheaper than spawning a pack.
- Verification packs (Z2a) found real defects (5 text issues) cheaply, and a small fix pack closed them.

## What went badly or cost time
1. **Codex sandbox has no network**: no registry, no R2. First Q retry returned 0 committed assets, then a processing pack was needed. Fix is in the brief now (worker commits records, orchestrator uploads); the tool-level fix is a network-capable upload step.
2. **MASTERS.json conflicts on every art merge** (3 of 4 art merges). Resolution by union on `file` key, append only (a sorted rewrite produced a 1300-line diff). Needs a merge driver or a per-asset record file.
3. **Biome formatting of art-src** forgotten after the finds merge: fast gate red, one extra commit. The import steps must run `biome format --write art-src` before the gate.
4. **Gate under load**: five heavy tests timed out when the gate ran next to Codex workers and a dev server; reruns alone passed. The skill already says so; I read the red run in full instead of grepping FAIL names first.
5. **Stale and accumulating status file**: "Running or partial" had become a paragraph soup of three sessions; stale rule text (Codex weekly 88%) misled me for the first few minutes. Rewritten at close; the template should say: replace, do not append; one "Running" line per live agent, delete at merge.
6. **Trimmed autofixer**: 7 of 8 Claude packs ran the Svelte autofixer on trimmed copies (files too large to paste), so the AGENTS.md requirement is only nominally met. Needs a tool that takes a file path.
7. **Large contact sheets are unreadable** when viewed (1280x9137 shown at 280 px wide): I approved the map art from a thumbnail. Needs a crop/zoom view.
8. **Glossy figures and baked light** in Codex art keep recurring (Q figures, cartographers border corner, outline amber spots, inkQuarter floor-b ghost square). Accepted as drafts; real fixes are a recipe problem (experiments below).
9. Usage reading cadence: I read usage at spawn and merge only; Claude jumped 17% to 54% across one Opus design agent, so a spawn of a strong-model agent needs a projection before, not after.
10. The big monolithic `ux-program-status.md` (about 80 lines of long lines) costs about 9k tokens per resume.

## Techniques worth keeping
- Tell Codex workers the exact existing file names of anchors (`-v1.webp`, not `*.approved.webp`).
- "Do NOT make floors" in a Codex retry brief and route floors to the procedural path.
- Floors via sharp layout + image-tool grain; never `--tile` on stone with joints.
- Verify upload by `rclone cat | shasum` against the local master.
- Evidence folders per loop (`docs/plans/ux-program-evidence/close/`) with a findings table; the fix pack reads that table.
