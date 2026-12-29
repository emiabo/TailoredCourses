// Reading settings shared by the landing page and every course. Load it in
// <head> without defer so saved themes apply before the first paint.
(() => {
  const KEY = "tailored-courses:reader";
  const root = document.documentElement;
  const dark = matchMedia("(prefers-color-scheme: dark)");

  const PALETTES = { stone: "Stone", forest: "Forest", ocean: "Ocean", brick: "Brick", heather: "Heather", contrast: "High contrast" };
  const FONTS = ["system", "source", "literata", "bitter", "sans"];
  const COLORS = { bg: "Background", surface: "Panels", text: "Text", accent: "Links" };
  const FACES = { heading: "Headings", body: "Body", mono: "Code" };
  const BUNDLED = ["Source Sans 3", "Source Serif 4", "Work Sans", "Literata", "Bitter", "Figtree"];
  const APPLE_SANS = "San Francisco";
  const SLIDERS = {
    margin: { label: "Side margins", min: 8, max: 36, step: 1, value: 20, unit: "px" },
    measure: { label: "Column width", min: 60, max: 100, step: 1, value: 85, unit: "%" },
    size: { label: "Text size", min: 14, max: 26, step: 1, value: 17, unit: "px" },
    leading: { label: "Line spacing", min: 1.3, max: 2.2, step: 0.05, value: 1.65, unit: "" },
  };

  // A page can name a shared palette or font pairing as its default on <html>.
  const pageDefault = { palette: root.dataset.palette, fonts: root.dataset.fonts };

  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch {}
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* applies to this page only */ }
  };

  const isDark = () => (prefs.mode ? prefs.mode === "dark" : dark.matches);

  function setCustomColors(el) {
    for (const name in COLORS) {
      const c = prefs.customColors;
      if (c) el.style.setProperty("--" + name, `light-dark(${c.light[name]}, ${c.dark[name]})`);
      else el.style.removeProperty("--" + name);
    }
  }

  function setCustomFonts(el) {
    for (const face in FACES) {
      const name = prefs.customFonts?.[face].replace(/["\\]/g, "").trim();
      const prop = face === "mono" ? "--mono" : `--${face}-font`;
      const fallback = face === "mono" ? "monospace" : "system-ui, sans-serif";
      if (name) el.style.setProperty(prop, name === APPLE_SANS ? fallback : `"${name}", ${fallback}`);
      else el.style.removeProperty(prop);
    }
  }

  function apply() {
    const choose = (key, value) => (value ? (root.dataset[key] = value) : delete root.dataset[key]);
    choose("mode", prefs.mode);
    choose("palette", prefs.palette ?? pageDefault.palette);
    choose("fonts", prefs.fonts ?? pageDefault.fonts);

    root.removeAttribute("style");
    if (prefs.palette === "custom") setCustomColors(root);
    if (prefs.fonts === "custom") setCustomFonts(root);
    if (prefs.measure) root.style.setProperty("--fraction", prefs.measure / 100);
    if (prefs.size) root.style.setProperty("--size", prefs.size + "px");
    if (prefs.margin) root.style.setProperty("--margin", prefs.margin + "px");
    if (prefs.leading) root.style.setProperty("--leading", prefs.leading);
    // Canvas widgets redraw with the new colors.
    dispatchEvent(new Event("readerchange"));
  }
  apply();
  dark.addEventListener("change", apply);

  // Name the font a stack resolves to on this device.
  const pen = document.createElement("canvas").getContext("2d");
  const width = (font) => { pen.font = "40px " + font; return pen.measureText("Hamburgefonstiv 0123").width; };
  const installed = (name) => ["serif", "monospace"].some((f) => width(`"${name}", ${f}`) !== width(f));
  function fontName(stack) {
    const names = stack.split(",").map((s) => s.trim().replace(/^["']|["']$/g, ""));
    if (/^(system-ui|ui-monospace)$/.test(names[0]) && /Mac|iPhone|iPad/.test(navigator.platform)) {
      return names[0] === "system-ui" ? APPLE_SANS : "SF Mono";
    }
    const real = names.filter((n) => !/^(system-ui|-apple-system|ui-monospace|serif|sans-serif|monospace)$/.test(n));
    return real.find((n) => BUNDLED.includes(n) || installed(n)) ?? (/^system/.test(names[0]) ? "System font" : real.at(-1));
  }

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  function tile(group, value, ...content) {
    const input = el("input", { type: "radio", name: group, value });
    return el("label", { className: "tile" }, input, ...content);
  }

  function swatches() {
    const row = el("span", { className: "swatches" });
    for (const name of ["surface", "accent", "text"]) {
      const s = el("span");
      s.style.background = `var(--${name})`;
      row.append(s);
    }
    return row;
  }

  function buildMenu() {
    const theme = window.COURSE?.theme ?? {};
    const inCourse = !!window.COURSE;
    // The page's own theme is stored as "no choice", so each course keeps its look.
    const own = {
      palette: theme.palette ? "page" : pageDefault.palette ?? "stone",
      fonts: theme.fonts ? "page" : pageDefault.fonts ?? "system",
    };

    const button = el("button", { type: "button", className: "gear", title: "Reading settings" });
    button.setAttribute("aria-label", "Reading settings");
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M10.3 2h3.4l.5 2.7 1.7.7L18.2 3.8l2.4 2.4-1.6 2.3.7 1.7 2.7.5v3.4l-2.7.5-.7 1.7 1.6 2.3-2.4 2.4-2.3-1.6-1.7.7-.5 2.7h-3.4l-.5-2.7-1.7-.7-2.3 1.6-2.4-2.4 1.6-2.3-.7-1.7-2.7-.5v-3.4l2.7-.5.7-1.7L3.4 6.2l2.4-2.4 2.3 1.6 1.7-.7zM12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z"/></svg>';
    const menu = el("form", { id: "reader-menu", popover: "auto" });
    menu.setAttribute("aria-label", "Reading settings");
    button.popoverTargetElement = menu;

    const group = (title, className, ...tiles) => {
      const set = el("fieldset", {}, el("legend", { textContent: title }), el("div", { className }, ...tiles));
      menu.append(set);
      return set;
    };

    group("Appearance", "modes", tile("mode", "system", "System"), tile("mode", "light", "Light"), tile("mode", "dark", "Dark"));

    const paletteTile = (value, name) => {
      const t = tile("palette", value, el("span", { textContent: name }), swatches());
      t.dataset.palette = value;
      return t;
    };
    const customPalette = tile("palette", "custom");
    const palettes = Object.entries(PALETTES).map(([value, name]) => paletteTile(value, name));
    if (theme.palette) palettes.unshift(paletteTile("page", theme.palette));
    const colorEditor = el("div", { className: "editor" });
    for (const [name, label] of Object.entries(COLORS)) {
      colorEditor.append(el("label", {}, label, el("input", { type: "color", name: "color-" + name })));
    }
    group("Colors", "tiles", ...palettes, customPalette).append(colorEditor);

    const fontTile = (value) => {
      const t = tile("fonts", value);
      t.dataset.fonts = value;
      return t;
    };
    const customFonts = tile("fonts", "custom");
    const fonts = (theme.fonts ? ["page", ...FONTS] : FONTS).map(fontTile);
    const fontEditor = el("div", { className: "editor" });
    for (const [face, label] of Object.entries(FACES)) {
      const input = el("input", { name: "font-" + face, autocomplete: "off", spellcheck: false });
      input.setAttribute("list", "reader-fonts");
      fontEditor.append(el("label", {}, label, input));
    }
    const known = [...BUNDLED, "Georgia", "Verdana", "Charter", "Iowan Old Style", "Palatino", "Avenir Next", "Segoe UI", "Roboto", "SF Mono", "Menlo", "Consolas", "Cascadia Code", "JetBrains Mono"];
    fontEditor.append(el("datalist", { id: "reader-fonts" },
      ...known.filter((n) => BUNDLED.includes(n) || installed(n)).map((value) => el("option", { value }))));
    group("Fonts", "tiles", ...fonts, customFonts).append(fontEditor);

    if (inCourse) {
      for (const [name, s] of Object.entries(SLIDERS)) {
        const range = el("input", { type: "range", name, min: s.min, max: s.max, step: s.step });
        menu.append(el("label", { className: "slider " + name }, s.label, el("output"), range));
      }
    }
    menu.append(el("button", { type: "button", className: "reset", textContent: "Restore defaults" }));

    (document.querySelector(".course-map") ?? document.body).append(button, menu);

    // One line per role; headings and body share a line when they match.
    const listFonts = (t, { heading, body, mono }) => {
      t.append(el("span", { className: "heading", textContent: heading }));
      if (body !== heading) t.append(el("span", { className: "body", textContent: body }));
      t.append(el("span", { className: "mono", textContent: mono }));
    };
    const fontsOf = (t) => {
      const css = getComputedStyle(t);
      return {
        heading: fontName(css.getPropertyValue("--heading-font")),
        body: fontName(css.getPropertyValue("--body-font")),
        mono: fontName(css.getPropertyValue("--mono")),
      };
    };
    fonts.forEach((t) => listFonts(t, fontsOf(t)));

    const field = (name) => menu.elements[name];

    // Seed custom colors from what is on screen, in both modes.
    function currentColors() {
      const probe = el("i");
      probe.dataset.palette = prefs.palette ?? own.palette;
      root.append(probe);
      const read = (scheme) => {
        probe.style.colorScheme = scheme;
        return Object.fromEntries(Object.keys(COLORS).map((name) => {
          probe.style.color = `var(--${name})`;
          const rgb = getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3);
          return [name, "#" + rgb.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")];
        }));
      };
      const colors = { light: read("light"), dark: read("dark") };
      probe.remove();
      return colors;
    }

    function showCustom(t, exists, label) {
      t.classList.toggle("add", !exists);
      t.querySelectorAll("span").forEach((s) => s.remove());
      t.querySelector("input").setAttribute("aria-label", label);
      if (!exists) t.append(el("span", { textContent: "+" }));
    }

    function refresh() {
      field("mode").value = prefs.mode ?? "system";
      field("palette").value = prefs.palette ?? own.palette;
      field("fonts").value = prefs.fonts ?? own.fonts;

      showCustom(customPalette, !!prefs.customColors, "Custom colors");
      setCustomColors(customPalette);
      if (prefs.customColors) customPalette.append(el("span", { textContent: "Custom" }), swatches());
      colorEditor.hidden = prefs.palette !== "custom";
      if (!colorEditor.hidden) {
        const colors = prefs.customColors[isDark() ? "dark" : "light"];
        for (const name in COLORS) field("color-" + name).value = colors[name];
      }

      showCustom(customFonts, !!prefs.customFonts, "Custom fonts");
      setCustomFonts(customFonts);
      if (prefs.customFonts) listFonts(customFonts, prefs.customFonts);
      fontEditor.hidden = prefs.fonts !== "custom";
      if (!fontEditor.hidden) {
        for (const face in FACES) {
          if (field("font-" + face) !== document.activeElement) field("font-" + face).value = prefs.customFonts[face];
        }
      }

      if (inCourse) {
        for (const [name, s] of Object.entries(SLIDERS)) {
          field(name).value = prefs[name] ?? s.value;
          field(name).previousElementSibling.value = field(name).value + s.unit;
        }
      }
    }

    menu.addEventListener("input", ({ target: { name, value } }) => {
      if (name === "mode") prefs.mode = value === "system" ? undefined : value;
      else if (name === "palette") {
        if (value === "custom") prefs.customColors ??= currentColors();
        prefs.palette = value === own.palette ? undefined : value;
      } else if (name === "fonts") {
        if (value === "custom") prefs.customFonts ??= fontsOf(root);
        prefs.fonts = value === own.fonts ? undefined : value;
      } else if (name.startsWith("color-")) prefs.customColors[isDark() ? "dark" : "light"][name.slice(6)] = value;
      else if (name.startsWith("font-")) prefs.customFonts[name.slice(5)] = value;
      else prefs[name] = Number(value);
      save();
      apply();
      refresh();
    });
    menu.addEventListener("submit", (e) => e.preventDefault());
    menu.querySelector(".reset").addEventListener("click", () => {
      // Keep saved custom themes available in their tiles.
      prefs = { customColors: prefs.customColors, customFonts: prefs.customFonts };
      save();
      apply();
      refresh();
    });
    menu.addEventListener("toggle", (e) => button.setAttribute("aria-expanded", String(e.newState === "open")));
    dark.addEventListener("change", refresh);
    refresh();
  }

  document.addEventListener("DOMContentLoaded", buildMenu);
})();
