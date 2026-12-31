#!/usr/bin/env python3
"""Keep a course folder in step with its toc.js. Needs Python 3.9 or later and nothing else.

    python3 course.py sync path/to/course     create missing files, refresh page headers and reader/
    python3 course.py check path/to/course    report broken links, unfinished pages and outline mismatches
    python3 course.py reader path/to/folder   copy only reader/, for a home page that uses it

sync never touches a page's <main>, course.css, icons or the manifest once they exist.
"""
import argparse
import html
import json
import re
import shutil
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote

ASSETS = Path(__file__).resolve().parent.parent / "assets"
MATH_FONT = "stix-two-math"

# ---- toc.js

REQUIRED = ("key", "title", "outcome", "parts", "order", "modules")
MODULE_REQUIRED = ("id", "num", "part", "row", "file", "title", "goal", "after")


def load_toc(folder):
    path = folder / "toc.js"
    if not path.exists():
        sys.exit(f"{path} doesn't exist. Save the approved outline there first.")
    name, _, value = path.read_text(encoding="utf-8").partition("=")
    if name.strip() != "window.COURSE":
        sys.exit(f"{path} must contain only: window.COURSE = {{ ...JSON... }};")
    try:
        toc = json.loads(value.strip().rstrip(";"))
    except json.JSONDecodeError as e:
        sys.exit(f"{path} isn't valid JSON after 'window.COURSE =': {e}")
    problems = toc_problems(toc)
    if problems:
        sys.exit("\n".join(f"{path}: {p}" for p in problems))
    return toc


def toc_problems(toc):
    missing = [f"missing \"{k}\"" for k in REQUIRED if k not in toc]
    missing += [f"module {m.get('id', i)!r} is missing \"{k}\"" for i, m in enumerate(toc.get("modules", []))
                for k in MODULE_REQUIRED if k not in m]
    if missing:
        return missing
    problems = []
    modules, order = toc["modules"], toc["order"]
    ids = [m["id"] for m in modules]
    for field in ("id", "file", "num"):
        values = [m[field] for m in modules]
        problems += [f"two modules share the {field} {v!r}" for v in sorted({v for v in values if values.count(v) > 1})]
    main_line = [m["id"] for m in modules if not m.get("side")]
    if sorted(order) != sorted(main_line):
        problems.append(f"\"order\" must list every module that isn't a side module once; differs on {sorted(set(order) ^ set(main_line))}")
    for m in modules:
        if not 0 <= m["part"] < len(toc["parts"]):
            problems.append(f"{m['id']}: part {m['part']} isn't in \"parts\"")
        for other in m["after"] + ([m["rejoins"]] if m.get("rejoins") else []):
            if other not in ids:
                problems.append(f"{m['id']}: no module has the id {other!r}")
        for before in m["after"]:
            if m["id"] in order and before in order and order.index(before) >= order.index(m["id"]):
                problems.append(f"{m['id']} comes before {before} in \"order\" but builds on it")
        if m.get("side") and not m["after"]:
            problems.append(f"{m['id']}: a side module needs the module it branches from in \"after\"")
    if not problems:
        lanes = lambda part: {m["row"] for m in modules if m["part"] == part and not m.get("side")}
        problems += [f"{' and '.join(toc['parts'][p] for p in group)} are parallel, so give their modules different rows"
                     for group in parallel_series(toc) if len(set().union(*map(lanes, group))) < sum(len(lanes(p)) for p in group)]
    for known in toc.get("edges", {}).get("known", []):
        problems += [f"an assumption points to the unknown module {i!r}" for i in known["modules"] if i not in ids]
    return problems


def parallel_series(toc):
    """Groups of neighboring parts that don't build on one another, as in reader/course.js."""
    by_id = {m["id"]: m for m in toc["modules"]}
    builds_on = lambda m, part: any(by_id[i]["part"] == part or builds_on(by_id[i], part) for i in m["after"])
    groups = []
    for part in range(len(toc["parts"])):
        modules = [by_id[i] for i in toc["order"] if by_id[i]["part"] == part]
        if not modules:
            continue
        if groups and not any(builds_on(m, other) for m in modules for other in groups[-1]):
            groups[-1].append(part)
        else:
            groups.append([part])
    return [g for g in groups if len(g) > 1]


