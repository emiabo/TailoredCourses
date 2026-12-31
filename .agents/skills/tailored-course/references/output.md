# Output format

## Layout

Create `courses/<course-slug>/` in the TailoredCourses checkout containing this skill. Use lowercase letters and digits with single hyphens between words, never spaces. Keep published paths stable. Use relative links throughout so both GitHub Pages and local copies work.

Treat every file as public. Describe the intended reader’s starting knowledge, goals and tools in general terms. Omit private details and conversation history.

```
index.html          landing page: one cover per course
icons/, manifest.webmanifest
reader/             shared by the landing page and every course
  reader.css        base styles, course layout, settings panel
  reader.js         reading settings, applied before the page draws
  course.js         course map, section links, contents page, end of module
  fonts/            the wordmark and STIX Two Math, with licenses
tools/              asset scripts, run with uv
courses/<course-slug>/
  index.html        title, outcome, assumptions, outline
  01-<slug>.html    one page per module, numbered in main-line order
  s1-<slug>.html    side modules
  course.css        the course’s colors, fonts, node icon and any rules of its own
  course-map.js     source of truth: outcome, knowledge edges, and the module graph
  icons/            icon.svg (tab), app.svg and the PNGs made from it
  manifest.webmanifest
```

Plain HTML, CSS, and JavaScript with no build step. It must work when opened straight from disk (`file://`) with no network: no CDN imports and no web fonts fetched at runtime. If a widget truly needs a library, vendor a minified copy into the folder.

## Starting a course

Copy `references/starter/` to `courses/<course-slug>/`. Replace `home-espresso` with the slug in every page’s `<html data-course>`, in the selector at the top of `course.css`, and the course name in `manifest.webmanifest`. Replace the example modules with the locked outline, then give the course its own look (see [the design guide](design.md)).

Every page loads these files in this order. `reader.js` runs without `defer` and after the stylesheets so saved settings apply before the page is drawn.

```html
<html lang="en" data-course="<course-slug>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Module title · Course title</title>
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="stylesheet" href="../../reader/reader.css">
<link rel="stylesheet" href="course.css">
<script src="../../reader/reader.js"></script>
<script src="course-map.js" defer></script>
<script src="../../reader/course.js" defer></script>
</head>
<body data-module="<module-id>">
<nav class="course-map" aria-label="Course"></nav>
<main class="module">
<h1><span class="num">1</span> Module title</h1>
```

The contents page has no `data-module` and uses a plain `<main>` holding `<ul id="assumptions">` and `<div id="outline">`, as in the starter. Keep each lesson’s text in this HTML, in reading order, so the page still reads correctly when a previewer loads it without styles or scripts.

## course-map.js

The agreed outline doubles as the data behind the course navigation. Keep one copy in `course-map.js` so writers and readers use the same module list.

**Writing and revising.** Save the file when the learner approves the outline. Record the outcome, assumed knowledge, topics that need a refresher, and what each module should teach. Include agreed section headings and plans for widgets or exercises in the relevant module entries so another writer can pick up where the conversation ended. Write the lessons themselves in HTML. When revising a lesson, read its entry alongside the page and update the outline if the scope or structure changes.

**Reading.** `course-map.js` assigns a single object to `window.COURSE`. `reader/course.js` uses it to build the assumptions list, contents, course map and navigation links. Match each module page’s `<body data-module="…">` to its module ID. Keep IDs and the course key stable when renaming or reordering lessons so the browser can still find saved progress.

Part titles appear as written when they carry their own label, such as `"Interlude: Inside the GPU"`. Otherwise they are numbered: `"Fundamentals"` becomes “Part 1: Fundamentals”.

A side module branches from the module in its `after` list. Set `rejoins` only when it leads into a particular main-line module; its last page then links there. Without it, the page links to the next main-line module after the one it branched from. Older course maps may also carry a `theme` entry, which nothing reads.

### Why JavaScript?

A writer can read a local TOML or JSON file directly. The constraint comes from opening the finished HTML in a browser. Under `file://`, browsers can block `fetch()` for a neighboring file even when a classic script beside the page loads successfully. TOML would also need a parser. A plain object in a script works from disk and on GitHub Pages without a server, conversion step or second copy of the outline.

The tradeoff is that JavaScript can run code and generic data tools cannot parse it as JSON. Keep the file to one assignment with literal values and put behavior in `reader/course.js`. If a future publishing pipeline needs a standalone data format, it can generate this script from one canonical input. Maintaining both files by hand would let them drift apart.

### Example

