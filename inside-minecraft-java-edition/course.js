(() => {
  const C = window.COURSE;
  if (!C) return;

  const byId = Object.fromEntries(C.modules.map((m) => [m.id, m]));
  const currentId = document.body.dataset.module || null;
  const current = currentId ? byId[currentId] : null;

  const storeKey = (id) => `tailored-course:${C.key}:${id}`;
  const isDone = (id) => {
    try { return localStorage.getItem(storeKey(id)) === "1"; } catch { return false; }
  };
  const setDone = (id, done) => {
    try {
      if (done) localStorage.setItem(storeKey(id), "1");
      else localStorage.removeItem(storeKey(id));
    } catch { /* storage unavailable: progress just won't persist */ }
  };

  const SVG = "http://www.w3.org/2000/svg";
  const svgEl = (name, attrs, parent) => {
    const el = document.createElementNS(SVG, name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (parent) parent.appendChild(el);
    return el;
  };

  // Progress map

  const STEP = 30, ROW = 14, PAD = 11;
  const pos = (m) => [PAD + m.col * STEP, PAD + m.row * ROW];
  let ring = null;
  const RING_R = 7.5;
  const RING_C = 2 * Math.PI * RING_R;

  function drawMap() {
    const nav = document.querySelector(".course-map");
    if (!nav) return;

    const home = document.createElement("a");
    home.className = "home";
    home.href = "index.html";
    home.textContent = "Contents";
    nav.appendChild(home);

    const track = document.createElement("div");
    track.className = "track";
    nav.appendChild(track);

    const maxCol = Math.max(...C.modules.map((m) => m.col));
    const maxRow = Math.max(...C.modules.map((m) => m.row));
    const w = PAD * 2 + maxCol * STEP;
    const h = PAD * 2 + maxRow * ROW;
    const svg = svgEl("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}`, role: "list" }, track);

    const edge = (from, to, side) => {
      const [x1, y1] = pos(from), [x2, y2] = pos(to);
      const xm = (x1 + x2) / 2;
      svgEl("path", {
        class: side ? "map-edge side" : "map-edge",
        d: `M${x1} ${y1} C${xm} ${y1} ${xm} ${y2} ${x2} ${y2}`,
      }, svg);
    };
    for (const m of C.modules) {
      for (const a of m.after) edge(byId[a], m, m.side);
      if (m.rejoins) edge(m, byId[m.rejoins], true);
    }

    const tip = document.createElement("div");
    tip.className = "map-tip";
    tip.hidden = true;
    document.body.appendChild(tip);

    for (const m of C.modules) {
      const [x, y] = pos(m);
      const classes = ["map-node"];
      if (m.side) classes.push("side");
      if (isDone(m.id)) classes.push("done");
      if (m === current) classes.push("current");

      const label = `${m.num} · ${m.title}${m.side ? " (optional)" : ""}${isDone(m.id) ? " · completed" : ""}`;
      const a = svgEl("a", { href: m.file, class: classes.join(" "), role: "listitem", "aria-label": label }, svg);
      if (m === current) a.setAttribute("aria-current", "page");
      a.dataset.id = m.id;
      svgEl("circle", { cx: x, cy: y, r: 9, fill: "transparent" }, a); // larger hit target
      svgEl("circle", { class: "dot", cx: x, cy: y, r: m.side ? 3.5 : 4.5 }, a);
      if (m === current) {
        ring = svgEl("circle", {
          class: "ring", cx: x, cy: y, r: RING_R,
          "stroke-dasharray": RING_C, "stroke-dashoffset": RING_C,
          transform: `rotate(-90 ${x} ${y})`,
        }, a);
      }

      const show = () => {
        const r = a.getBoundingClientRect();
        tip.textContent = label;
        tip.style.left = `${Math.min(Math.max(r.left + r.width / 2, 120), innerWidth - 120)}px`;
        tip.style.top = `${r.bottom + 6}px`;
        tip.hidden = false;
      };
      const hide = () => { tip.hidden = true; };
      a.addEventListener("mouseenter", show);
      a.addEventListener("focus", show);
      a.addEventListener("mouseleave", hide);
      a.addEventListener("blur", hide);
    }

    if (current) {
      const [x] = pos(current);
      track.scrollLeft = x - track.clientWidth / 2;
    }
  }

  function trackScroll() {
    const main = document.querySelector("main.module");
    if (!ring || !main) return;
    const update = () => {
      const r = main.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight - r.top) / r.height));
      ring.setAttribute("stroke-dashoffset", RING_C * (1 - p));
    };
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
  }

  // End of module: completion toggle and previous/next

  function moduleFooter() {
    const main = document.querySelector("main.module");
    if (!main || !current) return;

    const row = document.createElement("div");
    row.className = "complete-row";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mark-complete";
    const render = () => {
      const done = isDone(current.id);
      btn.setAttribute("aria-pressed", String(done));
      btn.textContent = done ? "Completed" : "Mark complete";
      btn.title = done ? "Click to unmark" : "";
      document.querySelector(`.map-node[data-id="${current.id}"]`)?.classList.toggle("done", done);
    };
    btn.addEventListener("click", () => { setDone(current.id, !isDone(current.id)); render(); });
    render();
    row.appendChild(btn);
    main.appendChild(row);

    let prev, next;
    if (current.side) {
      prev = byId[current.after[0]];
      next = byId[current.rejoins];
    } else {
      const i = C.order.indexOf(current.id);
      prev = byId[C.order[i - 1]];
      next = byId[C.order[i + 1]];
    }
    const pager = document.createElement("nav");
    pager.className = "pager";
    pager.setAttribute("aria-label", "Module navigation");
    const link = (m, cls, word) => {
      const a = document.createElement("a");
      a.className = cls;
      a.href = m.file;
      a.innerHTML = `<small>${word}</small><span></span>`;
      a.querySelector("span").textContent = `${m.num} · ${m.title}`;
      pager.appendChild(a);
    };
    if (prev) link(prev, "prev", "Previous");
    if (next) link(next, "next", current.side ? "Back to the main line" : "Next");
    main.appendChild(pager);
  }

  // Contents page

  function outline() {
    const root = document.getElementById("outline");
    if (!root) return;
    const assumptions = document.getElementById("assumptions");
    for (const { text, modules } of C.edges.known) {
      const li = document.createElement("li");
      li.textContent = text;
      const links = document.createElement("div");
      for (const id of modules) {
        const m = byId[id];
        const link = document.createElement("a");
        link.href = m.file;
        link.textContent = "Module " + m.num;
        link.title = m.title;
        links.append(link);
      }
      li.append(links);
      assumptions.append(li);
    }

    C.parts.forEach((title, p) => {
      const h = document.createElement("h2");
      h.textContent = `Part ${p + 1}: ${title}`;
      root.appendChild(h);
      const ol = document.createElement("ol");
      ol.className = "outline";
      for (const m of C.modules.filter((x) => x.part === p)) {
        const li = document.createElement("li");
        if (m.side) li.classList.add("side");
        if (isDone(m.id)) li.classList.add("done");
        const a = document.createElement("a");
        a.href = m.file;
        a.textContent = `${m.num} · ${m.title}`;
        li.appendChild(a);
        if (m.side) {
          const tag = document.createElement("span");
          tag.className = "tag";
          tag.textContent = "optional";
          li.appendChild(tag);
        }
        const goal = document.createElement("span");
        goal.className = "goal";
        goal.textContent = m.goal;
        li.appendChild(goal);
        ol.appendChild(li);
      }
      root.appendChild(ol);
    });
  }

  drawMap();
  trackScroll();
  moduleFooter();
  outline();
})();
