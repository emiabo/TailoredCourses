# Output format

## Layout

Create `<course-slug>/` at the root of the TailoredCourses checkout containing this skill. Use lowercase letters and digits with single hyphens between words, never spaces. Keep published paths stable. Link the title in the root `index.html` to `<course-slug>/index.html` with a short description of the problem the course addresses. Link back from the course contents to `../index.html`. Use relative links throughout so both GitHub Pages and local copies work.

Treat every file as public. Describe the intended reader’s starting knowledge, goals and tools in general terms. Omit private details and conversation history.

```
reader/             shared by the landing page and all courses
  reader.css        base theme, palettes, font pairings, settings menu
  reader.js         applies saved settings and builds the menu
  fonts/            bundled fonts and their licenses
<course-slug>/
  index.html        title, outcome, assumptions, outline, progress map
  01-<slug>.html    one page per module, numbered in main-line order
  s1-<slug>.html    side modules
  course.css        layout, plus any theme of its own
  course.js         progress map, completion toggle, previous/next links
  course-map.js     source of truth: outcome, knowledge edges, and the module graph
```

Plain HTML, CSS, and JavaScript with no build step. It must work when opened straight from disk (`file://`) with no network: no CDN imports and no web fonts fetched at runtime. If a widget truly needs a library, vendor a minified copy into the folder.

## course-map.js

The agreed outline doubles as the data behind the course navigation. Keep one copy in `course-map.js` so writers and readers use the same module list.

**Writing and revising.** Save the file when the learner approves the outline. Record the outcome, assumed knowledge, topics that need a refresher, and what each module should teach. Include agreed section headings and plans for widgets or exercises in the relevant module entries so another writer can pick up where the conversation ended. Write the lessons themselves in HTML. When revising a lesson, read its entry alongside the page and update the outline if the scope or structure changes.

**Reading.** Each page loads these files in order. `reader.js` runs without `defer` so saved colors apply before the page is drawn.

```html
<link rel="stylesheet" href="../reader/reader.css">
<link rel="stylesheet" href="course.css">
<script src="../reader/reader.js"></script>
<script src="course-map.js" defer></script>
<script src="course.js" defer></script>
```

`course-map.js` assigns a single object to `window.COURSE`. `course.js` uses it to build the assumptions list, contents, progress map and navigation links. Match each module page’s `<body data-module="…">` to its module ID. Keep IDs and the course key stable when renaming or reordering lessons so the browser can still find saved progress.

### Why JavaScript?

A writer can read a local TOML or JSON file directly. The constraint comes from opening the finished HTML in a browser. Under `file://`, browsers can block `fetch()` for a neighboring file even when a classic script beside the page loads successfully. TOML would also need a parser. A plain object in a script works from disk and on GitHub Pages without a server, conversion step or second copy of the outline.

The tradeoff is that JavaScript can run code and generic data tools cannot parse it as JSON. Keep the file to one assignment with literal values and put behavior in `course.js`. If a future publishing pipeline needs a standalone data format, it can generate this script from one canonical input. Maintaining both files by hand would let them drift apart.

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
    { id: "lever-history", num: "S1", part: 0, row: 1, side: true, rejoins: "pressure",
      file: "s1-lever-history.html", title: "Where the lever machine came from", goal: "Explain how a lever creates pressure.", after: ["extraction"] },
    { id: "pressure", num: "2", part: 1, row: 0, file: "02-pressure.html",
      title: "Pressure during a shot", goal: "Relate a pressure change to the flow of espresso.", after: ["extraction"] }
  ]
};
```

## Course theme

A course uses the landing page’s theme by default. To start from another shared palette or font pairing, name it on every page’s `<html>` element, such as `data-palette="ocean"` or `data-fonts="literata"`. The names are the selectors in `reader/reader.css`.

To define a new theme, set the base colors under both selectors below. The first applies them to the page and the second lets the settings tile preview them.

```css
:where(:root), [data-palette="page"] {
  --bg: light-dark(#f7f3ee, #1d1917);
  --surface: light-dark(#ebe4db, #2a2421);
  --text: light-dark(#2a211c, #e9e1da);
  --accent: light-dark(#8a4b1f, #e2a878);
}
```

Name the tile by adding `theme: { palette: "Crema" }` to `course-map.js`. For custom fonts, set `--heading-font` and `--body-font` under `:where(:root), [data-fonts="page"]` and add `fonts: true` to `theme`. Shared rules derive muted text, borders and code backgrounds from the base colors.

## Assumptions

Before the outline on each course index, show an “Assumptions” list drawn from `edges.known`. State each skill or familiarity in reader-facing language and link to the modules that rely on it most by resolving their IDs to module numbers and files. Distinguish optional exercise setup from background needed to read. Check the links when revising the outline.

## Progress map

Show the module graph on every course page. Choose its placement and behavior using [the design guide](design.md).

- One node per module in main-line order; side modules and parallel branches leave the line below their parent and rejoin at `rejoins`.
- Distinguish the current module from completed ones. A scroll indicator is optional and reflects only the current reading position.
- A module is marked complete only when the reader presses a "Mark complete" control at the end of the module. Completed nodes stay visually distinct; the control toggles.
- Show titles beside nodes or reveal them on hover and focus. Activating a node opens its module.
- Store completion in `localStorage` under a key derived from the stable course key and module `id`.

Every module must be accessible directly from the contents regardless of progress.

## Page design

Use [the design guide](design.md) for theme, reading width, section navigation and mobile layout. Keep lesson text in HTML so a downloaded module remains readable on its own.