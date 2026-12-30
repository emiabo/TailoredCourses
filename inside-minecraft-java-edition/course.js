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

  function drawMap() {
    const nav = document.querySelector(".course-map");
    const track = document.createElement("div");
    track.id = "module-map";
    track.innerHTML = '<a class="map-home" href="index.html"><span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.5h12M2 8h12M2 12.5h12"/></svg></span><b>Contents</b></a>';
    const tree = document.createElement("div");
    tree.className = "map-tree";
    track.append(tree);

    const at = {}; // module id -> [lane, row centre]
    let rows = 0;
    C.parts.forEach((title, part) => {
      const heading = document.createElement("div");
      heading.className = "part-name";
      heading.textContent = `${part + 1}. ${title}`;
      tree.append(heading);
      rows++;
      for (const m of C.modules.filter((x) => x.part === part)) {
        const a = document.createElement("a");
        a.href = m.file;
        a.className = "map-node";
        a.dataset.id = m.id;
        a.classList.toggle("done", isDone(m.id));
        a.style.setProperty("--block", `var(--part-${part})`);
        a.style.setProperty("--row", m.row);
        if (m === current) a.setAttribute("aria-current", "page");
        a.innerHTML = '<span class="cube" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="caption"></span>';
        a.querySelector(".caption").textContent = `${m.num} · ${m.title}`;
        if (m.side) a.setAttribute("aria-label", `${m.num} · ${m.title} (optional)`);
        tree.append(a);
        at[m.id] = [m.row, rows + 0.5];
        rows++;
      }
    });

    // Branches leave and rejoin through the outer lane, clear of nodes between.
    const lanes = Math.max(...C.modules.map((m) => m.row)) || 1;
    const edge = (from, to, side) => {
      const [x1, y1] = at[from], [x2, y2] = at[to];
      const path = x2 > x1 ? `C${x2} ${y1} ${x2} ${y1} ${x2} ${y2}` : `C${x1} ${y2} ${x1} ${y2} ${x2} ${y2}`;
      return `<path class="${side ? "side" : ""}" d="M${x1} ${y1}${path}"/>`;
    };
    const first = C.modules[0].id;
    const edges = [`<path d="M0 0V${at[first][1]}"/>`];
    for (const m of C.modules) {
      for (const id of m.after) edges.push(edge(id, m.id, m.side));
      if (m.rejoins) edges.push(edge(m.id, m.rejoins, true));
    }
    tree.insertAdjacentHTML("afterbegin",
      `<svg class="map-edges" viewBox="0 0 ${lanes} ${rows}" preserveAspectRatio="none" aria-hidden="true">${edges.join("")}</svg>`);
    track.style.setProperty("--rows", rows);
    track.style.setProperty("--lanes", lanes);

    const markScrolled = () => document.documentElement.classList.toggle("scrolled", scrollY > 60);
    addEventListener("scroll", markScrolled, { passive: true });
    markScrolled();

    const sections = document.createElement("div");
    sections.id = "sections";
    sections.innerHTML = "<strong>On this page</strong>";
    for (const h of document.querySelectorAll("main > h2, main > h3, #outline > h2")) {
      if (!h.id) {
        const slug = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
        let id = slug;
        for (let n = 2; document.getElementById(id); n++) id = slug + "-" + n;
        h.id = id;
      }
      const a = document.createElement("a");
      a.href = "#" + h.id;
      a.textContent = h.textContent;
      if (h.tagName === "H3") a.className = "subsection";
      sections.append(a);
    }

    let open;
    function close() {
      open?.setAttribute("aria-expanded", "false");
      open = null;
    }
    function toggle(label, panel) {
      const button = document.createElement("button");
      button.textContent = label;
      button.setAttribute("aria-controls", panel.id);
      button.setAttribute("aria-expanded", "false");
      button.onclick = () => {
        const expand = open !== button;
        close();
        if (!expand) return;
        open = button;
        button.setAttribute("aria-expanded", "true");
        if (panel === track) centerMap(track);
        else panel.scrollTop = 0;
      };
      nav.append(button, panel);
    }
    toggle("☰ Course", track);
    toggle("On this page", sections);
    centerMap(track);
    matchMedia("(min-width: 60rem)").addEventListener("change", () => {
      close();
      centerMap(track);
    });
    sections.addEventListener("click", close);
    nav.addEventListener("click", e => { if (e.target.closest(".gear")) close(); });
    document.addEventListener("click", e => { if (!nav.contains(e.target)) close(); });
    nav.addEventListener("keydown", e => {
      if (open && e.key === "Escape") {
        open.focus();
        close();
      }
    });
  }

  function centerMap(track) {
    const node = track.querySelector("[aria-current]");
    if (node) track.scrollTop = node.offsetTop - track.clientHeight / 2;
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
      next = byId[current.rejoins] || C.modules.find((m) => m.side && m.after[0] === current.id);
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
    if (next) link(next, "next", current.rejoins && current.side ? "Back to the main line" : "Next");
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

  outline();
  drawMap();
  moduleFooter();
})();
