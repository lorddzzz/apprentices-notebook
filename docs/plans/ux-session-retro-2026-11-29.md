# Session retrospective 2026-11-29 (routine orchestrator, Sonnet 5.5)

Status: orchestrator draft, then reviewed by a Codex Sol 6.2 high agent (section at the end). **Corrections from the review, adopted:** (1) CI was read green only for `36f84ce`; the later pushes were unread at close; (2) the "zero returns for 12 packs" claim covers review messages only; quality is judged by evidence and outstanding checks; (3) the nine floors shipped after a recipe change AND a model change AND an orchestrator-run processing/upload step, so the effect of the model (Sol high vs Terra medium) is not isolated: the design doc is the likelier cause; (4) the "Codex only for art" rule was not shown too strict, only the status text was stale; route within it by capability (network, image, browser, autofixer); (5) the Sonnet medium cost range 4-10 % is not reliable (Pack A ~16 %); (6) MASTERS.json conflicts hit most art imports, not an exact count; (7) "7 of 8 Claude packs on trimmed autofixer" needs a defined scope: UE A/B/C, Z2a and fixtext all reported trimmed copies.

**Lessons added after the first draft:** the orchestrator cannot fetch from Whiteboard worker clones (permission denied) and cannot message subagents, so a worker that does not write `/tmp/<pack>.mbox` loses its work (the tiles experiment's flatten script and ghost detector stayed in their clone). Every Codex brief now demands the mbox (templates.md Codex addendum, art briefs section 0 item 5).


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

## Review (Codex Sol 6.2 high)

- **Counts and CI.** Git shows five UE/fix merges, five art merges (45 assets), and the floor design merge.
  Twelve is the worker-run count if it includes the raw-only Q retry, its separate Claude processing run, and
  the Opus design run. The ledger ends at floors and cannot substantiate zero returns for all twelve. Status
  snapshots record green CI on `36f84ce` and a later push of `89a1b88` still awaiting a read at close
  (`d1bc8eee`). `bc1e9e27` confirms the finds formatting fix. “Every art merge” conflicts with “3 of 4,” and
  there were five art merges overall. Record the affected imports if that count matters.
- **There were two successful art handoffs.** Q's Terra retry explicitly excluded floors and returned 11 raws.
  Claude processed them and made four procedural floors (`c6125582`, merged in `15962387`). For the nine later
  floors, Sol generated raws and a `ship.sh` handoff under `floors-design.md` §8. The orchestrator processed,
  uploaded, and verified them (`f76637ee` and the program log). Finds, ending, and map are the worker-commit
  pattern. The difference is whether the worker can process locally and commit binaries and metadata. Both
  paths need a runner that can reach the archive.
- **Floor diagnosis and acceptance.** The design identifies several causes (§2): downsampling loses grain,
  offset blending ghosts joints, edge sharing can frame mismatched variants, and baked light repeats. The
  numeric test missed visible failures. Say the first *pack* shipped 9/9, including the optional border.
  `f76637ee` records rejected drafts during that run. Asset checks passed. Variant selection and border
  rotation are still owed, and the inkedPage palette still needs a look on the live board.
- **Codex art-only.** Low weekly use exposed a stale status entry. It does not demonstrate that the player’s
  routing rule was too strict or that reviews or processing would have saved time. The 45 shipped assets
  include Claude-processed work. Honor the player’s boundary, then route within it by network, image, browser,
  and autofixer access. Whiteboard worker clones are inaccessible for fetch and workers cannot receive
  messages, so even the retro status’s fetch instruction is unusable. Require a binary `/tmp` mbox in the
  spawn brief. `git format-patch` needs `--stdout` when redirecting into it.
- **Model rules.** Sonnet medium reached merge on the recorded UE work with verification still owed. Pack A
  alone is logged at ~16%, so 4–10% is not a reliable range. There is no demonstrated Haiku comparison. The
  approved Opus/Sol high exception changed the design, the inputs, and the pipeline together. Terra medium
  shipped finds, and Sol medium shipped ending and map with retries on map. These are outcomes by task, with
  too many variables to rank models or to credit the brief alone.
- **80% rule.** The reported 78% close is consistent with the player’s cap on new Claude starts. The cap
  applies to starts, while usage can keep rising for work already running. The log estimates ~25 points for
  Opus, while the draft's 17→54 readings span a window with other work. Project the new strong agent’s cost
  and concurrent burn before dispatch, using the session cap and leaving room for lag.
- **200-word reports.** Keep the player’s cap. Put verification gaps near the top and name whole files omitted
  or trimmed. The generic implement and art preambles both still say 250 words, and the art preamble has no
  explicit unverified field. The record supports trimmed copies on UE A/B and whole-file reruns owed for
  `LatticeEditor` and `AtticHeader`. The twelve reconstructed runs yield seven Claude runs, including the
  design and art processing runs, so “7 of 8 Claude packs” needs a different scope and evidence. Zero returns
  measures review messages. Assess quality from the evidence and outstanding checks.
- **Home verification and close.** Z2a fixed two touch-target defects (`85f862a4`) and logged six text
  findings grouped into five fix commits. Papers was unchecked. The close commit refreshed Next, but
  historical Running paragraphs, stale rule/reset lines, and superseded work remained. The status is about 22
  KB against the old 6 KB guidance. The reported 9k-token cost lacks a measurement in the repo.

**Suggestions for follow-up:** Reconcile the art preamble’s generic `--tile`/anchor guidance and report format
with the session’s practices. Add remote read-back verification to `import-art.sh`. It currently hashes local
candidates, skips keys that already exist, and performs no remote SHA check. Trial whole-file autofixer input
and native-size contact-sheet crops. Evaluate append handling before adopting a merge driver or per-asset
records. Finish the ledger with exact commits and usage readings, and resume the pending browser evidence for
map, finds, and floors.
