# Desktop Credits and Study menu

Source `96bc268`, with app and art through `0191797`. Tandem Chromium at 1000×900, mouse, with a 480 px app column centred between x=260 and x=740.

- **Credits.** Opened the `credits-full` fixture, paused and scrolled to the end. The final line “The rest is yours to draw.” and **Back to the study** fit inside the column. [Credits screenshot](ux-desktop-credits-end.png)
- **Study About.** Opened `study-unlocked`, dismissed the fixture’s initial rumour with Escape, and opened Menu → About. Preview mounted the build line in the DOM, but the visible sheet collapsed to the title bar. Clicking the Study below the header did not dismiss the menu. Clicking the exposed scrim within the header did and returned focus to Menu. [Clipped About sheet](ux-desktop-about.png)

`MenuSheet` is an AppHeader sibling inside the positioned HomeStrip wrapper. The Study adds a positioned AtticHeader wrapper. The About result is consistent with the menu overlay measuring the wrapper instead of the screen.
