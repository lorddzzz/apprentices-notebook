# Usage pacing

Subagents share the orchestrator's usage window. Commit checkpoints and the status file so that a cutoff loses nothing.

## Measure

In Tandem, call the **`get_usage`** tool first (every chat agent and worker has it, no board needed). It lists plan usage per agent and account, marks your own account and the limit currently binding, and gives each reading's age and reset time; a failed refresh returns the last reading with the reason, so check the age before trusting it. Elsewhere, or for a runner `get_usage` does not cover, run `node .claude/skills/implement/usage.mjs` (`--json` for scripts): it reads both tools' 5h and weekly use. A missing reading is `unknown`.

Read usage **at each spawn and each merge batch** (the SKILL's spawn gate makes this one step with the Running count and a Usage-table row; skipping it was the main process miss of the device review 3 build), and once more if agents have run 20 minutes without a report. Each reading is a turn (and the Claude reading itself costs a little), so don't poll.

`rate = Δused% / Δminutes` from two readings of the same tool in the same window, and `projected = used% + rate × min(minutes to reset, 30)`. Each tool has its own window and its own reset time: apply the zones to each tool separately.

The first reading after a spawn overstates the rate (agents read their context all at once). Don't hold on it alone; take a second reading ten minutes later.

Planning figures from the log: one agent burns about 0.4 %/min, three about 1 %/min. A task costs roughly S 3 %, M 8 %, L 15 % of 5h; a pack costs about two thirds of its tasks' sum. Before spawning a strong design agent, add its estimated cost to projected use from work already running. The 2026-11-29 Opus-high design was logged at ~25 points. Allow for lag and defer if it won't fit the player's limits.

## Route by headroom

Before a spawn, read both tools and apply the player's session rules first.
1. Filter for access. Use Claude for browser and autofixer work. A Codex worker has no network unless the spawn passes `network: true` and Tandem's setting allows it.
2. Apply each runner's 5h zone and weekly limit. Prefer lower projected use and split concurrent packs across eligible runners.
3. Record both spawn and report readings in the log's Usage table and each pack's Δ on its row.

## Zones

| Zone | Projected 5h (Claude / GPT) | Action (per tool: a tool in Narrow or worse gets no new pack of that size; the other tool keeps going) |
|---|---|---|
| Normal | < 80 % | Start any pack that fits |
| Narrow | 80 – < 90 % (GPT < 89) | Start only S or M work where the session allows. Send the Reduce-scope message with `message_subagent` |
| Wrap | 90 – < 96 % (GPT 89 – < 95) | One agent at most; merge what arrives; commit Next |
| Hold | ≥ 96 % (GPT ≥ 95) | Start nothing. Message each worker for a checkpoint (wrap up and report, then message again to continue after the reset), commit and push status, end the session |

At Wrap in Claude, do cheap orchestration work (records, briefs, Close). Start small work only if the player allows it. In GPT, start only work that fits below 95 %.

Before any step above 90 %, make sure the last checkpoint and Next are committed. At Hold, finish cleanup for resolved packs and record the artifacts needed by paused packs. Cancel a wake-up owned by this run when it has been replaced, the work is done, or the player cancels it.

## Reset and weekly guard

Tandem handles a **known** reset by itself: it pauses the worker or ends the chat turn with the reset time, waits until 30 seconds after it without spending retries, and survives a restart (resets more than 12 hours away pause or end instead, and an unknown reset uses the normal retry). `Retry now` tries immediately. Still commit Next first. At Hold, record the reset time and the exact Next, schedule a wake-up for reset + 1 minute when the runtime supports it and the player's rule allows another window, and end the session. Use a scheduler that starts a **new** session with the continuation prompt (in Claude, a scheduled task; `CronCreate` is session-only and resumes the old session with its whole history, so use it only when nothing else is available and say so). Otherwise report the reset time and stop; never claim a resume is scheduled when it is not. The wake-up starts a fresh session from the continuation prompt: reread the status file, recheck usage, and give any replacement agent its exact continuation point.

The player's session rule decides how many windows to run. Without one: above about 85 % weekly usage, finish the current packs, update the records and ask before starting another window. Never auto-resume above 95 % weekly.
