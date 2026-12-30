# Course design

## Giving a course its own look

Each course ships with one fixed theme, set in its `course.css` ([the output guide](output.md) lists the tokens). Choose colors, fonts and a map icon that belong to the subject, so a reader can tell the courses apart on the landing page and inside them. The starter’s theme is only a placeholder. Follow the reader’s stated preferences first. If the subject suggests a different layout, try it on a representative lesson before repeating it across the course. A code review may need room for long lines. An art history lesson may put a work beside its commentary.

**Colors.** Set light and dark values for the background, panels, text and accent with `light-dark()`, and give each part a node color that stays distinct from its neighbors in both modes. Pick a deep cover color that carries light text. Check diagrams and code in both modes.

**Fonts.** Use font stacks the reader’s system already has, so pages load instantly offline and look at home on each platform. Name the platform fonts in order, then a generic family:

| Role | Stack |
|---|---|
| System sans | `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif` |
| Transitional serif | `Charter, "Bitstream Charter", "Sitka Text", Cambria, serif` |
| Old-style serif | `"Iowan Old Style", "Palatino Linotype", "URW Palladio L", P052, serif` |
| Humanist sans | `Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", sans-serif` |
| Geometric sans | `"Avenir Next", Avenir, Montserrat, Corbel, "URW Gothic", sans-serif` |
| Industrial sans | `Bahnschrift, "DIN Alternate", "Franklin Gothic Medium", "Nimbus Sans Narrow", sans-serif-condensed, sans-serif` |
| Code | `ui-monospace, "Cascadia Code", "Cascadia Mono", "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace` |

Safari only lets pages use fonts that ship with the operating system, and Firefox does the same in private windows and with strict tracking protection, so a font the reader installed may never appear. Bundle a font only when the content can’t be read correctly without it, such as STIX Two Math for equations, and keep its license beside it in `reader/fonts/`.

**Map icon.** Draw nodes from the subject when something small and recognizable exists: a block for Minecraft, a sphere for 3D rendering, a state vector on a circle for quantum computing. An unfinished module shows an open shape and a completed one a filled shape, so color is never the only cue. If nothing fits, keep the default ring.

Avoid these combinations when choosing a course’s theme:

- White backgrounds with purple-to-blue gradients and geometric sans-serif headings.
- Midnight navy backgrounds with glowing cyan or violet accents and monospaced labels.
- Near-black backgrounds with low-contrast gray body text and thin sans-serif headings.
- Display serifs paired with tiny, widely spaced uppercase monospaced labels.

Cream paper with editorial serif headings and sage, olive or terracotta accents can suit natural history and humanities courses. Choose it when it fits the material, such as a field guide or a collection of annotated essays.

Avoid oversized introductory banners that push the start of the lesson below the fold.

Review the design against the actual material. Can the reader distinguish links, find the next heading and compare an example with its explanation? Use whitespace and type to show structure. Remove decoration that conveys no information, especially repeated cards, permanent badges and filler beneath headings. A new visual trend is a poor reason to change a working reading layout.

## Reading settings

The **Aa** button opens settings shared by the landing page and every course: light or dark mode, high contrast or custom colors, text size, line spacing, line length, and fonts for body text, headings and code. They exist for readers who need larger text, more contrast or a font they read more easily, and apply across the whole site. A font the reader names is used if their browser has it, loaded from Google Fonts if not, and falls back to the page’s own fonts when offline. Don’t add theme choices to a course; its own look is the default every reader starts from.

## Course map

`reader/course.js` draws the course map from `course-map.js`. On wide screens it is a sidebar beside the text, with the same text size as the “On this page” links. On small screens it opens as a drawer from the top bar. Each part keeps its name visible above its modules. The current module is highlighted, and completed modules show the filled icon.

A side module hangs off the module it branches from, in its own lane, and the line ends there. Parallel main-line branches, such as two tools taught side by side, leave and rejoin the main line.

## Reading a lesson

The column starts at about 68 characters per line, and readers can change it. Let tables and code scroll within the column. Keep widgets next to the relevant text, with a short caption when the interaction needs explanation. Heading links come from the page’s `h2` and `h3` elements, so give sections real headings. Lessons end with previous and next links.

## Small screens

Check a long lesson at phone and desktop widths, with keyboard and touch. Open the drawer, follow a section link from “On this page”, resize the page, open a side module and return. Confirm the top bar leaves the destination visible and the page itself never needs horizontal scrolling.

## Without styles

Quick Look and other previewers may show a page without its stylesheet or scripts. The lesson should still read in order: headings, paragraphs, lists, code and tables in plain HTML, with no text that only exists in CSS or JavaScript. Widgets and navigation can be missing there.