# ---- Pages

GENERATED = re.compile(
    r'<(meta charset|meta name="viewport"|title>|link rel="(icon|apple-touch-icon|manifest)"'
    r'|link rel="stylesheet" href="([^"]*reader/reader|course)\.css"'
    r'|script src="([^"]*reader/(reader|course)|toc|course-map)\.js")')
HEADER = re.compile(r'\A.*?<body[^>]*>\s*(?:<nav class="course-map"[^>]*></nav>\s*)?', re.S)


def header(toc, slug, module=None, extra=()):
    """Everything above <main>. Lines in extra are the page's own additions to <head>."""
    text = lambda s: html.escape(s, quote=False)
    title = f"{text(module['title'])} · {text(toc['title'])}" if module else text(toc["title"])
    body = f'<body data-module="{module["id"]}">' if module else "<body>"
    more = "".join(line + "\n" for line in extra)
    return f"""<!DOCTYPE html>
<html lang="{toc.get('lang', 'en')}" data-course="{slug}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="stylesheet" href="reader/reader.css">
<link rel="stylesheet" href="course.css">
{more}<script src="reader/reader.js"></script>
<script src="toc.js" defer></script>
<script src="reader/course.js" defer></script>
</head>
{body}
<nav class="course-map" aria-label="Course"></nav>
"""


def with_header(page, toc, slug, module=None):
    """The page with a current header, or None if it has no <body> to attach one to."""
    old = HEADER.match(page)
    if not old:
        return None
    head = re.search(r"<head>\n?(.*?)</head>", old[0], re.S)
    extra = [line for line in (head[1].splitlines() if head else []) if line.strip() and not GENERATED.match(line.strip())]
    return header(toc, slug, module, extra) + page[old.end():]


def new_module(module):
    text = lambda s: html.escape(s, quote=False)
    parts = [f'<main class="module">\n<h1><span class="num">{module["num"]}</span> {text(module["title"])}</h1>']
    parts += [f"<h2>{text(s)}</h2>" for s in module.get("sections", [])]
    parts.append('<h2>Check your understanding</h2>\n<ol class="questions">\n</ol>')
    if module.get("exercise"):
        parts.append('<h2>Exercises</h2>\n<ol class="exercises">\n</ol>')
    parts.append('<h2>Further reading</h2>\n<ul class="reading">\n</ul>\n<p class="search-terms">Search terms: <span></span></p>')
    return "\n\n".join(parts) + "\n</main>\n</body>\n</html>\n"


def new_contents(toc):
    text = lambda s: html.escape(s, quote=False)
    outcome = toc["outcome"].replace("After this course I can", "After this course you can", 1)
    return f"""<main>
<h1>{text(toc["title"])}</h1>

<p class="outcome">{text(outcome)}</p>

<h2>Assumptions</h2>
<ul id="assumptions"></ul>

<div id="outline"></div>
</main>
</body>
</html>
"""


def pages(toc):
    yield "index.html", None
    for module in toc["modules"]:
        yield module["file"], module


# ---- sync

def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def reader_files(folder):
    """The skill's reader files this folder needs. The math font is large, so only pages with equations get it."""
    math = any("<math" in p.read_text(encoding="utf-8") for p in folder.glob("*.html"))
    for source in sorted((ASSETS / "reader").rglob("*")):
        if source.is_file() and source.name != ".DS_Store" and (math or not source.name.startswith(MATH_FONT)):
            yield source, folder / "reader" / source.relative_to(ASSETS / "reader")


def is_current(source, copy):
    return copy.exists() and copy.read_bytes() == source.read_bytes()


def copy_reader(folder):
    for source, copy in reader_files(folder):
        if not is_current(source, copy):
            print("replaced" if copy.exists() else "created", copy)
            copy.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, copy)


