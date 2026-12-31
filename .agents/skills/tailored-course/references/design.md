# Course design

## Giving a course its own look

Each course ships with one fixed theme, set in its `course.css` ([the output guide](output.md) lists the tokens). Choose colors, fonts and a map icon that belong to the subject, so a reader can tell the courses apart on the landing page and inside them. The starter’s theme is only a placeholder. Follow the reader’s stated preferences first. If the subject suggests a different layout, try it on a representative lesson before repeating it across the course. A code review may need room for long lines. An art history lesson may put a work beside its commentary.

**Colors.** Set light and dark values for the background, panels, text and accent with `light-dark()`, and give each part a node color that stays distinct from its neighbors in both modes. Pick a deep cover color that carries light text. Check diagrams and code in both modes.

**Fonts.** Use font stacks the reader’s system or stated reading platform already has, so pages load instantly offline and look at home on each platform. Name the platform fonts in order, then a generic family:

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

**Map icon.** Draw nodes from the subject when something small and recognizable exists: a block for Minecraft, a sphere for 3D rendering, a state vector on a circle for quantum computing. If nothing fits, keep the default ring. Consider how completion state will be represented: the simplest way is a plain, high-contrast checkmark, X, or filled dot superimposed over the icon. If it adds visual interest, make the map icon animate in place in some way only while the module is hovered over.

Avoid oversized introductory banners that push the start of the lesson below the fold.

Review the design against the actual material. Can the reader distinguish links, find the next heading and compare an example with its explanation? Use whitespace and type to show structure. A small animation, effect, or visual flourish relevant to the topic can keep the reader's interest in a long, dense course, but most modules won't need them; prefer not adding them unless they aid in understanding.

## Reading settings

The **Aa** button opens settings shared by the landing page and every course: light or dark mode, high contrast or custom colors, text size, line spacing, line length, and fonts for body text, headings and code. They exist for readers who need larger text, more contrast or a font they read more easily, and apply across the whole site. The landing page’s menu shows only the appearance and color settings. A font the reader names is used if their browser has it, loaded from Google Fonts if not, and falls back to the page’s own fonts when offline. Don’t add opinionated theme choices to a course; its own look is the default every reader starts from.

## Landing page covers

Each course appears as a clothbound book with its own cover color, heading font and emblem, with page edges showing along the right and bottom. The cover lifts slightly on hover. A miniature of the course map and a count of completed main-line modules show progress, and the link to the last module read sits below them. Keep the landing page to the books themselves; a description of the project belongs in the README.

## Course map

`reader/course.js` draws the course map from `course-map.js`. On wide screens it sits against the left edge of the window, apart from the text, and scrolls away with the page. It never has its own scrollbar; only “On this page” stays in view. Its text is one pixel smaller than the “On this page” links. Scrolling down hides the titles and leaves the icons, so they don’t compete with the lesson. Scrolling up, hovering over the icons or reaching them with the keyboard brings the titles back. On small screens the map opens as a drawer from the top bar.

The current module is highlighted, and completed modules have a checkmark over their icon. The icons belong to the map; the outline on the contents page is plain text links.

A side module hangs off the module it branches from, in its own lane, and the line ends there. Parallel main-line branches, such as two tools taught side by side, leave and rejoin the main line.

## Reading a lesson

The column starts at about 68 characters per line, and readers can change it. Let tables and code scroll within the column. Keep widgets next to the relevant text, with a short caption when the interaction needs explanation. Heading links come from the page’s `h2` and `h3` elements, so give sections real headings. Lessons end with previous and next links.

## Small screens

Check a long lesson at phone and desktop widths, with keyboard and touch. Open the drawer, follow a section link from “On this page”, resize the page, open a side module and return. Confirm the top bar leaves the destination visible and the page itself never needs horizontal scrolling.

## Without styles

Quick Look and other previewers may show a page without its stylesheet or scripts. The lesson should still read in order: headings, paragraphs, lists, code and tables in plain HTML, with no text that only exists in CSS or JavaScript. Widgets and navigation can be missing there.
