# Templates for the `implement` skill

## Status file: `docs/plans/<plan>-status.md`

Keep it to about 60 short lines and under 6 KB. Replace current entries in place. Put completed work in commit bodies and the log. Keep one `Running` line per live agent, remove it at merge, and use `Partial` for paused work with a checkpoint. Skip per-session paragraphs.

```markdown
# <Feature> build status (resume here)

Plan: [<plan>](<plan>.md). Log: [<plan>-log.md](<plan>-log.md) (not read on resume; `git log --grep '<ID>'` has each task's details).

**State:** building | holding for reset | waiting on player | done · **next window:** design | routine
**Session rules:** <current player rules for pacing, models and gates, one per line>
**Reset:** <current time with zone, scheduled wake-up or manual resume>

## Next
1. <next runnable pack or check, with dependencies if needed>
2. <what follows>

## Running or partial
- Running <pack> · <agent/session ID, model and effort> · <branch @ base, or tandem/<sid>/<branch> once imported> · <worktree and scratch paths, if any>
- Partial <pack> · <checkpoint ref or path, reason for keeping it, and next step>

## Needs design review (left unmerged by a routine window)
- <pack> @ <branch> — <the question>

## Owed (declared by a contract, not yet built)
- <what> — owed by <task>; needed by <task>

## Close checklist
- [ ] full gate on main · [ ] full-loop phone check · [ ] code review · [ ] DESIGN §11 / TECH §7 · [ ] plan State + roadmap row · [ ] ledger clean · [ ] worktrees, refs and handoffs reconciled · [ ] CI deployed

## Open questions for the player (defaults held)
- <question and default>
## Rough edges
- <current verification gap or blocker, including pending cleanup with exact resource, owner and next action>
## Continuation prompt
`/implement by docs/plans/<plan>.md`
```

## Log: `docs/plans/<plan>-log.md`

Append-only, one line per merged task. Keep the table format so IDs can be matched by script.

```markdown
| ID | Commit | Model / effort | Returns | Usage Δ | Note |
|---|---|---|---|---|---|
| BF-3 | 1a2b3c4 | Sonnet / medium | 0 | ~7% | ring queue and hum; cap wired from battle.ts |
| BF-4 | 5d6e7f8 | Sonnet / medium → high | 1 | ~5% | cap sweep; escalated after a missed case |
```

**Returns** counts review rounds that sent work back (0 = merged on the first report); write an escalation as `from → to`. Usage Δ is per pack when tasks cannot be told apart: put it on the pack's last row. These two columns are how model and effort choices get judged, so fill them every time. Every row has all six cells, and task rows go in the Tasks table only; the ledger script fails on a row that breaks either rule, so run it after adding rows.

Usage readings go in a second table (time, Claude 5h % / weekly %, Codex 5h % / weekly %, action), one row per spawn and merge batch; `get_usage` (or `node .claude/skills/implement/usage.mjs`) gives both.

## Spawn prompt

In Claude, spawn the `pack-worker` agent (`.claude/agents/pack-worker.md` holds the standing rules: start, ownership, verification, commits, report; it runs in its own worktree) with the role's model and effort from the skill's table, and send only this brief. For a brief stored in the briefs file, paste its text into the prompt; don't send the agent to read the file. In a runtime without agent definitions, paste the body of that file first.