def sync(folder):
    slug = folder.resolve().name
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug):
        sys.exit(f"Rename {slug!r}: use lowercase letters and digits with single hyphens.")
    toc = load_toc(folder)
    for source in sorted((ASSETS / "starter").rglob("*")):
        target = folder / source.relative_to(ASSETS / "starter")
        if not source.is_file() or source.name == ".DS_Store" or target.exists():
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        if source.suffix in (".css", ".webmanifest"):
            title = json.dumps(toc["title"], ensure_ascii=False)[1:-1]
            write(target, source.read_text(encoding="utf-8").replace("COURSE-SLUG", slug).replace("COURSE-TITLE", title))
        else:
            shutil.copyfile(source, target)
        print("created", target)
    for name, module in pages(toc):
        path = folder / name
        if path.exists():
            old = path.read_text(encoding="utf-8")
            new = with_header(old, toc, slug, module)
            if new is None:
                sys.exit(f"{path} has no <body>, so its header can't be refreshed.")
            if new != old:
                write(path, new)
                print("refreshed the header of", path)
        else:
            write(path, header(toc, slug, module) + (new_module(module) if module else new_contents(toc)))
            print("created", path)
    copy_reader(folder)


# ---- Parsing, shared with export.py

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
# HTMLParser lowercases names, but SVG is case-sensitive once it leaves HTML.
SVG_NAMES = {n.lower(): n for n in """viewBox preserveAspectRatio linearGradient radialGradient clipPath textPath foreignObject
    gradientUnits gradientTransform spreadMethod patternUnits patternContentUnits patternTransform clipPathUnits maskUnits
    maskContentUnits markerWidth markerHeight markerUnits refX refY startOffset textLength lengthAdjust pathLength
    feGaussianBlur feOffset feMerge feMergeNode feColorMatrix feBlend feFlood feComposite stdDeviation""".split()}


class Page(HTMLParser):
    """Builds an element tree and records markup that wouldn't survive conversion to XHTML."""

    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.root = ET.Element("document")
        self.stack = [self.root]
        self.problems = []
        self.feed(text)
        self.close()
        self.problems += [f"<{e.tag}> is never closed" for e in self.stack[1:]]

    def problem(self, message):
        self.problems.append(f"line {self.getpos()[0]}: {message}")

    def handle_starttag(self, tag, attrs):
        e = ET.SubElement(self.stack[-1], SVG_NAMES.get(tag, tag),
                          {SVG_NAMES.get(k, k): k if v is None else v for k, v in attrs})
        if tag not in VOID:
            self.stack.append(e)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.stack.pop()

    def handle_endtag(self, tag):
        tag = SVG_NAMES.get(tag, tag)
        if tag not in [e.tag for e in self.stack]:
            self.problem(f"</{tag}> has no opening tag")
            return
        while self.stack[-1].tag != tag:
            self.problem(f"<{self.stack.pop().tag}> isn't closed before </{tag}>")
        self.stack.pop()

    def handle_data(self, data):
        parent = self.stack[-1]
        if parent.tag in ("document", "html", "head") and data.strip():
            self.problem(f"stray text outside the page body: {data.strip()[:40]!r}")
        if len(parent):
            parent[-1].tail = (parent[-1].tail or "") + data
        else:
            parent.text = (parent.text or "") + data


def text_of(e):
    return " ".join("".join(e.itertext()).split())


def has_class(e, name):
    return name in e.get("class", "").split()


def give_headings_ids(main):
    """Give headings the ids reader/course.js gives them in the browser."""
    used = {e.get("id") for e in main.iter() if e.get("id")}
    for e in main:
        if e.tag in ("h2", "h3") and not e.get("id"):
            base = re.sub(r"[^a-z0-9]+", "-", text_of(e).lower()).strip("-") or "section"
            name, n = base, 2
            while name in used:
                name, n = f"{base}-{n}", n + 1
            used.add(name)
            e.set("id", name)


# ---- check

def letters(s):
    """Headings may hold markup that an outline can't, such as superscripts."""
    return re.sub(r"[\W_]+", "", s)


def is_remote(url):
    return bool(re.match(r"([a-z][a-z0-9+.-]*:|//)", url, re.I))


