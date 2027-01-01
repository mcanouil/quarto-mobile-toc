# Mobile TOC Extension For Quarto

By default, below 768 pixels, Quarto hides the table of contents and gives the reader nothing in its place.
This Quarto extension adds a button in the corner of the page that opens the table of contents in a bottom sheet.

| Button, light | Button, dark | Sheet, light | Sheet, dark |
| --- | --- | --- | --- |
| <img src="docs/assets/gallery/phone-html-light.png" alt="A phone-width page with the contents button in the bottom right corner, light colour scheme." width="180"> | <img src="docs/assets/gallery/phone-html-dark.png" alt="A phone-width page with the contents button in the bottom right corner, dark colour scheme." width="180"> | <img src="docs/assets/gallery/phone-sheet-html-light.png" alt="The contents sheet open at the bottom of a phone-width page, with the current section highlighted, light colour scheme." width="180"> | <img src="docs/assets/gallery/phone-sheet-html-dark.png" alt="The contents sheet open at the bottom of a phone-width page, with the current section highlighted, dark colour scheme." width="180"> |

## Installation

```bash
quarto add mcanouil/quarto-mobile-toc@0.4.2
```

This will install the extension under the `_extensions` subdirectory.

If you are using version control, you will want to check in this directory.

## Documentation

The full documentation lives at <https://m.canouil.dev/quarto-mobile-toc/>: the filter entry, the styling properties, the close label, right-to-left pages and the cases where the extension does nothing.

[`example.qmd`](example.qmd) is a short, standalone starting point you can copy.

The extension works in HTML output that uses Bootstrap, so single documents, websites and books.
In other formats, such as Reveal.js, PDF, Typst and Word, it does nothing.

## Enabled switch

The `enabled` option turns the extension on or off.
The default is `true`.
Set it under `extensions.mobile-toc`:

```yaml
extensions:
  mobile-toc:
    enabled: false
```

Put the key in the front matter of one page to turn the extension off on that page.
Put it in `_quarto.yml` to turn the extension off for the whole project.
A page that sets `enabled: true` turns it on again.

## Development

Run `npm ci` and `npx playwright install chromium` in `tests/` once, because some tests check the page in a browser.
Then run the extension tests with `quarto pandoc lua tests/_extensions/*/extension-test/run.lua`.
CI runs the same tests, which include the website and book checks.

## Licence

[MIT](https://github.com/mcanouil/quarto-mobile-toc?tab=MIT-1-ov-file#readme).
