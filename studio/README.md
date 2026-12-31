# The night studio

One idea goes in at night. A builder makes it in a clone, simulated players try it, and it goes back until it holds or the limits run out. In the morning there is a branch, a playable build and a one-page report. `main` is never touched.

```
idea → build → guard → checks → look → play → judge → report
          ↑_____________ sent back _____________|
```

- **Build:** any agent that can read a brief. It sees the idea, the rules and what came back; never how it is judged.
- **Guard** (`guard.ts`): only `src/`, `tests/`, `docs/`, `DESIGN.md` and `TECH.md` may change. Tests can't be deleted, thinned or switched off. Edits to old tests, recordings and shared game code are listed in the report.
- **Checks:** types, style, tests.
- **Look** (`look.ts`, `carry.ts`): the real game is built and each new or changed room is opened in Chrome at phone size. An error on the page, a missing file, a room that never shows or a screen wider than the phone sends it back, unless the old game has the same fault. The pictures go in the report. 224 fights saved in the old game are opened in the new one: one that no longer loads sends it back, one that would start over is reported. Without Chrome this machine skips the pictures and the report says so (`STUDIO_CHROME` names one that is not on the path).
- **Play** (`run.ts`, `players.ts`, `watch.ts`): the old and the new game are bundled side by side. New and changed rooms are played on both, with starting pages and with two-spell pages. One untouched room per depth is played too, to catch a rule change nobody meant.
- **Judge** (`judge.ts`, `fit.ts`): complaints are measured, not written by a model. A changed room is held against its old self; a new room against its siblings, and it is only odd if it is odd next to every one of them. Whatever stands out is played again on other seeds and has to show again.
- **Report** (`report.ts`): numbers behind each line, at most three decisions, and what was not checked.

The players and the judge always come from the checkout that runs the night, never from the night's branch.

## The players

| Player | Plays like |
|---|---|
| novice | Takes the first thing that hurts a foe, forgets what the foes will do |
| greedy | Best result this turn |
| careful | Best result after the foes have answered |
| tinkerer | Likes the biggest chain |
| sitter | Does nothing for four rounds: what the room does by itself |
| onetrick | One spell or basic action, over and over |

What they can say: broken, harder, easier, slog, nothing to do, fewer choices, one answer, flat chemistry, unfair (hurt while the party card showed no danger).

What they can't: whether it is fun, whether a screen is clear, how it looks, bosses, whole trips, other parties.

## How far to trust them

Problems and harmless changes are planted on purpose (`plants.ts`, `heldout.ts`, `blind.ts`) and scored with `studio score`. `heldout.ts` and `blind.ts` were written by an author who had not seen the judge. Once a set has been used to improve the judge, its score only shows that nothing got worse; a new claim needs a new set.

On the last set nobody had tuned on (23 problems, 16 harmless edits, judge frozen first, scored once, 2026-12-30):

| | Named the problem | Noticed something |
|---|---|---|
| Glaring | 8 of 8 | 8 of 8 |
| Clear | 5 of 8 | 6 of 8 |
| Subtle | 3 of 7 | 5 of 7 |
| **All** | **16 of 23** | **19 of 23** |

False alarms: 1 of 16 harmless edits (1 of 122 rooms), and 0 of 74 rooms played again on other seeds. Missed most: small losses of choice (a prop pushed into a corner, a poor start tile) and slightly different numbers. A new room has only its siblings to be held against, so that verdict is weaker than one on a changed room.

Model players reading single fights were tried first: about 39k tokens a fight, and at medium confidence or more they caught 3 of 10 planted problems, though one of them spotted a real bug nobody had planted (a foe whose hit the party card doesn't announce). They are still here (`play.ts`, `playtester.md`) but no night uses them.

Three trial nights changed the judge once: it called a re-laid room a slog because players did more in it, though they won more often in fewer rounds. More to do now counts against a room only when nobody finishes it sooner or more often. The last set, played again with that rule, gives the same result in every room.

## Commands

```sh
node studio/night.ts start|next|built|run|report|show  # a night; see .claude/skills/night-studio
node studio/night.ts tonight --ideas <folder>        # for a clock: finishes a cut-off night, else takes the first idea
node studio/build.mjs <checkout> <out>               # bundles the players with that checkout's game
node <out>/studio.mjs score --set tuning|held|blind  # plants problems and counts what is caught
node studio/night.ts show <night folder>             # the report and the build on the home network, with "Play this room"
node <out>/studio.mjs audit                          # rooms that stand out in the game as it is
```

## Running it from a clock

Nothing in the repository starts a night. When the player wants one, a timer on the machine runs `git pull` and then `tonight`. Each idea is a short `.md` file in the ideas folder (`../night-studio/ideas` unless told otherwise) and leaves it when its night starts, so an empty folder means no night. One night runs at a time.

Give it a machine user of its own that is not signed in to GitHub. The repository is public, so it can still pull, and then no builder can push whatever it tries.
