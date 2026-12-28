# Playtest inbox

Notes sent from the game while playing. This branch is never merged and nothing deploys from it.

- `playtest/inbox/<id>/`: one note. A folder without `note.json` is still arriving.
- `playtest/kept/`: pictures words could not replace.

Triage turns the notes into `docs/feedback/playtest.md` on `main` and then empties the inbox.
How: `.claude/skills/triage-playtest/SKILL.md` on `main`.
