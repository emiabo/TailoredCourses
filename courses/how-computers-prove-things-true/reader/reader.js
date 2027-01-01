// Reading settings for course pages and an optional home page. Load it in <head>
// without defer, after the stylesheets, so saved settings apply before the first paint.
// Each page keeps its own theme; these settings exist for readers who need larger text,
// more contrast, other colors or a font they can read more easily.
//
// Copied into each course by the tailored-course skill's scripts/course.py. Edit the
// skill's copy; changes made here are overwritten.
(() => {
  const KEY = "tailored-courses:settings";
  const root = document.documentElement;
  const darkQuery = matchMedia("(prefers-color-scheme: dark)");
  const contrastQuery = matchMedia("(prefers-contrast: more)");

  const SLIDERS = {
    scale: { label: "Text size", min: 0.5, max: 1.6, step: 0.05, value: 1, prop: "--text-scale", show: (v) => Math.round(v * 100) + "%" },
    leading: { label: "Line spacing", min: 1, max: 2.2, step: 0.05, value: 1.6, prop: "--leading", show: (v) => v.toFixed(2) },
    chars: { label: "Line length", min: 50, max: 90, step: 2, value: 68, prop: "--chars", show: (v) => v + " characters" },
  };
  // What each end of a slider looks like.
  const ENDS = {
    scale: ["M9 16.5 12 9l3 7.5M10 14h4", "M5 19 12 3l7 16M7.6 13.5h8.8"],
    leading: ["M5 9h14M5 12h14M5 15h14", "M5 5h14M5 12h14M5 19h14"],
    chars: ["M8.5 6h7M8.5 10h7M8.5 14h7M8.5 18h4", "M3 6h18M3 10h18M3 14h18M3 18h11"],
  };
  const SUN = "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4";
  const MOON = "M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z";
  const COLORS = { bg: "Background", text: "Text", accent: "Links and accents" };
  const FACES = {
    body: { label: "Body", prop: "--body-font" },
    heading: { label: "Headings", prop: "--heading-font" },
    code: { label: "Code", prop: "--mono" },
  };

  let prefs = {};
  try {
    prefs = JSON.parse(localStorage.getItem(KEY)) ?? {};
    localStorage.removeItem("tailored-courses:reader"); // settings from the previous design
  } catch {}
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* applies to this page only */ }
  };
  const isDark = () => (prefs.mode ? prefs.mode === "dark" : darkQuery.matches);

  const loaded = new Set();
  function linkGoogleFont(url) {
    if (loaded.has(url)) return;
    loaded.add(url);
    document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: url }));
  }

  function apply() {
    const set = (key, value) => (value ? (root.dataset[key] = value) : delete root.dataset[key]);
    set("mode", prefs.mode);
    const contrast = prefs.colors === "contrast" || (!prefs.colors && contrastQuery.matches);
    set("contrast", contrast ? "more" : null);

    root.removeAttribute("style");
    if (prefs.colors === "custom" && prefs.custom) {
      const { light, dark } = prefs.custom;
      for (const name in COLORS) root.style.setProperty("--" + name, `light-dark(${light[name]}, ${dark[name]})`);
      root.style.setProperty("--surface",
        `light-dark(color-mix(in oklab, ${light.text} 9%, ${light.bg}), color-mix(in oklab, ${dark.text} 9%, ${dark.bg}))`);
    }
    for (const s of Object.keys(SLIDERS)) {
      if (prefs[s]) root.style.setProperty(SLIDERS[s].prop, prefs[s]);
    }
    // A chosen font goes first, with the page's own stack behind it as the fallback.
    for (const [face, { prop }] of Object.entries(FACES)) {
      const font = prefs.fonts?.[face];
      if (!font) continue;
      if (font.url) linkGoogleFont(font.url);
      const own = getComputedStyle(root).getPropertyValue(prop).trim();
      root.style.setProperty(prop, `"${font.name}", ${own}`);
    }
    // Canvas widgets redraw with the new colors.
    dispatchEvent(new Event("readerchange"));
  }
  apply();
  darkQuery.addEventListener("change", apply);
  contrastQuery.addEventListener("change", apply);

  // Font detection: a font this browser can use changes the width of a test string.
  const pen = document.createElement("canvas").getContext("2d");
  const width = (font) => { pen.font = "40px " + font; return pen.measureText("Hamburgefonstiv 0123 il1").width; };
  const available = (name) => ["serif", "monospace"].some((f) => width(`"${name}", ${f}`) !== width(f));
  const GENERIC = /^(system-ui|-apple-system|ui-monospace|ui-serif|ui-sans-serif|serif|sans-serif|monospace|math|sans-serif-condensed)$/;
  function fontName(stack) {
    const names = stack.split(",").map((s) => s.trim().replace(/^["']|["']$/g, ""));
    for (const n of names) {
      if (n === "system-ui" || n === "-apple-system") return /Mac|iPhone|iPad/.test(navigator.platform) ? "San Francisco" : "System font";
      if (n === "ui-monospace" && /Mac|iPhone|iPad/.test(navigator.platform)) return "SF Mono";
      if (!GENERIC.test(n) && available(n)) return n;
    }
    return names.find((n) => !GENERIC.test(n)) ?? names[0];
  }

  function googleFont(name) {
    const family = encodeURIComponent(name).replace(/%20/g, "+");
    const urls = [
      `https://fonts.googleapis.com/css2?family=${family}:ital,wght@0,400;0,700;1,400;1,700&display=swap`,
      `https://fonts.googleapis.com/css2?family=${family}&display=swap`,
    ];
    const attempt = (i) => new Promise((resolve) => {
      if (i >= urls.length) return resolve(null);
      const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: urls[i] });
      link.onload = async () => {
        const faces = await document.fonts.load(`16px "${name}"`).catch(() => []);
        if (faces.length) { loaded.add(urls[i]); resolve(urls[i]); }
        else { link.remove(); resolve(null); }
      };
      link.onerror = () => { link.remove(); resolve(attempt(i + 1)); };
      document.head.append(link);
    });
    return attempt(0);
  }

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  function icon(path) {
    const holder = document.createElement("template");
    holder.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    return holder.content;
  }

  function segmented(legend, name, options, icons = {}) {
    const labels = Object.entries(options).map(([value, text]) =>
      el("label", {}, el("input", { type: "radio", name, value }), icons[value] ? icon(icons[value]) : "", text));
    return el("fieldset", {}, el("legend", { textContent: legend }), el("div", { className: "segmented" }, ...labels));
  }

  function buildMenu() {
    const inCourse = !!root.dataset.course;
    const menu = el("form", { id: "reader-settings", className: "settings", popover: "auto" });
    menu.setAttribute("aria-label", "Reading settings");

    menu.append(segmented("Appearance", "mode", { system: "System", light: "Light", dark: "Dark" }, { light: SUN, dark: MOON }));

    const pickers = el("div", { className: "pickers" });
    for (const [name, text] of Object.entries(COLORS)) {
      pickers.append(el("label", {}, text, el("input", { type: "color", name: "color-" + name })));
    }
    const colors = segmented("Colors", "colors", { page: "Default", contrast: "High contrast", custom: "Custom" });
    colors.append(pickers);
    menu.append(colors);

    // A home page has little text of its own, so it offers only appearance and colors.
    for (const [name, s] of inCourse ? Object.entries(SLIDERS) : []) {
      const range = el("input", { type: "range", name, min: s.min, max: s.max, step: s.step });
      range.setAttribute("aria-label", s.label);
      const at = (v) => (v - s.min) / (s.max - s.min);
      const ruler = el("span", { className: "ruler" }, range);
      ruler.style.setProperty("--steps", Math.round((s.max - s.min) / s.step));
      ruler.style.setProperty("--default", at(s.value));
      s.render = (v) => {
        range.value = v;
        range.setAttribute("aria-valuetext", s.show(v));
        ruler.style.setProperty("--at", at(v));
        row.querySelector("output").value = s.show(v);
      };
      const row = el("div", { className: "slider" },
        el("div", {}, s.label, el("output")), icon(ENDS[name][0]), ruler, icon(ENDS[name][1]));
      menu.append(row);
    }

    if (inCourse) {
      const fonts = el("fieldset", {}, el("legend", { textContent: "Fonts" }));
      for (const [face, { label }] of Object.entries(FACES)) {
        const input = el("input", { name: "font-" + face, autocomplete: "off", spellcheck: false, enterKeyHint: "done" });
        input.setAttribute("list", "reader-fonts");
        input.setAttribute("aria-describedby", "font-status-" + face);
        fonts.append(el("label", { className: "font" }, label, input, el("output", { id: "font-status-" + face })));
      }
      const suggestions = ["Literata", "Source Serif 4", "Lexend", "Inter", "IBM Plex Sans", "JetBrains Mono",
        "Georgia", "Verdana", "Iowan Old Style", "Palatino", "Avenir Next", "Segoe UI", "Cascadia Code", "Consolas", "Menlo"];
      fonts.append(el("datalist", { id: "reader-fonts" }, ...suggestions.map((value) => el("option", { value }))));
      fonts.append(el("p", { className: "note", textContent: "Local fonts and Google Fonts are supported." }));
      menu.append(fonts);
    }

    if (!inCourse || window.COURSE?.home) {
      menu.append(el("p", { className: "note", textContent: "Settings apply to every course." }));
    }
    menu.append(el("button", { type: "button", className: "reset", textContent: "Restore defaults" }));

    // One button per slot; on course pages the top bar and the sidebar each have one.
    const slots = document.querySelectorAll("[data-settings]");
    const button = () => {
      const b = el("button", { type: "button", className: "icon-button settings-button", title: "Reading settings" },
        el("span", { textContent: "Aa", ariaHidden: "true" }));
      b.setAttribute("aria-label", "Reading settings");
      b.popoverTargetElement = menu;
      return b;
    };
    slots.forEach((slot) => slot.append(button()));
    if (!slots.length) document.body.append(button());
    document.body.append(menu);

    const field = (name) => menu.elements[name];

    // Seed custom colors from what is on screen, in both modes.
    function currentColors() {
      const probe = el("i");
      root.append(probe);
      const read = (scheme) => {
        probe.style.colorScheme = scheme;
        return Object.fromEntries(Object.keys(COLORS).map((name) => {
          probe.style.color = `var(--${name})`;
          const rgb = getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3);
          return [name, "#" + rgb.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")];
        }));
      };
      const result = { light: read("light"), dark: read("dark") };
      probe.remove();
      return result;
    }

    const status = {};
    function refresh() {
      field("mode").value = prefs.mode ?? "system";
      field("colors").value = prefs.colors ?? "page";
      pickers.hidden = prefs.colors !== "custom";
      if (!pickers.hidden) {
        const c = prefs.custom[isDark() ? "dark" : "light"];
        for (const name in COLORS) field("color-" + name).value = c[name];
      }
      for (const [name, s] of Object.entries(SLIDERS)) {
        s.render?.(prefs[name] ?? s.value);
      }
      for (const [face, { prop }] of inCourse ? Object.entries(FACES) : []) {
        const input = field("font-" + face);
        const own = prefs.fonts?.[face] ? null : getComputedStyle(root).getPropertyValue(prop);
        if (own) input.placeholder = fontName(own);
        if (input !== document.activeElement) input.value = prefs.fonts?.[face]?.name ?? "";
        menu.querySelector("#font-status-" + face).value = status[face] ?? "";
      }
    }

    async function chooseFont(face, name) {
      name = name.replace(/["\\]/g, "").trim();
      prefs.fonts ??= {};
      if (!name) {
        delete prefs.fonts[face];
        status[face] = "";
      } else if (available(name)) {
        prefs.fonts[face] = { name };
        status[face] = "Found on this device.";
      } else {
        status[face] = "Looking on Google Fonts…";
        refresh();
        const url = await googleFont(name);
        if (url) {
          prefs.fonts[face] = { name, url };
          status[face] = "Loaded from Google Fonts.";
        } else {
          status[face] = "This browser can’t use that font, and Google Fonts doesn’t have it.";
        }
      }
      save();
      apply();
      refresh();
    }

    menu.addEventListener("input", ({ target: { name, value } }) => {
      if (name.startsWith("font-")) return;
      if (name === "mode") prefs.mode = value === "system" ? undefined : value;
      else if (name === "colors") {
        if (value === "custom") prefs.custom ??= currentColors();
        prefs.colors = value === "page" ? undefined : value;
      } else if (name.startsWith("color-")) prefs.custom[isDark() ? "dark" : "light"][name.slice(6)] = value;
      else prefs[name] = Number(value) === SLIDERS[name].value ? undefined : Number(value);
      save();
      apply();
      refresh();
    });
    menu.addEventListener("change", ({ target }) => {
      if (target.name?.startsWith("font-")) chooseFont(target.name.slice(5), target.value);
    });
    menu.addEventListener("submit", (e) => {
      e.preventDefault();
      document.activeElement?.blur();
    });
    menu.querySelector(".reset").addEventListener("click", () => {
      // Keep custom colors so choosing Custom again brings them back, and on the
      // home page keep the settings its menu doesn't show.
      prefs = inCourse ? { custom: prefs.custom } : { ...prefs, mode: undefined, colors: undefined };
      for (const face in status) status[face] = "";
      save();
      apply();
      refresh();
    });
    menu.addEventListener("toggle", (e) => {
      document.querySelectorAll(".settings-button").forEach((b) => b.setAttribute("aria-expanded", String(e.newState === "open")));
      if (e.newState === "open") refresh();
    });
    darkQuery.addEventListener("change", refresh);
    refresh();
  }

  document.addEventListener("DOMContentLoaded", buildMenu);
})();
