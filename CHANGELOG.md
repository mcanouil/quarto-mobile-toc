# Changelog

## Unreleased

- fix: A wrong option no longer makes Quarto 2 end with an error. Both versions of Quarto now show a warning and write the page. (#44)

## 0.4.2 (2026-12-31)

- fix: Add the contents button on Quarto 2, where the filter added nothing to pages with a table of contents. (#42)

## 0.4.1 (2026-12-30)

- fix: Keep the page complete when the `mobile-toc-close` text holds HTML such as `<!--` or `<script>`. (#39)

## 0.4.0 (2026-12-23)

- feat: Add the `--mobile-toc-pill-focus` property for the colour of the focus ring of the button. It defaults to `--mobile-toc-accent`, as before.
- fix: Show the button as an icon only on screens up to 400 pixels wide, so it covers less text. Screen readers still read its label.

## 0.3.1 (2026-12-23)

- fix: Show the table of contents itself in the sheet instead of a copy, so its links keep what other scripts add to them.
- fix: Add no button when Quarto shows its own table of contents on narrow screens.
- fix: Keep focus on the same link when the screen widens past the breakpoint with the sheet open.
- fix: Keep the page behind the sheet from scrolling while the sheet is open.

## 0.3.0 (2026-12-02)

- feat: Add the `enabled` switch to turn the filter off on a page.

## 0.2.5 (2026-11-15)

### Bug Fixes

- fix: Drop the room left for the contents button at the end of the page when it is printed. (#23)

## 0.2.4 (2026-11-15)

### Bug Fixes

- fix: Keep focus on the side table of contents when the screen widens past the breakpoint. (#20)
- fix: Keep the back to top button clear of the page navigation at the end of a page. (#21)

## 0.2.3 (2026-11-13)

### Bug Fixes

- fix: Focus the heading of a contents link whose id holds a stray percent sign. (#14)
- fix: Keep focus on the heading after a contents link click in Firefox. (#15)
- fix: List every contents entry in the sheet, including those the side table of contents collapses. (#17)
- fix: Keep the last focused element at the end of the page clear of the contents button. (#18)

## 0.2.2 (2026-11-13)

### Bug Fixes

- fix: Hide contents entries in the sheet when the page hides them. (#12)

## 0.2.1 (2026-11-13)

### Bug Fixes

- fix: Open the contents sheet as a modal dialog so the page behind it is out of reach for keyboard and screen readers. (#5)
- fix: Place the contents button early in the tab order. (#6)
- fix: Keep focused content clear of the contents button. (#7)
- fix: Show the active contents link in forced colours mode. (#8)
- fix: Follow the side table of contents instead of its toggle clone. (#4)
- fix: Return focus to the contents button when the sheet closes. (#10)
- fix: Keep the contents list in a navigation landmark. (#10)

## 0.2.0 (2026-11-06)

### New Features

- feat: Expose the button and sheet shadows, and the sheet backdrop, as custom properties.

## 0.1.0 (2026-11-06)

### New Features

- feat: Initial release.
