---
name: implement
description: Execute or resume a larger feature from an implementation plan in docs/plans/, using subagents, a committed status file, and usage-aware pacing. Also creates a plan when implementation is requested without one.
---

# Implement a feature

You are the **orchestrator**. You own contracts, briefs, reviews, merges and records. Subagents write the code. Batch spawns and verification to conserve usage.

## Pick the size first

| The work is | Do this |
|---|---|
| **Small** (up to about 5 tasks, one area) | No status file or log. Do it directly, or spawn one agent with one brief. Run the fast gate, review, commit, then the Close steps that apply |
| **A plan** (one `docs/plans/<feature>-plan.md`) | Everything below, with `<plan>-status.md` and `<plan>-log.md`. A single worker can use a branch `build/<plan>` in the main checkout if its runner supports that workflow and you leave the checkout free for it. Tandem’s Git workers (any runner) use a clone even for one worker. Use separate worktrees or worker clones when workers overlap |
| **A program** (several plans) | Everything below, with one status file and one log for the whole program and a boundary map of which plan owns which system |

## Start or resume

1. **Resume:** read the status file only (never the log) and check `git status`, `git worktree list` and recent commits against it. Correct stale entries, retry any pending [resource cleanup](#resource-cleanup), then continue from **Next**.
2. **No plan:** project usage before spawning the strongest available model at high effort with [plan-template.md](plan-template.md). The plan states settled rules, open Proposals, contracts and tasks grouped into packs with ownership, dependencies and named acceptance tests. Summarize it and get the player's go unless already authorized.
3. Design wins over the plan. Resolve conflicts with the player through `design-round`, or follow the autonomy log when they are away.
4. Create the status file from [templates.md](templates.md) and commit it before spawning.
5. Read [usage-pacing.md](usage-pacing.md) and record the usage baseline.

## Packs, not tasks

A **pack** is one agent run: two to four tasks that touch the same files, done in sequence, one commit each. Packs running at the same time own disjoint files. Spawning has a fixed cost (the agent reads the project rules, the plan and the code around its task), so pay it once per area, not once per task.

- Write the window's packs up front: decide the two or three to run, write their briefs, then spend the window merging and recording.
- Run **two or three** agents at a time. Run slow sims and sweeps one at a time, and reserve an idle machine for gates. A plan's wave diagram saying "4 packs" does not lift this cap: start the third and fourth when a slot frees.
- **Spawn gate: one step, every spawn.** Before each `spawn_subagent`, do these together, never one without the others: (1) count the status file's Running lines and stop at three; (2) call `get_usage` and apply the [zones](usage-pacing.md#zones) to the runner you are about to use; (3) add a row to the log's Usage table (time, both tools' 5h and weekly, action). Do the same after each merge batch. A log row whose Usage Δ you did not measure from two readings is written `n/m` (not measured), never an estimate. A player rule about runners (for example "no new Claude subagents") goes in the status file's Session rules and is re-read at this gate.
- **Wave 0** (shared types, contracts, stubs) is its own pack and merges before anything that depends on it. Do it yourself when it is small or needs the player.
- **Engine work is tests-first.** Its Wave 0 also writes the acceptance tests for the packs that follow: scenario tests asserting the settled rules, marked `it.fails` (or `it.todo` where the setup cannot exist yet), named by task ID. A later pack is done when its tests pass with the marker removed and unchanged otherwise; a test it had to change is a Proposal in its report. Review then reads the test diff, which is small.
- **UI work is not tests-first.** Its acceptance is a list of states to show (screen, data fixture, light or dark) and what must be visible in each, checked on screenshots. App-layer logic behind a screen (view models, projections) is engine-like: test it first.
- A pack starts as soon as what it depends on is merged. Order by critical path, then risk: work that could change the plan (a spike, a go/no-go) runs before content that assumes its answer.

### The brief

Spawn the `pack-worker` agent with the brief in [templates.md](templates.md). The agent's definition carries the standing rules and its worktree isolation, so the brief holds only what differs per pack. For other agent types writing files concurrently, use a Tandem Git worker (`git: true`), request `isolation: "worktree"` where supported, or prepare a separate pack worktree as described under Runners. A good brief lets the agent start without exploring (and names the **base commit** the pack starts from, so an exported patch applies cleanly on `main`):

- **Owns:** the exact files or directories. Everything else is read-only. For a pack that changes authored numbers, also list the tests that pin the old values (`grep` the old numbers across `tests/`) and put them in Owns: a pack that leaves them red cannot pass its own gate, and a fix pack is a second spawn. Before writing this list, trace the task through the code: where the new behaviour is called from, which shared type or registry it must touch, which tests and fixtures it will change. A brief whose Owns list was guessed from the plan stops its pack before the first commit.
- **Read:** at most three things: the plan rows, one design section, and **one pattern file** to copy (the nearest finished example).
- **Contract:** the signatures and invariants it must keep, quoted in the brief, not "see the plan".
- **Done when:** a list of test names that must exist and pass, plus screenshots for UI. Never a win rate or other balance target unless the project's rules allow tuning in this phase.
- **Verify:** the one command that runs the pack's own tests.

Size a pack to two to four tasks in one area: fold an audit or one-asset task into a neighbour unless it can run in a free slot at no extra spawn cost, and split one that adds a fixture, new art and two screens. A Codex brief says "one commit per task, or report why not", and review checks it. Store briefs for upcoming packs in `docs/plans/<plan>-briefs.md`, including the ones for later waves (write them before spawning, not inline in the spawn prompt) so another session can spawn them as written. Remove a brief when its pack merges, is rejected or is superseded. Move any still-open work to its current brief or roadmap entry first.

### Model choice

Start at the role's first setting; move to its escalation only after a failed review. Hybrid, decided after the calibration window (2026-11-21: Sonnet high and Sol 6.2 high packs merged with 0 returns; Terra's one pack returned nothing; an Opus-high design window wrote the briefs that let F1 and F3 land clean): **design work on Opus high, packs on Sonnet high or Sol 6.2 high, Terra only for content from a precise spec.** The log's Model and Returns columns keep judging it.

| Role | Claude | GPT | Use for |
|---|---|---|---|
| **Fast** | Haiku 5.5 high | Luna 6 high (`gpt-6-luna`) | Content and data from an approved text or a precise spec, pattern-following screens, log and fact gathering |
| **Default** | Sonnet 5.5 high (`sonnet`) → Opus 5.5 medium | Sol 6.2 high (`gpt-6.2-sol`) → Sol 6.2 xhigh | Most packs: engine logic with tests already written, Svelte screens, tests, refactors, debugging |
| **Strong** | Opus 5.5 high | Sol 6.2 xhigh | A Wave 0 with no template to follow, hard algorithms, cross-cutting refactors |
| **Routine orchestrator** | Sonnet 5.5 medium | Sol 6.2 medium | See "Two kinds of window" |
| **Design orchestrator, planner** | Opus 5.5 high, one window per wave (docs only, no sims) | The strongest model available, high effort | Planning, briefs with traced Owns and held defaults, bug diagnosis from code, Wave 0 and Close reviews, audits |

- **Spread by task type** within the player's rules: prefer Codex Sol for long sweeps, Claude for edit-heavy packs. If both fit the task, shift work when one is past 50 % and the other under 30 %.
- A Fast pack that fails review moves to Default; it does not get a second Fast attempt.
- Pass the role's model and effort when spawning (see Runners below; `pack-worker`'s own default is Sonnet 5.5 medium). Don't restart a running agent to change its model.
- Record the model, the effort and any escalation in the log row.

