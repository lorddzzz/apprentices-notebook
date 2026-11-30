# Shared Sheet keyboard verification

Reviewed worker commit `2a71ce9`. The shared Sheet retains its positioned overlay and adds a stack for keyboard handling. It focuses the open panel and restores focus to the connected opener when closed.

| Tandem Preview check | Result |
|---|---|
| Set out, 375 × 812 | After tapping The Seam, focus was inside Set out. Tab reached Close, Shift+Tab wrapped to Set out, and Tab wrapped back to Close. Escape and tap-out each closed the dialog and restored focus to The Seam. [Screenshot](ue-sheet-focus-phone.png) |
| Stacked household, 1280 × 800 | Completing Handover, opening the household, and opening Marit moved focus to her dialog. One Escape closed only Marit and focused her card. The next Escape closed the household and focused its opener on the Study screen. |

The worker's `pnpm check:fast` passed. The parent reran the shared component tests. Tandem exposes tap and click; handle swipe, screen-reader announcements and physical iOS focus behavior remain unchecked. The whole-file Svelte autofixer was unavailable in the parent session.
