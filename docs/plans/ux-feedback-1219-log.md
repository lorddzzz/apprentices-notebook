# UX feedback 2026-12-19 build log

## Tasks
| ID | Commit | Model / effort | Returns | Usage Δ | Note |
|---|---|---|---|---|---|
| UF-4d, UF-4c, UF-6e | see git log --grep UF-4d | Sonnet / high | 0 | ~10% | letters swept; ghosts; reading button as SpellCard |
| UF-8a, UF-10b, UF-4b | see git log --grep UF-8a | Codex sol / high | 0 | ~12% | whole map fits; notice in message line; full check green in worker |
| UF-7, UF-11 | see git log --grep UF-7 | Sonnet / high | 0 | ~6% | find fits at 375x812; briefing map fits |
| UF-3, UF-6d | c069fed5 | Sonnet / high | 0 | ~6% | tile on paper + stamp; SpellCard in lists and chain bar |
| UF-1, UF-2 | c8d098a5 | Sonnet / high | 0 | ~6% | 12px band all edges; pageBalance.ts removed |
| UF-6a, UF-6b, UF-6c | f3ddc643 | Sonnet / high | 0 | ~25% | all rune kinds summarise statically; pull/heal unused; dark shot missing |
| UF-10a, UF-9a | see git log --grep UF-10a | Codex sol / high | 0 | ~10% | trail + live number; tile is Return to Sender, no turning tile in base |
| ART-1 | art-merge (git log --grep ART-1) | Codex astra / medium | 0 | n/m | turntable, mirrored SVG; CCW mirror unverified in game |
| ART-2 | art-merge (git log --grep ART-2) | Codex astra / medium | 0 | n/m | rune tile paper; masters verified |
| UF-0 | 55512240 | Haiku / high | 0 | ~4% | MemberBadge; dark screenshot missing (no theme switch) |

## Usage
| Time | Claude 5h / wk | Codex 5h / wk | Action |
|---|---|---|---|
| 2026-12-20 start | 2% / 2% | 0% / 0% | baseline |
| 2026-12-20 +40m | 6% / 2% | 31% / 5% | merge UF-0, spawn SP (sonnet) |
| 2026-12-20 +75m | ~8% / 2% | n/m | merge ART, spawn S (sonnet) |
| 2026-12-20 +2h | 35% / 5% | 41% / 6% | merge P, gate green (9365), spawn B (sol) |
| 2026-12-20 +3h | 36% / 4% | 42% / 7% | merge SP, spawn T (sonnet) |
| 2026-12-20 +4h | 42% / 5% | 46% / 7% | merge S, spawn N (sonnet) |
| 2026-12-20 +5h | ~45% / 5% | ~47% / 7% | merge N, spawn BS (sonnet) |
| 2026-12-20 +6h | 85% / 9% | 74% / 12% | merge BS (sonnet) + T; full gate green; Claude Narrow -> review spawned on Codex |