def page_problems(main, module):
    if module:
        h1 = main.find("h1")
        expected = f"{module['num']} {module['title']}"
        if h1 is None or text_of(h1) != " ".join(expected.split()):
            yield f"the heading should read {expected!r}, as in toc.js"
        headings = [letters(text_of(e)) for e in main.iter() if e.tag in ("h2", "h3")]
        for section in module.get("sections", []):
            if letters(section) not in headings:
                yield f"toc.js lists the section {section!r}, but no heading matches"
    children = list(main)
    for i, e in enumerate(children):
        if e.tag == "h2":
            following = children[i + 1] if i + 1 < len(children) else None
            if following is None or following.tag in ("h1", "h2"):
                yield f"nothing is written under {text_of(e)!r}"
    widgets = [e for e in main.iter("figure") if has_class(e, "widget")]
    filled_by_scripts = {child for w in widgets for child in w.iter()}
    for e in main.iter():
        if e.tag in ("ol", "ul") and not len(e) and e.get("id") != "assumptions" and e not in filled_by_scripts:
            yield f"empty <{e.tag} class=\"{e.get('class', '')}\">"
        if has_class(e, "search-terms") and not any(text_of(s) for s in e.iter("span")):
            yield "no search terms"
        if e.tag == "img" and e.get("alt") is None:
            yield f"{e.get('src')} has no alt text"
    for w in widgets:
        if w.find(".//figcaption") is None:
            yield f"widget {w.get('id', '')} has no <figcaption>"
        if not w.get("data-alt", "").strip():
            yield f"widget {w.get('id', '')} has no data-alt, the description that replaces it in exports"


def check(folder):
    toc = load_toc(folder)
    slug = folder.resolve().name
    problems, trees = [], {}
    report = lambda name, message: problems.append(f"{name}: {message}")

    for name, module in pages(toc):
        path = folder / name
        if not path.exists():
            report(name, "missing; run sync to create it")
            continue
        text = path.read_text(encoding="utf-8")
        if with_header(text, toc, slug, module) != text:
            report(name, "the header is out of date; run sync")
        page = Page(text)
        for problem in page.problems:
            report(name, problem)
        main = page.root.find(".//main")
        if main is None:
            report(name, "has no <main>")
            continue
        give_headings_ids(main)
        trees[name] = page.root
        for problem in page_problems(main, module):
            report(name, problem)

    ids = {name: {e.get("id") for e in root.iter()} for name, root in trees.items()}
    for name, root in trees.items():
        for e in root.iter():
            for attribute in ("href", "src"):
                url = e.get(attribute)
                if not url:
                    continue
                if is_remote(url):
                    if e.tag != "a" and not url.startswith("data:"):
                        report(name, f"loads {url}, which won't work offline")
                    continue
                file, _, anchor = unquote(url).partition("#")
                if file and not (folder / file.partition("?")[0]).exists():
                    report(name, f"links to {file}, which doesn't exist")
                elif anchor and (file or name) in ids and anchor not in ids[file or name]:
                    report(name, f"links to {url}, but no element has that id")

    listed = {name for name, _ in pages(toc)}
    for path in sorted(folder.glob("*.html")):
        if path.name not in listed:
            report(path.name, "isn't in toc.js, so nothing links to it")
    css = folder / "course.css"
    if not css.exists() or f'[data-course="{slug}"]' not in css.read_text(encoding="utf-8"):
        report("course.css", f'has no rules for [data-course="{slug}"]')
    for source, copy in reader_files(folder):
        if not is_current(source, copy):
            report(copy.relative_to(folder), ("differs from the skill's copy" if copy.exists() else "missing") + "; run sync")

    for group in parallel_series(toc):
        print("Can be read in any order:", ", ".join(toc["parts"][p] for p in group))
    if problems:
        print("\n".join(problems))
        sys.exit(f"{len(problems)} problem{'s' * (len(problems) > 1)} in {folder}")
    print(f"{folder}: {len(trees)} pages, no problems")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=("sync", "check", "reader"))
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    {"sync": sync, "check": check, "reader": copy_reader}[args.command](args.folder)
