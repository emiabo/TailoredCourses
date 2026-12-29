# Course design

## Choosing a theme

Use the repository landing page’s current theme as the starting point. Its colors and fonts are the defaults in `reader/reader.css`. Follow the reader’s stated preferences first. If the subject suggests a different layout, try it on a representative lesson before repeating it across the course. A code review may need room for long lines. An art history lesson may put a work beside its commentary.

Avoid these combinations when choosing a course’s default theme:

- White backgrounds with purple-to-blue gradients and geometric sans-serif headings.
- Midnight navy backgrounds with glowing cyan or violet accents and monospaced labels.
- Near-black backgrounds with low-contrast gray body text and thin sans-serif headings.
- Display serifs paired with tiny, widely spaced uppercase monospaced labels.

Cream paper with editorial serif headings and sage, olive or terracotta accents can suit natural history and humanities courses. Choose it when it fits the material, such as a field guide or a collection of annotated essays.

To give a course its own look, override the base colors or fonts in its stylesheet and leave the landing page alone. A later request can then change the theme without rewriting lessons. Follow the system light or dark preference and use locally available fonts or bundled assets. Check diagrams and code in both modes.

Avoid oversized introductory banners that push the start of the lesson below the fold.

Review the design against the actual material. Can the reader distinguish links, find the next heading and compare an example with its explanation? Use whitespace and type to show structure. Remove decoration that conveys no information, especially repeated cards, permanent badges and filler beneath headings. A new visual trend is a poor reason to change a working reading layout.

## Reading settings

The landing page and every course share one settings menu, built by `reader/reader.js` and opened from a gear in the bottom left corner, or from the top bar on small screens. It offers light and dark modes, color and font tiles in two columns, and sliders for the reading layout on course pages. Each tile previews its own colors or fonts and names the actual typefaces. A [+] tile lets the reader set each value. Choices stay in the browser and apply across the site.

Extend the shared files when a palette or font pairing would suit any course. Put a theme that belongs to one course in that course’s stylesheet; [the output guide](output.md) shows how to register it as a tile. Until the reader picks something else, each page keeps its own theme.

## Course map

Give each Part a distinct node color from the course palette. Keep Part names or numbers visible so color is never the only cue. Use separate marks for the current module and completed modules.

Choose placement for the course based on the graph and available space. Keep the same orientation between lessons at a given screen size.

- A shallow graph fits a strip along the top or bottom. Reveal titles on hover and keyboard focus. On touch screens offer a labeled route through the course contents.
- For a long sequence with several branches, try a slim vertical map against the left edge of the window. Give every module its own row so captions line up. Show the captions at the top of the page, collapse to the nodes once the reader scrolls, and bring the captions back on hover or keyboard focus.
- Keep a compact map visible when it leaves enough reading space. If a larger map collapses while scrolling down, restore it on upward scroll or focus and leave an explicit way to reopen it. Keep focused controls and anchor destinations visible.

## Reading a lesson

Start around 65–75 characters per line. Offer narrower and wider column settings where space permits. Remember the selection locally when storage is available. Let tables and code scroll within the column. Keep widgets next to the relevant text, with a short caption when the interaction needs explanation.

On wide screens, place a sticky card of links to the page’s headings directly beside the text. Derive it from the HTML, preserve existing anchors and distinguish subsections by indentation. End lessons with previous and next links.

## Small screens

Use one column. Move the heading links into an “On this page” menu and let the reader expand the map on demand. Keep Contents easy to reach. Use the available width when every width setting would look the same. Keep taps distinct, allow long titles to wrap and close the menu after a jump.

Check a long lesson at phone and desktop widths, with keyboard and touch. Follow a section link, resize the page, open a branch and return. Confirm the sticky controls leave the destination visible and the page itself never needs horizontal scrolling.