```js
window.COURSE = {
  key: "Home Espresso",            // localStorage prefix; keep stable
  title: "Home Espresso",
  outcome: "After this course I can dial in a new bag of beans in under five shots.",
  motivation: "Diagnose inconsistent shots on a manual machine.",
  depth: "working",                // survey | working | deep
  created: "2026-12-28",
  edges: {                         // phase 2 findings
    known: [
      { text: "You can adjust the grind on a burr grinder.", modules: ["extraction"] }
    ],
    shaky: [],
    new: ["Pressure profiling"]
  },
  parts: ["Fundamentals", "Dialing in"],
  order: ["extraction", "pressure"], // main-line reading order
  modules: [
    // id is stable: progress is keyed on it. Modules are drawn in this order; row is the branch lane.
    { id: "extraction", num: "1", part: 0, row: 0, file: "01-extraction.html",
      title: "What extraction means", goal: "Predict how grind, dose, and time change a shot's taste.", after: [],
      sections: ["Flow through the coffee bed", "Reading the shot time"],
      exercise: "Time two shots at different grind settings while holding dose and yield steady." },
    { id: "lever-history", num: "S1", part: 0, row: 1, side: true,
      file: "s1-lever-history.html", title: "Where the lever machine came from", goal: "Explain how a lever creates pressure.", after: ["extraction"] },
    { id: "pressure", num: "2", part: 1, row: 0, file: "02-pressure.html",
      title: "Pressure during a shot", goal: "Relate a pressure change to the flow of espresso.", after: ["extraction"] }
  ]
};
```

Give each branch its own `row` (lane), counting up from 0 for the main line. Two side modules that leave from the same module need different rows, or their lines overlap.

## Course theme

Each course fixes its look in `course.css`. Put every rule under the course’s selector so the landing page can load the file to draw the cover without the course’s styles leaking into it:

```css
[data-course="home-espresso"] {
  --bg: light-dark(#f7f3ee, #1d1917);       /* page */
  --surface: light-dark(#ebe4db, #2a2421);  /* code, widgets, hover */
  --text: light-dark(#2a211c, #e9e1da);
  --accent: light-dark(#8a4b1f, #e2a878);   /* links and controls */
  --cover: #4a2f1f;                         /* cover on the landing page */
  --on-cover: #f3e6d6;
  --part-0: light-dark(#8a4b1f, #e2a878);   /* one per part, for map nodes */
  --heading-font: var(--sans);
  --body-font: "Iowan Old Style", "Palatino Linotype", P052, serif;

  & .compare { display: grid; }             /* rules for this course's own markup */
}
```

`reader/reader.css` derives muted text, rules, code backgrounds and the current-module highlight from these. Other tokens a course may set: `--mono`, `--heading-weight`, `--heading-tracking`, `--radius`, and any colors its figures use, such as the axis colors in `courses/how-3d-scenes-become-images/course.css`.

**Node icon.** Style `.node-icon` to draw the map icon in `var(--block)`, the part color. It is a ring by default, filled in once completed, and holds five empty `<i>` elements, hidden until a course shapes them; the Minecraft course uses them as the faces of a cube. Size everything from `--node-size`, since side modules are smaller. For movement on hover, animate `.node-icon` under `.map-node:is(:hover, :focus-visible)` inside a `prefers-reduced-motion: no-preference` query. `reader.css` places the checkmark over completed modules.

**Emblem.** The cover shows `--emblem`, an SVG data URL drawn in black and used as a mask. Set `--emblem-ratio` when it isn’t square, and `--emblem-fill` on `.emblem` for shading. Without these it is a plain disc.

## Icons and installing

Draw `icons/icon.svg` for the browser tab, legible at 16 pixels. Draw `icons/app.svg` as a full square in the cover color with the emblem inside the middle 80%. Then run `uv run tools/icons.py <course-slug>` to make `icon-192.png`, `icon-512.png` and `apple-touch-icon.png`, which `manifest.webmanifest` and iOS use when a reader installs the course.

## Landing page

Add the course to the root `index.html`: link its `course.css` in the `<head>`, then add a cover to the shelf.

```html
<li class="book" data-course="home-espresso">
  <div class="cover">
    <h2><a href="courses/home-espresso/index.html">Home Espresso</a></h2>
    <p>One sentence on the problem the course solves.</p>
    <div class="foot"><span class="emblem" aria-hidden="true"></span></div>
  </div>
</li>
```

The page reads the course’s `course-map.js` to add its miniature map, progress count and continue link. Check the cover in light and dark mode, then follow its link, and “← More courses” back.

## Assumptions

Before the outline on each course index, show an “Assumptions” list drawn from `edges.known`. State each skill or familiarity in reader-facing language and link to the modules that rely on it most. `reader/course.js` resolves the IDs to module numbers and files. Distinguish optional exercise setup from background needed to read. Check the links when revising the outline.

## Progress and navigation

`reader/course.js` builds these from `course-map.js`. Don’t write them into pages.

- The course map at the left edge of the window (a drawer on small screens): parts in order, one node per module, side modules and parallel branches in their own lanes.
- “On this page” links from the page’s `h2` and `h3` headings, beside the text on wide screens and in a menu above it otherwise. Existing heading IDs are kept.
- A “Mark complete” toggle and previous and next links at the end of each module. Completion is stored in `localStorage` under `tailored-course:<key>:<id>`.
- A “Start” or “Continue” link on the contents page. The last module opened is stored under `tailored-courses:last:<course-slug>`, which the landing page also reads.

Every module must be accessible directly from the contents regardless of progress.

## Page design

Use [the design guide](design.md) for theme, reading width, section navigation and mobile layout.
