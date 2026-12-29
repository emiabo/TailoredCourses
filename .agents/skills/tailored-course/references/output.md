# Output format

## Layout

Create `<course-slug>/` at the root of the TailoredCourses checkout containing this skill. Use lowercase letters and digits with single hyphens between words, never spaces. Keep published paths stable. Link the title in the root `index.html` to `<course-slug>/index.html` with a short description of the problem the course addresses. Link back from the course contents to `../index.html`. Use relative links throughout so both GitHub Pages and local copies work.

Treat every file as public. Describe the intended reader’s starting knowledge, goals and tools in general terms. Omit private details and conversation history.

```
<course-slug>/
  index.html        title, outcome, assumptions, outline, progress map
  01-<slug>.html    one page per module, numbered in main-line order
  s1-<slug>.html    side modules
  course.css
  course.js         progress map, completion toggle, previous/next links
  course-data.js    source of truth: outcome, knowledge edges, and the module graph
```

Plain HTML, CSS, and JavaScript with no build step. It must work when opened straight from disk (`file://`) with no network: no CDN imports and no web fonts fetched at runtime. If a widget truly needs a library, vendor a minified copy into the folder.

## course-data.js

Pages load it with a plain `<script>` tag (browsers block `fetch()` of local files under `file://`). It's also the record a later revision starts from, so keep the phase 1–2 findings in it.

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
    // id is stable: progress is keyed on it. col/row place the node on the map.
    { id: "extraction", num: "1", part: 0, col: 0, row: 0, file: "01-extraction.html",
      title: "What extraction means", goal: "Predict how grind, dose, and time change a shot's taste.", after: [] },
    { id: "lever-history", num: "S1", part: 0, col: 0.5, row: 1, side: true, rejoins: "pressure",
      file: "s1-lever-history.html", title: "Where the lever machine came from", goal: "…", after: ["extraction"] }
  ]
};
```

## Assumptions

Before the outline on each course index, show an “Assumptions” list drawn from `edges.known`. State each skill or familiarity in reader-facing language and link to the modules that rely on it most by resolving their IDs to module numbers and files. Distinguish optional exercise setup from background needed to read. Check the links when revising the outline.

## Progress map

A horizontal line of nodes in a slim top bar (or a narrow sidebar on wide screens if the course is long), present on every page. Its job is to show where the learner left off.

- One node per module in main-line order; side modules and parallel branches leave the line below their parent and rejoin at `rejoins`.
- The current module's node fills as the reader scrolls through it. This is a reading indicator only.
- A module is marked complete only when the reader presses a "Mark complete" control at the end of the module. Completed nodes stay visually distinct; the control toggles.
- Hovering or focusing a node shows its title; clicking navigates.
- Store completion in `localStorage` under a key derived from the stable course key and module `id`.

Every module must be accessible directly from the contents regardless of progress. Keep it unobtrusive: small, low contrast until hovered, never covering text.

## Page design

- Keep module text in the HTML so a single downloaded page remains readable. Test on a narrow phone screen and keep wide examples scrollable within the reading column.
- Comfortable reading measure (about 65–75 characters), generous line height, clear heading scale.
- Light and dark themes following `prefers-color-scheme`; slightly tinted backgrounds rather than neutral grays.
- Use a system font stack or another readable serif/sans pairing.
- Widgets sit in the text flow with a one-line caption saying what to try.
- End each module with previous/next links along the main line.
