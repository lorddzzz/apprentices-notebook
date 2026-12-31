---
name: night-studio
description: Run one night of the night studio. Takes one idea, has a builder make it in a clone, has the simulated players judge it, sends it back until it holds, and leaves a branch and a one-page report. Use only when the player asks for a night, names an idea for tonight, or asks for a night's report.
---

# Run a night

One idea in; one branch and one short report out. [studio/README.md](../../../studio/README.md) says how the players work and how far to trust them.

**Only on request.** An idea in the roadmap or a playtest note is not a request. Never start a second night because the first one finished early.

## Steps

1. **Idea.** Write the player's words to a file, plus the roadmap row or note they point to. Add nothing. If they name several, take the first and say so.
2. **Start** on an up-to-date `main` with packages installed:

   ```sh
   node studio/night.ts start --idea <file> --slug <short-name> --rounds 3 --hours 6
   ```

   It prints the night's folder. If the idea asks for something the players would complain about (a harder room), add `--wanted harder`.
3. **Loop** until `next` prints `done`:
   - `node studio/night.ts next <folder>` runs the guard, the checks and the players, and stops at `needs a builder`.
   - Spawn one fresh builder with `brief.md` as its whole task and `work/` as its only folder. Give it nothing about how the players judge.
   - `node studio/night.ts built <folder> --minutes <n>` when it returns.

   Or let the runner do it all: `node studio/night.ts run <folder> --agent "claude -p --permission-mode acceptEdits"`. The brief goes in on standard input.
4. **Usage.** Read the limits before each builder ([zones](../implement/usage-pacing.md)). Out of headroom: stop. The night carries on from `night.json` later.
5. **Report.** Give the player `report.html` and the first lines of `report.md`; `node studio/night.ts show <folder>` serves it at home with a playable build. Read the branch's diff yourself first, and correct any claim in the report that the diff or the numbers don't bear out.

## What waits for the morning

Never merge, push, or open a pull request, and never answer one of the report's decisions, until the player says so. "Take it" means: apply the branch on `main` through the usual gate (`pnpm check`), record the design decision, close the roadmap row. "Drop it" means: remove the night's folder, and note why in the roadmap row.

## Never

- Don't change `studio/` during a night, or judge with a version from the night's branch.
- Don't set up a timer, or put ideas in the ideas folder, unless the player asks for it.
- Don't raise the round or hour limit of a running night.
- Don't fix real bugs the players trip over. Put them in the report.