## Runners: Claude, Codex and others together

Tandem (the AI Whiteboard app) runs the workers. Split concurrent packs across eligible runners with headroom ([usage-pacing.md](usage-pacing.md)).

| Runner | How to spawn | Commits | Has |
|---|---|---|---|
| **Tandem Git worker** (Claude, Cursor, pi or Codex) | `spawn_subagent` with `git: true`, the `agent` and the table's model and effort | **The worker** commits in its own clone, cut at the chat repository's current commit. Tandem imports the branches as `tandem/<sid>/<branch>` before it delivers the report | Claude: Svelte MCP (autofixer), browser tools. Codex: local editing, tests and app tools; no network unless the spawn passes `network: true` |
| **Claude `pack-worker`** | The `pack-worker` agent where the runtime has agent definitions (worktree isolation) | The agent, on its branch | Everything the session has |
| **Codex via the CLI** (fallback) | `node .claude/skills/implement/codex-pack.mjs <worktree> <prompt-file> --model <id> --effort <e>`, in the background | **The orchestrator** reviews, commits and exports in the pack worktree | Editing, tests and shell. No MCP servers |

Routing rules:
- Name board models as `list_subagent_models` lists them (Claude: `sonnet`, `opus`, `haiku`; not `claude-sonnet-5-5`).
- Route by capability first. Phone checks and the Svelte autofixer go to Claude. A Codex worker that needs the network (registry installs, archive uploads) gets `network: true`; the setting *Codex worker network* in Tandem defaults to Never and rejects the spawn, so when it does, give that work to Claude or do it yourself. Check offline dependencies before assigning Codex local processing.
- Prefer Tandem Git workers. **Commit every input the worker needs before spawning** (briefs, fixtures, anchors) and check `HEAD` is the intended base: the clone is cut from the committed HEAD, not the working tree. Give the branch, base and [worker addendum](templates.md#worker-addendum) in every brief.
- Workers can be messaged after spawning, so a brief no longer has to carry every handoff instruction, but it still states partial-work rules in case a worker dies.
- If the Git spawn is unavailable or fails before doing work, record the CLI fallback. Run `git worktree add .claude/worktrees/pack-<x> -b build/pack-<x> main` and install dependencies there with `pnpm install --frozen-lockfile --prefer-offline`. Give the absolute path and the orchestrator-commits preamble. Use the prepared-worktree preamble for Claude without `pack-worker` as well.
- Existing Docker-backed Claude accounts need a one-time Tandem restart before they can run Git workers. Clones live in `tandem-worker-clones`; older clones still resume and import. Never fetch from a clone folder: use the imported `tandem/<sid>/<branch>` refs.

## Verify in tiers

Verification is the largest avoidable cost. Each tier runs once, at its own level.

| Who | Runs | When |
|---|---|---|
| Agent | The pack's own test paths (quiet reporter), plus the typecheck its files need | Before each commit |
| Agent | The fast gate (`pnpm check:fast`) | Once, before its last commit |
| Orchestrator | The fast gate on merged `main` | Once per **merge batch** (everything that reported since the last run), not per merge |
| CI | The full gate (`pnpm check`) | On push; **read the last run's result before the next push** (`gh run list --limit 3`) instead of repeating it locally |
| Orchestrator | The full gate locally and a full-loop phone check | Only at Close |

- Run the gate alone, with other packs, dev servers and sims idle. Log the output and read the tail on success. On failure, read the `FAIL` names first, then the relevant diagnostics. Rerun named heavy timeouts alone with `--testTimeout=400000`. Fix recurring timeout failures or move the tests to the slow tier.
- Push once per merge batch, records included, so CI finishes on a commit instead of being cancelled by the next push. Hold every push until the batch's last merge and record are in; a second push inside a CI run cancels it (it happened three times in the calibration window).
- **A Claude pack runs `pnpm check:fast` to the end before it reports**, and a pack that changes authored numbers also runs the tests that pin them (see Owns). CAL-2 and CAL-3 skipped this and left 17 red tests for a fix pack.
- The slow sims run only in CI, so a red run is the only signal that a pack broke them. A red run is a fix pack in the current wave, started before any new pack. A pack that changes what the sims can reach (opens a district, adds a member, a habit or a rule to the defaults) names the sim files to run in its brief.
- **Phone checks.** A pack that adds a new interaction (a gesture, a new control, an animation that carries meaning) verifies it itself at 375×812 before reporting. A pack whose screens follow an existing pattern (another district's banner, card or token) does not start a browser: you check all such screens together, once, when the wave ends, and fix small defects yourself.

## Time-boxes and sharded sweeps

A calibration or sweep pack once sat three hours in one household-sweep process and was stopped with its work unmerged. So:
- **Every brief states a wall-clock budget** (default: 90 minutes for a pack, 30 minutes for any single command). A command that would exceed it is **sharded**: one run per district or lineup, each in the background with its own log and its own cap, `HOUSEHOLD_SEEDS` (or the sim's seed variable) **at 10, not 50**, and the pack reports the shards that finished. A full-seed run is a nightly CI job, not a pack's gate.
- At the measurement budget or after 20 minutes without sim log growth, request a checkpoint where messaging exists. After five minutes, stop the pack and review its imported branch (CLI fallback: use the exported patch). Record partial results in the log.
- **Checkpoint in the worker branch.** Tandem imports committed checkpoints when the worker stops. For CLI fallback, the orchestrator exports the verified checkpoint with `git format-patch --binary --stdout <base>..HEAD > "$pack_scratch/checkpoint.mbox"`, where `pack_scratch` is the pack's dedicated scratch directory.

## Review, merge, record

When a pack reports:

1. **Import and review.** Read the report's imported branches (`tandem/<sid>/<branch>`, tip and commit count). Review in a detached worktree (`git worktree add --detach .claude/worktrees/review-<x> <tip>`), or review from the main checkout when it is clean. For a CLI-fallback pack, apply its reported `checkpoint.mbox` with `git am --3way`. Review tests, public contracts and UI screenshots against Done-when. Leave line-level review to Close.
2. **Art import.** Run `.claude/skills/implement/art-merge.sh <branch> <handoff-dir>` on a clean `main`: it merges the branch, unions `art-src/MASTERS.json` on `file`, formats `art-src`, uploads the masters from `MANIFEST.md` with `--s3-no-check-bucket` (plain `rclone copyto` fails with a CreateBucket 403) and compares each new record's remote SHA-256, then runs `pnpm art:check`. It exits non-zero on any mismatch; fix that before the gate. (`import-art.sh` is the older mbox variant for the CLI fallback.) Manual steps, if the script cannot be used: The worker commits accepted assets, sidecars and `art-src/MASTERS.json` records and stages masters and `rclone copyto` lines in the pack's raw handoff directory. The orchestrator uploads, checks the SHA-256 of `rclone cat` output against each record, then integrates the reviewed worker branch (or the CLI fallback patch). Resolve `MASTERS.json` conflicts by union on `file`, keeping existing order and appending new records. Run `pnpm exec biome format --write art-src` before the gate. Follow the addendum for raw-only handoffs.
3. **One return per pack.** Widen ownership for additive edits that preserve behaviour and tests. Park changes to rules, contracts, tests or fixtures under Needs design review. Send all corrections in one `message_subagent` call (it reopens a finished worker's same session, so the worker keeps its context). If the worker cannot be reopened, fix small issues yourself or rebrief larger fixes from its imported branch at the escalation setting.
4. **Squash-merge** one commit per task (in the log row, note the model, effort and how many times the work was sent back). Put the detail in the commit body (what was built, test names, accepted Proposals): `git log --grep '<ID>'` finds it later for free.
5. **Record** in the same commit: fill the six-cell log row and update Next, Running or partial, Owed and Rough edges. Usage Δ is report minus spawn, shared for overlapping packs. Record the result and any reusable evidence when a pack is rejected or superseded too.
6. Run the [resource cleanup](#resource-cleanup) as soon as each pack is resolved. Check usage (`get_usage`) after the merge batch.

## Resource cleanup

The creator owns short-lived resources until handing them off. The orchestrator owns the pack's final disposition. Record exact paths, branch tips and any running job or preview the next person needs. Use one named scratch directory per run (for example `mktemp -d "${TMPDIR:-/tmp}/notebook-<pack>.XXXXXX"`, with the pack name filled in) for disposable prompts, reports, logs, patches and handoff copies. Keep required evidence in Git and accepted native masters in the verified archive. Share a handoff path only when the recipient can read it.

- **After a check or handoff:** Save evidence and checkpoint any work needed by someone else. Stop servers, preview sessions, sim jobs and tabs started for the task when their last consumer finishes. Restore any shared settings you changed. Delete disposable logs, generated output and scratch checkouts once the result is recorded. A scratch clone used only to verify a committed SHA can go as soon as that check finishes. Check its status, refs, stashes and linked worktrees before removing its exact directory. Confirm that any history still needed has a ref in the source repository.
- **After integration:** Once the integration is committed and its reviewed diff is accounted for, remove the finished pack's clean worktrees with `git worktree remove <path>`, then delete its exact local branches with `git branch -d -- <branch>`. For a squash or cherry-pick, compare the worker's changes against the integration, account for any deliberate edits or omissions in the record, and recheck the branch tip and checkout before using `git branch -D -- <branch>`. Delete consumed handoff patches, prompts and reports. Remove raw handoff copies once the archived bytes match their recorded hashes and the accepted assets and manifest are committed. CI, deployment and playtests can use the integrated SHA and recorded evidence.
- **After rejection or replacement:** Record the disposition and preserve any material needed for follow-up. Close the run and remove its temporary resources once there is no pending return or consumer. For paused, blocked or undecided work, keep a verified checkpoint and the minimum artifacts needed to resume. Keep anything needed across sessions in a ref, archive or durable handoff path. Record the exact ref or path, why it is needed, and the event that releases it under Running or partial or Needs design review.
- **At resume, Hold and Close:** Reconcile recorded resources with Git and the runtime. Remove finished items from active status and cancel obsolete wake-ups owned by the task. Inspect `git worktree prune --dry-run --verbose` for stale registrations before pruning and verify their paths are truly gone. Close with the current branch/worktree list and any retained or blocked cleanup recorded with its owner and next action. A cleanup failure need not stop independent packs.

Inspect staged, unstaged, untracked and ignored files before removing a checkout. If generated dependencies or outputs block normal worktree removal, remove the known generated paths from that checkout and retry. Treat unexpected files, active work and protected references as reasons to preserve the resource until its disposition is clear. Use exact refs and paths. Tandem manages its worker clones. Confirm that its imported ref and needed handoffs exist, clean the local imported ref when eligible, and use runtime controls for any supported worker cleanup. Keep documented references such as `ref/sm-6`, the reserved SM-6 branch and `ref/ua-pilot` according to their retention rules. Remote ref deletion requires separate authorization.

**Owed list.** Whenever a contract leaves something for later ("each district registers its frame when it runs", "BF-5 routes X before Y"), write it in the status file's **Owed** list with the task that must do it, and copy it into that task's brief. Fields that are declared and never filled are the commonest kind of hidden work.

Give the player a short update for each start, merge batch and usage change.

## Two kinds of window

Orchestration does not need the strongest model all the time. The orchestrator's context is re-read on every turn, so its model is the largest single cost.

| Window | Orchestrator | Does |
|---|---|---|
| **Design** | The strongest model available | Planning and replanning, Wave 0 review, writing the briefs file for the coming packs, the one return a pack is allowed when the problem is a contract or design question, Close reviews, audits |
| **Routine** | Sonnet 5.5 medium or Sol 6.2 medium | Spawns packs from the briefs file as written, checks reports against Done-when, runs the gates, merges, records, paces usage |

A routine orchestrator does not decide contracts or accept Proposals that change a rule. When a report needs that, it leaves the pack unmerged under **Needs design review** in the status file with the branch and the question, and goes on to the next pack. A program normally runs one design window, then routine windows until the briefs run out or the review list has three entries. One parked pack is not a reason for a design window while other briefs can run.

- When design is due, project the strong agent’s usage with [usage-pacing.md](usage-pacing.md). If it fits, spawn one high-effort agent in a worktree for docs only, merge its work and resume routine work. Record player questions in status with defaults held.
- A design window writes briefs for every pack it can unblock, not only the next wave, and traces each brief's Owns list through the code (see The brief).
- The status file's **State** line names which kind of window comes next. If the session's own model does not match it (a routine window on the strongest model, or a design window run directly on a cheaper one), say so in the first update and continue.

## Sessions

End the session at each Hold and start a fresh one at the reset, resuming from the status file. A long session carries its whole history through every turn (a routine orchestrator grows by about 60k tokens per window), and the cache does not survive a hold anyway. Tandem pauses workers and ends the chat turn by itself when a known plan limit resets within 12 hours (it resumes 30 seconds after the reset, survives a server restart, and `Stop` cancels the wait), so a reset inside that window needs no wake-up from you. Otherwise schedule the wake-up when the runtime allows it and the player's pacing rule says to continue ([usage-pacing.md](usage-pacing.md)). A wake-up that fires inside the old session is not a fresh session: prefer a scheduler that opens a new one, and otherwise tell the player the reset time and the continuation prompt.

## Close (a plan, or a wave of a program)

These steps are tasks: list them in the status file when the plan starts, so they are not forgotten.

1. On merged `main`: the full gate, and the feature's full loop at 375×812 with screenshots (`verify`).
2. One `code-review` of the plan's diff (or of each subsystem, for a program). Fix material findings; record the rest as follow-ups. If a player rule forbids Claude subagents (or Claude usage is in Hold) and Codex is allowed, run the review as a Codex Git worker (Sol 6.2 xhigh or the strongest allowed) with the diff range and the review checklist in its brief, and the autofixer gaps from the Owed list handed to a Claude run later. Never skip the review silently: if it truly cannot run, put it in the status file's Next with the reason.
3. Records: DESIGN.md §11 and the feature doc with the rules and accepted Proposals (marked *Proposal*), TECH.md §7, the plan's `State:` line, the roadmap row, and a short verification note. Run the ledger (`node .claude/skills/implement/ledger.mjs <log> <plan>…`): every task it lists as open or as "in the log's prose only" must be either done or in the status file's Next.
4. Reconcile remaining resources, briefs and status using [resource cleanup](#resource-cleanup). Push, and confirm CI deployed that commit.
5. Hand over what can be played, verification results, decisions, rough edges, usage, any outstanding cleanup, and two to four playtest questions about feel and direction.

At the start of every design window of a long program, run the ledger and read the Owed list. Drift is cheap to fix early.

## Experiments in progress (judge them in the log, drop what does not pay)

Each is tried from the next session on; record the result in the log's usage table or a row's Note, and move the winner into the rules above.

| Experiment | What to try | Judge by |
|---|---|---|
| **Sharded sweeps, 10 seeds** | Every sweep or calibration pack runs per-district shards at `*_SEEDS=10` with a cap per shard (Time-boxes above) | Wall time per pack against the old 50-seed runs (CAL-5 took about 3 h and never finished); do the 10-seed rates stay within the bands' noise? If a shard's rate swings more than 10 points on a rerun, raise that shard to 20 |
| **Automatic time-box for measurement packs** | Use the checkpoint and stop steps above | Packs that end with a usable patch vs packs lost; wall time in the log |
| **Spread by task type** | Long measurement and sweeps on Codex Sol, edit-heavy packs on Claude (Routing rules) | Peak of each tool's 5h use per window (the calibration window stayed under 50 % on both); returns per pack by tool |

