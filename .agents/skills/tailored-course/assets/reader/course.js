// Course navigation: the module map, section links, the contents page and the end of
// each module. Reads window.COURSE from toc.js.
//
// Copied into each course by the tailored-course skill's scripts/course.py. Edit the
// skill's copy; changes made here are overwritten.
(() => {
  const C = window.COURSE;
  if (!C) return;

  const slug = document.documentElement.dataset.course;
  const byId = Object.fromEntries(C.modules.map((m) => [m.id, m]));
  const current = byId[document.body.dataset.module];
  const main = document.querySelector("main");
  const isContents = !!document.getElementById("outline");

  const progressKey = (id) => `tailored-course:${C.key}:${id}`;
  const lastKey = `tailored-courses:last:${slug}`;
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => {
    try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch { /* progress won't persist */ }
  };
  const isDone = (id) => read(progressKey(id)) === "1";

  // Part titles are shown as written when they carry their own label ("Interlude: …").
  const partTitle = (title, i) => (/^[^:]{1,24}:\s/.test(title) ? title : `Part ${i + 1}: ${title}`);
  const label = (m) => `${m.num} · ${m.title}`;

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const MENU_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h16"/></svg>';

  function mapLink(m) {
    const a = el("a", { href: m.file, className: "map-node" });
    a.dataset.id = m.id;
    a.style.setProperty("--block", `var(--part-${m.part})`);
    a.style.setProperty("--row", m.row);
    a.classList.toggle("side", !!m.side);
    a.classList.toggle("done", isDone(m.id));
    return a;
  }

  // Sidebar: course title and the module map, a drawer on small screens

  function sidebar() {
    let nav = document.querySelector(".course-map");
    if (!nav) document.body.prepend(nav = el("nav", { className: "course-map" }));
    nav.id = "course-nav";
    nav.setAttribute("aria-label", "Course");
    nav.popover = "auto";

    const head = el("div", { className: "nav-head" });
    if (C.home) head.append(el("a", { href: C.home, textContent: "← More courses" }));
    head.append(el("span", { className: "settings-slot" }));
    head.lastChild.dataset.settings = "";

    const title = el("a", { className: "nav-course", href: "index.html" },
      el("span", { className: "cover", ariaHidden: "true" }, el("span", { className: "emblem" })),
      el("span", { textContent: C.title }));
    if (isContents) title.setAttribute("aria-current", "page");

    const map = el("div", { className: "map" });
    nav.style.setProperty("--lanes", Math.max(...C.modules.map((m) => m.row)) + 1);
    map.innerHTML = '<svg class="map-edges" aria-hidden="true"></svg>';
    C.parts.forEach((part, i) => {
      const list = el("ol");
      for (const m of C.modules.filter((x) => x.part === i)) {
        const a = mapLink(m);
        const node = el("span", { className: "node" });
        node.innerHTML = '<span class="node-icon"><i></i><i></i><i></i><i></i><i></i></span>';
        node.dataset.id = m.id;
        a.append(
          el("span", { className: "rail" }, node),
          el("span", { className: "num", textContent: m.num }),
          el("span", { className: "title", textContent: m.title }));
        const notes = [m.side && "optional", a.classList.contains("done") && "completed"].filter(Boolean);
        if (notes.length) a.append(el("span", { className: "visually-hidden", textContent: ` (${notes.join(", ")})` }));
        if (m === current) a.setAttribute("aria-current", "page");
        list.append(el("li", {}, a));
      }
      map.append(el("h2", { textContent: partTitle(part, i) }), list);
    });
    nav.replaceChildren(head, title, map);

    new ResizeObserver(() => drawEdges(map)).observe(map);

    // Top bar for small screens: open the drawer, go to the contents, open settings.
    const bar = el("header", { className: "topbar" });
    bar.innerHTML = MENU_ICON;
    const menu = el("button", { type: "button", className: "icon-button", title: "Course contents" });
    menu.setAttribute("aria-label", "Course contents");
    menu.append(bar.firstChild);
    menu.popoverTargetElement = nav;
    const slot = el("span", { className: "settings-slot" });
    slot.dataset.settings = "";
    bar.append(menu, el("a", { className: "topbar-title", href: "index.html", textContent: C.title }), slot);
    nav.before(bar);
    nav.addEventListener("toggle", (e) => {
      menu.setAttribute("aria-expanded", String(e.newState === "open"));
      const here = nav.querySelector("[aria-current]");
      if (e.newState === "open") nav.scrollTop = here.offsetTop + here.offsetHeight > nav.clientHeight ? here.offsetTop - nav.clientHeight / 3 : 0;
    });
    matchMedia("(min-width: 64rem)").addEventListener("change", () => nav.hidePopover?.());

    const skip = el("a", { className: "skip-link", href: "#" + (main.id ||= "content"), textContent: "Skip to content" });
    document.body.prepend(skip);

    // The map shows only its icons while the reader scrolls down.
    let from = scrollY;
    addEventListener("scroll", () => {
      if (Math.abs(scrollY - from) < 6 && scrollY > 0) return;
      document.documentElement.classList.toggle("reading", scrollY > from && scrollY > 24);
      from = scrollY;
    }, { passive: true });
  }

  // Lines between nodes, measured from the laid-out map so long titles can wrap.
  // Side modules hang off the module they branch from and end there.
  function drawEdges(map) {
    const svg = map.querySelector(".map-edges");
    const box = map.getBoundingClientRect();
    if (!box.height) return;
    const at = {};
    for (const node of map.querySelectorAll(".node")) {
      const r = node.getBoundingClientRect();
      at[node.dataset.id] = { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, r: Math.max(r.width, r.height) / 2 + 3 };
    }
    const f = (n) => Math.round(n * 10) / 10;
    const paths = [];
    for (const m of C.modules) {
      for (const id of m.after) {
        const a = at[id], b = at[m.id];
        if (!a || !b) continue;
        let d;
        if (Math.abs(a.x - b.x) < 1) {
          d = `M${f(a.x)} ${f(a.y + a.r)}V${f(b.y - b.r)}`;
        } else if (b.x > a.x) {
          const k = Math.max(0, Math.min(b.x - a.x - a.r, b.y - b.r - a.y));
          d = `M${f(a.x + a.r)} ${f(a.y)}H${f(b.x - k)}Q${f(b.x)} ${f(a.y)} ${f(b.x)} ${f(a.y + k)}V${f(b.y - b.r)}`;
        } else {
          const k = Math.max(0, Math.min(a.x - b.x - b.r, b.y - a.y - a.r));
          d = `M${f(a.x)} ${f(a.y + a.r)}V${f(b.y - k)}Q${f(a.x)} ${f(b.y)} ${f(a.x - k)} ${f(b.y)}H${f(b.x + b.r)}`;
        }
        paths.push(`<path${m.side ? ' class="side"' : ""} d="${d}"/>`);
      }
    }
    svg.setAttribute("viewBox", `0 0 ${f(box.width)} ${f(box.height)}`);
    svg.innerHTML = paths.join("");
  }

  // Section links: a column beside the text on wide screens, a menu above it otherwise

  function sections() {
    const heads = [...document.querySelectorAll("main > h2, main > h3, #outline > h2")];
    if (heads.length < 2) return;
    const links = () => el("nav", {}, ...heads.map((h) => {
      if (!h.id) {
        const base = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
        let id = base;
        for (let n = 2; document.getElementById(id); n++) id = base + "-" + n;
        h.id = id;
      }
      return el("a", { href: "#" + h.id, textContent: h.textContent, className: h.tagName === "H3" ? "sub" : "" });
    }));

    const aside = el("aside", { className: "toc" }, el("p", { className: "toc-title", textContent: "On this page" }), links());
    aside.setAttribute("aria-label", "On this page");
    main.after(aside);

    const details = el("details", { className: "toc-inline" }, el("summary", { textContent: "On this page" }), links());
    details.addEventListener("click", (e) => { if (e.target.closest("a")) details.open = false; });
    main.querySelector("h1")?.after(details);

    // Mark the section being read.
    const asideLinks = [...aside.querySelectorAll("a")];
    let frame;
    const spy = () => {
      frame = null;
      let active = 0;
      heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * 0.3) active = i; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) active = heads.length - 1;
      asideLinks.forEach((a, i) => a.classList.toggle("active", i === active && scrollY > 0));
    };
    addEventListener("scroll", () => { frame ??= requestAnimationFrame(spy); }, { passive: true });
    spy();
  }

  // Contents page: start or continue, assumptions, outline

  function contents() {
    const outline = document.getElementById("outline");
    if (!outline) return;

    const last = JSON.parse(read(lastKey) ?? "null");
    const resume = last && byId[last.id];
    // Parallel series each begin with a module that builds on nothing, so a new reader can pick one.
    const firsts = C.order.map((id) => byId[id]).filter((m, i) => !i || !m.after.length);
    const buttons = (resume ? [resume] : firsts).map((m) => {
      const a = el("a", { className: "start", href: m.file }, `${resume ? "Continue" : "Start"} with ${label(m)}`);
      if (!resume && firsts.length > 1) a.prepend(el("small", { textContent: partTitle(C.parts[m.part], m.part) }), " ");
      return a;
    });
    const firstHeading = main.querySelector(":scope > h2");
    (firstHeading ?? outline).before(el("p", { className: "starts" }, ...buttons));

    const assumptions = document.getElementById("assumptions");
    for (const { text, modules } of C.edges?.known ?? []) {
      const links = el("div", {}, ...modules.map((id) => {
        const m = byId[id];
        return el("a", { href: m.file, textContent: "Module " + m.num, title: m.title });
      }));
      assumptions?.append(el("li", { textContent: text }, links));
    }

    C.parts.forEach((part, i) => {
      const list = el("ol", { className: "outline" });
      for (const m of C.modules.filter((x) => x.part === i)) {
        const a = el("a", { href: m.file }, el("span", { className: "num", textContent: m.num }), m.title);
        const li = el("li", {}, a);
        li.classList.toggle("side", !!m.side);
        li.classList.toggle("done", isDone(m.id));
        if (m.side) li.append(el("span", { className: "tag", textContent: "Optional" }));
        if (isDone(m.id)) a.append(el("span", { className: "visually-hidden", textContent: " (completed)" }));
        li.append(el("span", { className: "goal", textContent: m.goal }));
        list.append(li);
      }
      outline.append(el("h2", { textContent: partTitle(part, i) }), list);
    });
  }

  // Captions carry the module number and the widget's place in it, as exports do.
  function widgetNumbers() {
    if (!current) return;
    document.querySelectorAll("figure.widget figcaption").forEach((caption, i) =>
      caption.prepend(el("b", { textContent: `Widget ${current.num}.${i + 1}` }), " "));
  }

  // End of a module: completion toggle and where to go next

  function moduleFooter() {
    if (!current || !main.classList.contains("module")) return;
    write(lastKey, JSON.stringify({ id: current.id, file: current.file, label: label(current) }));

    const button = el("button", { type: "button", className: "mark-complete" });
    const render = () => {
      const done = isDone(current.id);
      button.setAttribute("aria-pressed", String(done));
      button.textContent = done ? "Completed" : "Mark complete";
      document.querySelectorAll(`[data-id="${current.id}"]`).forEach((n) => n.closest("a")?.classList.toggle("done", done));
    };
    button.addEventListener("click", () => { write(progressKey(current.id), isDone(current.id) ? null : "1"); render(); });
    render();
    main.append(el("div", { className: "complete-row" }, button));

    // Side modules lead back to where they branched off, or on through their own branch.
    let prev, next, nextWord = "Next";
    if (current.side) {
      prev = byId[current.after[0]];
      next = C.modules.find((m) => m.side && m.after[0] === current.id);
      if (!next) {
        let base = prev;
        while (base?.side) base = byId[base.after[0]];
        next = byId[current.rejoins] ?? byId[C.order[C.order.indexOf(base?.id) + 1]];
        nextWord = "Main line";
      }
    } else {
      const i = C.order.indexOf(current.id);
      prev = byId[C.order[i - 1]];
      next = byId[C.order[i + 1]];
    }
    const pager = el("nav", { className: "pager" });
    pager.setAttribute("aria-label", "Modules");
    if (prev) pager.append(el("a", { className: "prev", href: prev.file }, el("small", { textContent: "Previous" }), label(prev)));
    if (next) pager.append(el("a", { className: "next", href: next.file }, el("small", { textContent: nextWord }), label(next)));
    main.append(pager);
    const credits = main.querySelector(":scope > .credits");
    if (credits) main.append(credits);
  }

  contents();
  sidebar();
  sections();
  widgetNumbers();
  moduleFooter();
})();