```
Pack <name> of docs/plans/<plan>.md: tasks <ID> → <ID> → <ID>.
Base commit: <sha of main when you spawn>. Budget: <90 min pack, 30 min per command>.

Read: <plan rows / section>; <design section>; pattern: <file to follow>.
Own: <files and directories>.
Contract (on main):
<signatures, invariants, ordering rules, quoted>
Owed by this pack: <items from the status file's Owed list, or "nothing">

Done when:
- <ID>: tests named <…> pass; <other observable result>
- <ID>: …

Verify: `<the pack's test command>`
<if needed> Scratch and handoff directory: <exact path>.
<UI only> Phone check: yes, port <519x> | no (the orchestrator checks this wave's screens)
<if it applies> Sims: run `<path>` for task <ID>. (Always, for a task that opens a district or changes the default party, habits or rules.)
```

For a **Wave 0** pack, replace Contract with: "Define <owned contracts>. Report the public interfaces, the invariants, the integration risks, and everything you declared that later tasks must fill in (the Owed list)."

## Standing-rules preamble (runners without an agent definition)

Paste this before the brief for any Codex run and for any `spawn_subagent` that cannot name `pack-worker`. Also paste the [worker addendum](#worker-addendum) for every Tandem Git worker. Fill in `<branch>` and keep the applicable startup and commit rules. Tandem with `git: true` (any runner) uses **Tandem clone** and **worker commits**. The Codex CLI uses **prepared worktree** and **orchestrator commits**. Fill in the absolute `<path>` for a prepared worktree.

```
You implement one PACK of an implementation plan in The Apprentice's Notebook. Standing rules (the brief wins where it differs):

START
1. <Tandem clone:> Work only in the clone you start in. Check its root and HEAD with Git and create <branch> from that HEAD. Use the starting commit as the base. Use the brief's offline dependency setup when needed.
   <Prepared worktree:> Work only in <path> on <branch>, with dependencies already installed. Check the worktree root and branch before editing.
2. <Tandem clone:> Keep commits local on <branch>; Tandem imports the branch when you finish. <Prepared worktree with worker commits:> Run `git merge --ff-only main` and report if it fails. <Orchestrator commits:> Use read-only Git commands such as status, diff and log. The orchestrator handles Git writes.
3. Read AGENTS.md and only what the brief lists. Not the status file, the build log, or whole design docs.

WORK
- Tasks in order. <Worker commits:> One commit per task. <Orchestrator commits:> Finish each item with its tests green and list its changed files by task.
- Edit only the files you OWN. An OPTIONAL field, parameter or registry entry in another file is allowed when the task needs it, behaviour without it is identical and existing tests pass unchanged: do it and list it under Proposals. Anything more (changed behaviour, a changed test) leaves THAT ITEM undone: say so, and carry on with the other items instead of stopping the pack.
- Time budget: the brief gives a wall-clock budget (default 90 minutes for the pack, 30 per command). Shard longer runs by district with separate logs and `*_SEEDS=10`. At the budget or a checkpoint request, record your partial work and report which shards finished.
- For a red gate outside your files, describe the failure and record verified partial work.
- Stopping early. <Worker commits:> Commit what you have as `wip(<area>): <ID> <what is missing>`. <Orchestrator commits:> Leave the files as they are and say what is missing.
- No balance tuning. Don't edit DESIGN.md, TECH.md, docs/design/*, the roadmap or the status file. No refactors beyond the tasks.
- src/engine is pure deterministic TypeScript (strict, no `any`, randomness only through engine/rng.ts). A behaviour change ships with a test that fails before the fix.

VERIFY
Before each commit (or item): the brief's Verify command with --reporter=dot and `pnpm exec tsc --noEmit`. Before your last commit (or the end): run `pnpm check:fast` when other workloads are idle. If capturing output, write it to the pack's scratch directory. On failure, inspect `FAIL` names first and rerun heavy timeouts individually. Run tests/sim/ only by brief.

COMMIT (worker commits only)
Stage explicit paths, never `git add -A`: `<type>(<area>): <ID> <summary>` with a body of what you built and the test names, ending with the attribution line the session gives.

REPORT
Stop the jobs and previews you started once their checks finish. Save required evidence and checkpoints. Delete consumed scratch files and report exact paths for any handoff that still needs review, import or upload. Leave the worker checkout and exported commits to the orchestrator or runner.
Once, under 200 words, unverified items first: the branch name for worker commits, per task the commit (or files changed) and the test summary line; what is not done and the exact next step; PROPOSALS (each rule you decided that the brief did not, one line with the reason).
```

## Worker addendum

Every Tandem Git worker brief names the starting SHA and the branch. Paste the applicable lines below, even for a task-specific preamble.

- **Tandem Git worker:** Commit on the named branch (it need not be exported by hand). Tandem imports every committed branch as `tandem/<sid>/<branch>` when the run ends, including on failure, pause or stop, and the report lists each branch, its tip and its commit count. A worker that stops early still commits `wip(...)`. Report `0 commits` explicitly when there is nothing to import. The orchestrator reviews and merges from the main repository and never fetches from a clone folder. A Codex worker that needs the network is spawned with `network: true`; without it, hand the networked step to the orchestrator.
- **CLI fallback:** After each commit in the prepared worktree, the orchestrator exports `<base>..HEAD` with `git format-patch --binary --stdout` to `checkpoint.mbox` in the pack's scratch directory. Import with `git am --3way`. The worker reports verified paths and any partial work.
- **Art anchors:** Before spawning, verify every reference exists at the base SHA. Name each exact path in the brief, such as `art-src/anchors/study/header-v1.webp`. Resolve paths in the worker's checkout for the image tool. Use the checked filenames in place of wildcard or assumed suffixes.
- **Art worker:** Use offline dependencies as described in the [art handoff](../../../docs/plans/ux-art-briefs.md). Commit accepted assets, sidecars and their `art-src/MASTERS.json` records. Save accepted native masters and the processor's exact `rclone copyto` lines in the named raw handoff directory (one upload line per master in `MANIFEST.md`). Checkpoint assets and masters as they pass. Run `pnpm exec biome format --write art-src` before the gate. For a raw-only brief or failed offline processing, hand off raw paths and processing commands for the orchestrator to ship. Report explicitly when there are zero commits to export.
- **Art orchestrator:** Upload the masters and compare each remote SHA-256 (`rclone cat` piped to `shasum -a 256`) with its record before integration. Review the imported Tandem branch. For a CLI fallback, apply its mbox in a fresh worktree. Union `MASTERS.json` by `file`, retaining order and appending only new records. Run `pnpm exec biome format --write art-src` before the gate. For a raw-only handoff, process the raws, commit the checked assets and records, and integrate that commit. Export a binary mbox for a CLI handoff.

## Messages to a worker (`message_subagent`)

Send with `message_subagent` (`sid`, `message`). It steers an active turn, queues for the next turn, starts a turn for a waiting worker, and reopens the same session for a paused, stopped or finished one. It returns a receipt at once, so the reply arrives as the worker's next report. For a checkpoint: send **Checkpoint and report**, wait for the report, then message again to continue.

**Grant (an additive edit outside Owns)**
```
Granted for <ID>: you may edit <file> (<the one field, parameter or entry>).
Additive and optional only; behaviour without it stays identical; existing tests pass unchanged.
Any test you have to change goes in your report as a Proposal.
```

**Return (once per pack)**
```
Review of <pack>: <n> changes needed before merge.
1. <what is wrong> → <what it must be> (<why>)
2. …
Fix these, rerun the pack's tests, commit, and report once more.
```

**Reduce scope (Narrow)**
```
Usage is tight. Finish the task you are on with the smallest change that meets its Done-when:
no refactors, no extras. Commit your green state now. Don't start the pack's next task.
```

**Checkpoint and report (Hold)**
```
Usage limit is close. Finish only the step you're on, get your tests green (or revert the step),
commit, and report now: done, not done, the exact next step, Proposals. Start nothing new.
```
