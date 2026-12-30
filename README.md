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

The `reader/` folder holds the default theme and the ⚙ settings menu shared by the landing page and every course. Readers can switch between light and dark, choose colors and fonts, or define their own. Their choices are saved in the browser. The bundled fonts are Source Sans 3, Source Serif 4, Work Sans, Literata, Bitter and Figtree, plus STIX Two Math for courses that typeset equations, each under the SIL Open Font License included beside it.

The [output guide](.agents/skills/tailored-course/references/output.md) describes the module list and progress data. When adding a course by hand, link it from the root index, link back from the course contents, and test both paths on a phone-sized screen.
