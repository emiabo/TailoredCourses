# Tailored Courses

[Browse the courses](https://emiabo.github.io/TailoredCourses/) or [download the collection](https://github.com/emiabo/TailoredCourses/archive/refs/heads/main.zip).

If you can work through a topic in one chat, save the tokens. A tailored course is useful when a problem takes several sittings to understand and you want to revisit an explanation, share it or build on it without digging through your chat history.

Each course starts with a practical problem and builds up the background needed to solve it. Chapters connect worked examples to open textbooks, documentation and other sources for deeper study. You can jump straight to any chapter and skip the exercises.

The idea is to learn in public and keep the materials open to anyone. An AI-generated explanation can save time by building on what you already know. It can also be wrong or leave out context that a textbook author or teacher would know to include. Please don’t use this project to mass-produce AI-written textbooks for sale or flood the web with generated content.

## Reading offline

Extract the ZIP or clone the repository and open `index.html` in a browser. Keep the folder structure intact for navigation, styling and interactive examples. A module saved as HTML alone retains its text. Progress is stored in the current browser and may be unavailable for local files.

## Making your own course

The courses here are examples. Start by cloning the repository.

```sh
git clone https://github.com/emiabo/TailoredCourses.git
cd TailoredCourses
```

Open the cloned folder in a coding agent that supports [project skills](.agents/skills/tailored-course/SKILL.md). In its chat, type `/tailored-course` followed by what you want to learn.

> /tailored-course I want to read a city budget and figure out which services gained or lost funding after inflation. I know my way around a spreadsheet.

The agent asks about your goal and background, then proposes an outline. Once you approve it, the agent writes the course into your local copy.

To revise the course, just ask. Name the course and describe what needs to change. For example, “Module 2 covers things I already know, but module 3 loses me at the first calculation. Walk me through it with real budget figures.” You can also ask for a side module, rearrange the outline or have the agent check a claim against its source.

## How the site works

HTML lets readers experiment with interactive examples right beside the explanation. It also gives each course more control over typography, color and layout than a standard Markdown viewer, so the design can suit the subject or the reader’s preferences.

Each course has a lowercase, hyphenated folder at the repository root, such as `inside-minecraft-java-edition/`. Its contents page lists the assumed background and links each assumption to the modules that use it. Plain HTML, CSS and JavaScript keep the same files usable on GitHub Pages and from disk without a build step. Pages serves the root of `main`.

The `reader/` folder holds what every page shares. `reader.css` sets the type, layout and reading column. `course.js` builds each course’s map, “On this page” links, previous and next links and progress tracking from the course’s `course-map.js`. `reader.js` adds the **Aa** settings menu. Each course folder adds a `course.css` with its own colors, fonts and map icons, an `icons/` folder and a web app manifest. The landing page loads every course’s stylesheet so its covers match the courses.

Pages use fonts already on the reader’s device, with a stack for each platform, so they open offline without downloading anything. The repository bundles two fonts: the wordmark, cut down to the letters of “Tailored Courses”, and STIX Two Math for equations on systems without a math font. Both are under the SIL Open Font License included beside them. To change the wordmark, run `uv run tools/wordmark.py path/to/Font.ttf --license path/to/OFL.txt`.

The settings menu is for readers who need larger text, more contrast, different spacing or a font they find easier to read. A font typed into it is used from the device if it is installed, or loaded from Google Fonts if not. That is the only request a page makes to another site, and without a connection the page keeps its own fonts. Safari doesn’t let pages use fonts the reader installed, and Firefox hides them in private windows and with strict tracking protection, so the menu says whether it found the font. Settings are saved in the browser and apply across the site.

The [output guide](.agents/skills/tailored-course/references/output.md) describes the module list, theme and progress data. To add a course by hand, copy the [starter course](.agents/skills/tailored-course/references/starter/), add its cover to the root index, draw its icons and render them with `uv run tools/icons.py <course-folder>`, and test navigation both ways on a phone-sized screen.
