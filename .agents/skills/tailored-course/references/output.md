# Output format

## Layout

Each course is one folder that works on its own: it can be opened from disk, zipped, sent or hosted without anything around it. Name it with lowercase letters and digits and single hyphens between words, never spaces. Keep page filenames stable once someone has read or linked to them.

```
home-espresso/
  toc.js              the approved outline, and the data behind the navigation
  index.html          title, outcome, assumptions, outline
  01-<name>.html      one page per module, numbered in main-line order
  side-<name>.html    side modules
  course.css          the course's colors, fonts, node icon and any rules of its own
  icons/              icon.svg (tab), app.svg and the PNGs made from it
  manifest.webmanifest
  reader/             copied from this skill: base styles, reading settings, navigation
```

Pages are plain HTML, CSS and JavaScript. They must work when opened straight from disk (`file://`) with no network: no CDN imports and no web fonts fetched at runtime. If a widget truly needs a library, put a minified copy in the course folder.

Courses often get shared or published. Describe the intended reader's starting knowledge, goals and tools in general terms, and omit private details and conversation history.

## Scripts

Run these from this skill's folder. Apart from PDF export, they need Python 3.9 or later and no packages. Where `python3` is missing, use `python`, `py` or `uv run`.

| Command | What it does |
|---|---|
| `python3 scripts/course.py sync <course>` | Creates whatever `toc.js` calls for and the folder lacks, then refreshes every page's header, module number and `reader/`. |
| `python3 scripts/course.py check <course>` | Reports broken links, unfinished or unlisted pages, unclosed tags, remote assets, and pages that disagree with `toc.js`. |
| `python3 scripts/export.py <course> epub` | Writes one file for another reader: `epub` or `md`. |
| `uv run scripts/export.py <course> pdf` | Typesets the course as a PDF book. Needs [uv](https://docs.astral.sh/uv/) and Chrome, Edge or another Chromium browser. |

To start a course, save `toc.js` in an empty folder and run `sync`. Each new page arrives with its header, title, planned section headings and closing sections, so write the lesson between them. Run `sync` again after any change to `toc.js`. It leaves existing lessons, `course.css`, icons and the manifest alone, and it never deletes or renames a page.

Don't write or edit what `sync` maintains: everything above `<main>`, the module number in the page heading, and the files in `reader/`. Changes to those files are overwritten; put a course's own styles in `course.css`. Lines a page adds to its `<head>` are kept.

Delete a closing section that a module doesn't need. `check` reports headings and lists left empty.

## toc.js

The approved outline doubles as the data behind the navigation, so there is one module list for writers and readers. The file is a single assignment of strict JSON to `window.COURSE`: double-quoted keys, no comments, no trailing commas. It isn't a `.json` file because browsers won't let a page opened from disk read one, while a script beside the page loads normally.

Record the outcome, assumed knowledge, topics that need a refresher, and what each module should teach. Add plans for widgets or exercises to the module entries, and conventions such as notation or software versions at the top level, so another writer can pick up where the conversation ended. Extra fields are ignored. When revising a lesson, read its entry alongside the page and update the entry if the scope or structure changes.

```js
window.COURSE = {
  "key": "Home Espresso",
  "title": "Home Espresso",
  "outcome": "After this course I can dial in a new bag of beans in under five shots.",
  "motivation": "Diagnose inconsistent shots on a manual machine.",
  "depth": "working",
  "created": "2026-12-28",
  "edges": {
    "known": [
      {"text": "You can adjust the grind on a burr grinder.", "modules": ["extraction"]}
    ],
    "shaky": [],
    "new": ["Pressure profiling"]
  },
  "parts": ["Fundamentals", "Dialing in"],
  "order": ["extraction", "pressure"],
  "modules": [
    {
      "id": "extraction", "num": "1", "part": 0, "row": 0, "file": "01-extraction.html",
      "title": "What extraction means",
      "goal": "Predict how grind, dose and time change a shot's taste.",
      "after": [],
      "sections": ["Flow through the coffee bed", "Reading the shot time"],
      "exercise": "Time two shots at different grind settings while holding dose and yield steady."
    },
    {
      "id": "lever-history", "num": "S1", "part": 0, "row": 1, "side": true, "file": "side-lever-history.html",
      "title": "Where the lever machine came from",
      "goal": "Explain how a lever creates pressure.",
      "after": ["extraction"]
    },
    {
      "id": "pressure", "num": "2", "part": 1, "row": 0, "file": "02-pressure.html",
      "title": "Pressure during a shot",
      "goal": "Relate a pressure change to the flow of espresso.",
      "after": ["extraction"]
    }
  ]
};
```

| Field | Meaning |
|---|---|
| `key` | Prefix for saved progress. Keep it stable, even if the title changes. |
| `depth` | `survey`, `working` or `deep`. |
| `lang` | Language code for the pages. Defaults to `en`. |
| `home` | Optional path from the course to a page listing other courses. Adds a "← More courses" link. |
| `edges.known` | The Assumptions list: each entry links to the modules that rely on it most. |
| `parts` | Titles are numbered ("Part 1: Fundamentals") unless they carry their own label, such as "Interlude: Inside the GPU". |
| `order` | Main-line reading order, by module ID. Leave out side modules. |
| `modules[].id` | Progress is saved under this. Keep it stable when renaming or reordering. |
| `modules[].num` | The number shown to readers. Main-line modules count up in reading order, with letters for parallel branches (14a, 14b). Side modules count separately, S1, S2, S3, in the order they are listed. To add one in the middle, renumber the later ones here and run `sync`, which updates the page headings. Leave these numbers out of IDs, filenames and the text, where a side module is named by its subject. |
| `modules[].part` | Position in `parts`, counting from 0. |
| `modules[].row` | Lane on the course map, counting from 0 for the main line. |
| `modules[].after` | The modules this one builds on. The map draws a line from each. |
| `modules[].side` | Marks an optional module. It branches from the module in `after`. |
| `modules[].rejoins` | For a side module that leads into a particular main-line module; its last page links there. Without it, the page links to the main-line module after the one it branched from. |
| `modules[].sections` | Section headings for the page. `check` expects each to appear. |

Modules appear on the map in the order they are listed. Give branches that overlap different rows, or their lines will too.

**Parallel series.** When two series can be read in either order and a later module needs both, give each series its own part, labeled so the reader can tell ("Part 1a: Video", "Part 1b: Networks"), and its own row. List one whole series and then the other. The first module of each has an empty `after`, and the module where they meet names the last module of both. Side modules can branch from any of them, in a row beyond their series’ own. Say on the contents page that either can come first.

## Writing a page

Keep the lesson's text in the HTML, in reading order, so it still reads correctly when a previewer loads it without styles or scripts. Close every tag, including `<p>` and `<li>`; exports need it. Use real `h2` and `h3` headings, since "On this page" is built from them.

```html
<aside class="note"><p>A caution or tip set apart from the text.</p></aside>

<figure>
<img src="figures/puck.webp" alt="What the image shows" width="420" height="300" loading="lazy">
<figcaption>What to notice in it.</figcaption>
</figure>

<h2>Check your understanding</h2>
<ol class="questions">
<li>You grind finer and keep the dose the same. What happens to the shot time, and why?</li>
</ol>

<h2>Exercises</h2>
<ol class="exercises">
<li><p>Pull two shots one grind step apart. Note both times and how each tastes.</p></li>
</ol>

<h2>Further reading</h2>
<ul class="reading">
<li><a href="https://example.com">Title</a> (Author, year). What it is good for.</li>
</ul>
<p class="search-terms">Search terms: <span>espresso brew ratio</span>, <span>extraction yield</span></p>

<p class="credits">Written or edited by: Claude Opus 5.5</p>
```

The credits line stays last in `<main>`; `reader/course.js` moves it below the navigation it adds.

**Equations.** Use MathML, which browsers draw without a library: `<math display="block">` for an equation on its own line. Short inline expressions are easier to read and write as plain text with `<var>`, `<sub>` and `<sup>`. `sync` adds a math font of about 540 KB to courses that contain MathML, so run it after adding the first equation.

**Diagrams.** Draw them as inline SVG with the course's CSS variables for color, so they follow light and dark mode, and describe them in `aria-label`.

**Widgets.** Keep a widget's markup, styles and script together in its module:

```html
<figure class="widget" id="widget-ratio" data-alt="A slider sets the weight of an espresso made from an 18 g dose. 36 g is a ratio of 1:2 and 54 g is 1:3, which is weaker and more extracted.">
<style>#widget-ratio output { font-variant-numeric: tabular-nums; }</style>
<label>Yield <input type="range" min="20" max="60" value="36"> <output></output></label>
<figcaption>With an 18 g dose, a higher yield gives a weaker drink that extracts more.</figcaption>
<script>
(() => {
  const root = document.getElementById("widget-ratio");
  const input = root.querySelector("input"), output = root.querySelector("output");
  const draw = () => { output.value = `${input.value} g, 1:${(input.value / 18).toFixed(1)}`; };
  input.addEventListener("input", draw);
  draw();
})();
</script>
</figure>
```

Scope its styles and lookups to its `id`. Use the course's CSS variables for color. A widget that draws to a canvas should redraw on the window's `readerchange` event, which fires when the reader changes colors or mode. Give every widget a `<figcaption>` that says how to read and use it. Captions are numbered automatically, such as "Widget 8.2" for the second in module 8.

Also give it a `data-alt`, in plain text. Exports print this in place of the widget and its caption, so write it for someone who can’t operate the widget: what it shows, results at a few settings, and what changes between them. Take the numbers from the running widget.

## Course theme

Each course fixes its look in `course.css`. Put every rule under the course’s selector so a home page can load the file to draw the cover without the course’s styles leaking into it:

```css
[data-course="home-espresso"] {
  --bg: light-dark(#f7f3ee, #1d1917);       /* page */
  --surface: light-dark(#ebe4db, #2a2421);  /* code, widgets, hover */
  --text: light-dark(#2a211c, #e9e1da);
  --accent: light-dark(#8a4b1f, #e2a878);   /* links and controls */
  --cover: #4a2f1f;                         /* cover, shown in the sidebar */
  --on-cover: #f3e6d6;
  --part-0: light-dark(#8a4b1f, #e2a878);   /* one per part, for map nodes */
  --heading-font: var(--sans);
  --body-font: "Iowan Old Style", "Palatino Linotype", P052, serif;

  & .compare { display: grid; }             /* rules for this course's own markup */
}
```

`reader/reader.css` derives muted text, rules, code backgrounds and the current-module highlight from these. Other tokens a course may set: `--mono`, `--heading-weight`, `--heading-tracking`, `--radius`, and any colors its figures use, such as one color per axis in diagrams.

**Node icon.** Style `.node-icon` to draw the map icon in `var(--block)`, the part color. It is a ring by default, filled in once completed, and holds five empty `<i>` elements, hidden until a course shapes them, for icons with several parts such as the faces of a cube. Size everything from `--node-size`, since side modules are smaller. For movement on hover, animate `.node-icon` under `.map-node:is(:hover, :focus-visible)` inside a `prefers-reduced-motion: no-preference` query. `reader.css` places the checkmark over completed modules.

**Emblem.** The cover shows `--emblem`, an SVG data URL drawn in black and used as a mask. Set `--emblem-ratio` when it isn’t square, and `--emblem-fill` on `.emblem` for shading. Without these it is a plain disc.

## Icons and installing

Draw `icons/icon.svg` for the browser tab, legible at 16 pixels. The manifest and the PNG icons matter only when a hosted course is installed as an app. For that, set the manifest's colors to the course's light `--bg`, draw `icons/app.svg` as a full square in the cover color with the emblem inside the middle 80%, and run `uv run scripts/icons.py <course>` to make the PNGs. This one needs [uv](https://docs.astral.sh/uv/).

## Assumptions

The contents page shows an "Assumptions" list drawn from `edges.known`. State each skill or familiarity in reader-facing language and link it to the modules that rely on it most. Distinguish optional exercise setup from background needed to read.

## Progress and navigation

`reader/course.js` builds these from `toc.js`. Don't write them into pages.

- The course map at the left edge of the window (a drawer on small screens): parts in order, one node per module, side modules and parallel branches in their own lanes.
- "On this page" links from the page's `h2` and `h3` headings, beside the text on wide screens and in a menu above it otherwise. Existing heading IDs are kept.
- A "Mark complete" toggle and previous and next links at the end of each module. Completion is stored in `localStorage` under `tailored-course:<key>:<id>`.
- A "Start" or "Continue" link on the contents page. The last module opened is stored under `tailored-courses:last:<folder>`. Until there is one, every main-line module with an empty `after` gets its own "Start" link, so a new reader can choose between parallel series.

Every module must be accessible directly from the contents regardless of progress.

Firefox keeps separate storage for every file opened from disk, so progress and reading settings don't carry from page to page there. Hosted courses aren't affected. A reader who wants progress offline can run `python3 -m http.server` in the course folder and open the address it prints.

## Home pages

A page listing several courses is optional and has no template. Point each course's `home` at it. If it should share the reading settings, run `python3 scripts/course.py reader <folder>` to give its folder a copy of `reader/`, then load `reader.css` and `reader.js`; an element with `data-settings` receives the settings button. A course's `course.css` and `toc.js` can be loaded there too, to show its cover colors, modules and saved progress.

## Exports

`export.py` writes to `exports/` in the current folder, or to the folder given with `--out`. Exports don’t update when a page changes, so make them again after a revision. In a Git repository, ignore `exports/`, since every change to a page would otherwise need new copies of each file. Links that leave the course keep only their text, and it lists them.

- **EPUB** goes straight to most e-readers and apps. For older Kindle formats, convert it with calibre's `ebook-convert book.epub book.azw3` if calibre is installed. On macOS the command is inside the app, at `/Applications/calibre.app/Contents/MacOS/ebook-convert`.
- **PDF** is a 7 × 10 inch book with a cover, a contents page, part and module openings, page numbers on links between modules, and bookmarks. `assets/book.css` is its template, and it takes the cover, emblem, part colors and heading font from `course.css`. Put print rules for a course’s own markup in `course.css` under `@media print`. Look through the finished book for awkward page breaks. If the browser it picks fails, give another one with `--browser`.
- **Markdown** links to images in the course folder, so keep the two together. Equations and diagrams stay as MathML and SVG.
