#!/usr/bin/env python3
# /// script
# requires-python = ">=3.9"
# dependencies = ["pypdf>=5"]
# ///
"""Turn a course into one file for other readers.

    python3 export.py path/to/course epub     an e-reader book
    python3 export.py path/to/course md       Markdown, with images linked from the course folder
    uv run export.py path/to/course pdf       a typeset book

EPUB and Markdown need only Python 3.9 or later. PDF also needs pypdf, which uv supplies,
and Chrome, Edge or another Chromium browser of version 131 or later.

Files are written to exports/ in the current folder unless --out names another. Each
widget is replaced by its number and the description in its data-alt.
"""
import argparse
import copy
import datetime
import html
import logging
import os
import re
import shutil
import subprocess
import sys
import tempfile
import uuid
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from urllib.parse import unquote

from course import ASSETS, Page, give_headings_ids, has_class, is_remote, load_toc, text_of

IMAGE_TYPES = {".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
               ".gif": "image/gif", ".svg": "image/svg+xml", ".woff2": "font/woff2"}


def el(tag, text=None, *children, **attrs):
    e = ET.Element(tag, {k.rstrip("_"): v for k, v in attrs.items()})
    e.text = text
    e.extend(children)
    return e


def part_title(title, i):
    """As in reader/course.js: a title with its own label is shown as written."""
    return title if re.match(r"[^:]{1,24}:\s", title) else f"Part {i + 1}: {title}"


# ---- Colors. Figures use the course's CSS variables, which few e-readers support.

class Colors:
    """Works out the light-mode value of CSS variables from reader.css and course.css."""

    def __init__(self, folder):
        self.tokens = {}
        for path in (ASSETS / "reader" / "reader.css", folder / "course.css"):
            css = re.sub(r"/\*.*?\*/", "", path.read_text(encoding="utf-8"), flags=re.S)
            css = css.split('[data-mode="light"]')[0]  # later rules are variants of the defaults
            self.tokens.update(re.findall(r"(?<=[\s;{])(--[\w-]+):\s*([^;{}]+);", css))

    def resolve(self, value):
        for _ in range(8):
            before = value
            value = re.sub(r"var\((--[\w-]+)(?:,\s*([^()]*))?\)", lambda m: self.tokens.get(m[1], m[2] or "inherit").strip(), value)
            value = re.sub(r"light-dark\(([^(),]+),[^()]*\)", r"\1", value)
            value = re.sub(r"(color-mix\([^()]*), transparent\)", r"\1, #ffffff)", value)  # over a white page
            value = re.sub(r"color-mix\(in \w+,\s*(#\w{6})(?:\s+([\d.]+)%)?,\s*(#\w{6})(?:\s+([\d.]+)%)?\)", self.mix, value)
            if value == before:
                break
        return value

    @staticmethod
    def mix(m):
        share = float(m[2]) / 100 if m[2] else 1 - float(m[4]) / 100 if m[4] else .5
        a, b = ([int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in (m[1], m[3]))
        return "#" + "".join(f"{round(x * share + y * (1 - share)):02x}" for x, y in zip(a, b))


# ---- Chapters

class Book:
    def __init__(self, folder):
        self.folder, self.toc = folder, load_toc(folder)
        self.colors = Colors(folder)
        self.stems = {m["file"]: Path(m["file"]).stem for m in self.toc["modules"]}
        self.stems["index.html"] = "contents"
        self.dropped = []
        self.widgets = 0
        self.chapters = [("contents", None, self.main("index.html"))]
        self.chapters += [(self.stems[m["file"]], m, self.main(m["file"], m)) for m in self.toc["modules"]]

    def main(self, file, module=None):
        path = self.folder / file
        if not path.exists():
            sys.exit(f"{path} is missing. Run course.py check before exporting.")
        page = Page(path.read_text(encoding="utf-8"))
        main = page.root.find(".//main")
        if page.problems or main is None:
            sys.exit(f"{path} has markup problems. Run course.py check before exporting.")
        main.tail = None
        if module is None:
            self.fill_contents(main)
        else:
            self.replace_widgets(main, module)
        give_headings_ids(main)
        for parent in list(main.iter()):
            for child in [c for c in parent if c.tag in ("script", "style")]:
                remove(parent, child)
        for e in main.iter():
            for k, v in e.attrib.items():
                if "--" in v:
                    e.set(k, self.colors.resolve(v))
        return main

    def fill_contents(self, main):
        """Add what reader/course.js builds in the browser."""
        by_id = {m["id"]: m for m in self.toc["modules"]}
        for e in main.iter():
            if e.get("id") == "assumptions":
                for known in self.toc.get("edges", {}).get("known", []):
                    li = el("li", known["text"] + " (")
                    for i, m in enumerate(by_id[m] for m in known["modules"]):
                        a = el("a", f"Module {m['num']}", href=m["file"])
                        a.tail = ", " if i + 1 < len(known["modules"]) else ")"
                        li.append(a)
                    if len(li):
                        e.append(li)
                    else:
                        e.append(el("li", known["text"]))
            if e.get("id") == "outline":
                for i, part in enumerate(self.toc["parts"]):
                    items = []
                    for m in (m for m in self.toc["modules"] if m["part"] == i):
                        a = el("a", f"{m['num']} {m['title']}", href=m["file"])
                        a.tail = (" (optional). " if m.get("side") else ". ") + m["goal"]
                        items.append(el("li", None, a))
                    e.append(el("h2", part_title(part, i)))
                    e.append(el("ul", None, *items))

    def replace_widgets(self, main, module):
        widgets = [f for f in main.iter("figure") if has_class(f, "widget")]
        self.widgets += len(widgets)
        for i, figure in enumerate(widgets, 1):
            caption, alt, tail = figure.find(".//figcaption"), figure.get("data-alt", "").strip(), figure.tail
            keep = {k: v for k, v in figure.attrib.items() if k in ("id", "class")}
            figure.clear()
            figure.attrib.update(keep)
            figure.tail = tail
            number = f"Widget {module['num']}.{i}"
            figure.append(el("p", None, el("strong", number), el("span", " (interactive in the web version)")))
            if alt:
                figure.append(el("p", alt))
            elif caption is not None:
                caption.tail = None
                figure.append(caption)

    def link(self, main, file, address):
        """Point links at wherever address(stem, anchor) puts a module. Links that leave the course keep only their text."""
        for a in main.iter("a"):
            url = a.get("href")
            if not url or is_remote(url):
                continue
            target, _, anchor = unquote(url).partition("#")
            stem = self.stems.get(target or file)
            if stem:
                a.set("href", address(stem, anchor))
            else:
                self.dropped.append(f"{file}: {url}")
                del a.attrib["href"]

    def images(self):
        sources = {unquote(i.get("src")) for _, _, main in self.chapters for i in main.iter("img") if not is_remote(i.get("src"))}
        for source in sorted(sources):
            path = self.folder / source
            if not path.exists() or path.suffix.lower() not in IMAGE_TYPES:
                sys.exit(f"Can't include the image {path}.")
            yield source, path

    def file_of(self, module):
        return module["file"] if module else "index.html"


def remove(parent, child):
    """Remove an element but keep the text after it."""
    i = list(parent).index(child)
    if child.tail:
        if i:
            parent[i - 1].tail = (parent[i - 1].tail or "") + child.tail
        else:
            parent.text = (parent.text or "") + child.tail
    parent.remove(child)


# ---- EPUB 3

EPUB_CSS = """body { line-height: 1.5; }
h1, h2, h3 { line-height: 1.25; }
pre { white-space: pre-wrap; font-size: .8em; }
table { border-collapse: collapse; font-size: .9em; }
th, td { padding: .3em .6em .3em 0; border-bottom: 1px solid #999; text-align: left; vertical-align: top; }
img, svg { max-width: 100%; height: auto; }
figure { margin: 1.5em 0; }
figcaption, .search-terms { font-size: .85em; }
aside.note, figure.widget { padding: .1em 1em; border: 1px solid #999; }
.search-terms span + span::before { content: "· "; }
.credits { margin-top: 2em; font-size: .7em; color: #666; }
"""


def xhtml(title, lang, main):
    for tag, namespace in (("math", "http://www.w3.org/1998/Math/MathML"), ("svg", "http://www.w3.org/2000/svg")):
        for e in main.iter(tag):
            e.set("xmlns", namespace)
    for img in main.iter("img"):
        img.attrib.pop("loading", None)
    body = copy.copy(main)
    body.tag, body.attrib = "body", {}
    page = el("html", None,
              el("head", None, el("title", title), el("link", rel="stylesheet", href="book.css")), body,
              **{"xmlns": "http://www.w3.org/1999/xhtml", "xmlns:epub": "http://www.idpf.org/2007/ops", "lang": lang, "xml:lang": lang})
    return '<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n' + ET.tostring(page, encoding="unicode")


def epub(book, out):
    toc, lang = book.toc, book.toc.get("lang", "en")
    text = html.escape
    manifest, spine, documents = [], [], {}
    for stem, module, main in book.chapters:
        book.link(main, book.file_of(module), lambda s, anchor: f"{s}.xhtml" + (f"#{anchor}" if anchor else ""))
        properties = " ".join(p for p, tag in (("mathml", "math"), ("svg", "svg")) if main.find(f".//{tag}") is not None)
        documents[f"{stem}.xhtml"] = xhtml(module["title"] if module else toc["title"], lang, main)
        manifest.append(f'<item id="c-{stem}" href="{stem}.xhtml" media-type="application/xhtml+xml"'
                        + (f' properties="{properties}"' if properties else "") + "/>")
        spine.append(f'<itemref idref="c-{stem}"/>')

    nav = el("ol", None, el("li", None, el("a", "About this course", href="contents.xhtml")))
    for i, part in enumerate(toc["parts"]):
        items = [el("li", None, el("a", f"{m['num']} {m['title']}", href=f"{book.stems[m['file']]}.xhtml"))
                 for m in toc["modules"] if m["part"] == i]
        nav.append(el("li", None, el("span", part_title(part, i)), el("ol", None, *items)))
    documents["nav.xhtml"] = xhtml("Contents", lang, el("main", None, el("nav", None, el("h1", "Contents"), nav, **{"epub:type": "toc"})))

    images = list(book.images())
    manifest += [f'<item id="i-{n}" href="{text(source)}" media-type="{IMAGE_TYPES[path.suffix.lower()]}"/>' for n, (source, path) in enumerate(images)]
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    package = f"""<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="id">urn:uuid:{uuid.uuid5(uuid.NAMESPACE_URL, "tailored-course:" + toc["key"])}</dc:identifier>
<dc:title>{text(toc["title"])}</dc:title>
<dc:language>{lang}</dc:language>
<meta property="dcterms:modified">{now}</meta>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="css" href="book.css" media-type="text/css"/>
{chr(10).join(manifest)}
</manifest>
<spine>{"".join(spine)}</spine>
</package>"""
    container = """<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles><rootfile full-path="book/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>"""
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("mimetype", "application/epub+zip", zipfile.ZIP_STORED)
        z.writestr("META-INF/container.xml", container)
        z.writestr("book/package.opf", package)
        z.writestr("book/book.css", EPUB_CSS)
        for name, document in documents.items():
            z.writestr(f"book/{name}", document)
        for source, path in images:
            z.write(path, f"book/{source}")


# ---- PDF. Laid out by assets/book.css and printed by a Chromium browser.

BROWSERS = {
    "darwin": [f"/Applications/{n}.app/Contents/MacOS/{n}" for n in
               ("Google Chrome", "Chromium", "Microsoft Edge", "Brave Browser", "Vivaldi", "Helium")],
    "win32": [os.path.join(os.environ.get(root, ""), path) for root in ("ProgramFiles", "ProgramFiles(x86)", "LocalAppData") for path in
              (r"Google\Chrome\Application\chrome.exe", r"Microsoft\Edge\Application\msedge.exe",
               r"BraveSoftware\Brave-Browser\Application\brave.exe", r"Chromium\Application\chrome.exe")],
}
COMMANDS = ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser")
# A wide equation or table would make Chromium shrink every page, so shrink only that element.
FIT_WIDTH = """for (const e of document.querySelectorAll('main :is(math[display="block"], table, svg)')) {
  const room = e.closest("figure, li, main").getBoundingClientRect().right - e.getBoundingClientRect().left;
  const width = Math.max(e.scrollWidth || 0, e.getBoundingClientRect().width);
  if (width > room + 1) e.style.zoom = (room - 3) / width;
}"""
CLOSING = {"Check your understanding": "review", "Exercises": "practice", "Further reading": "further"}
PRINT_SECONDS = 120


def find_browser(chosen):
    if chosen:
        return shutil.which(chosen) or sys.exit(f"{chosen} isn't a program.")
    for path in [p for p in BROWSERS.get(sys.platform, []) if os.path.isfile(p)] + [shutil.which(c) for c in COMMANDS]:
        if path:
            return path
    sys.exit("A PDF needs Chrome, Edge or another Chromium browser. If one is installed, give the path to its program with --browser.")


def run_browser(browser, page, out, *options):
    out.unlink(missing_ok=True)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
        command = [browser, "--headless", "--no-first-run", "--use-mock-keychain", "--allow-file-access-from-files",
                   f"--user-data-dir={profile}", *options, page.as_uri()]
        try:
            result = subprocess.run(command, capture_output=True, timeout=PRINT_SECONDS)
        except subprocess.TimeoutExpired:
            sys.exit(f"{browser} didn't finish within {PRINT_SECONDS} seconds. Try another one with --browser.")
    if not out.exists():
        sys.exit(f"{browser} didn't make {out.name}:\n{result.stderr.decode(errors='replace')[-800:]}")


class Layout:
    """The whole book as one HTML page. Printing it once shows where everything landed, and
    number() fills in those page numbers for the next printing."""

    def __init__(self, book):
        self.book, self.numbers, self.sections = book, [], {}
        toc = book.toc
        mains = {stem: self.chapter(stem, module, main) for stem, module, main in book.chapters}
        body = el("body", None, self.cover(), self.contents(), mains["contents"])
        for i, title in enumerate(toc["parts"]):
            modules = [m for m in toc["modules"] if m["part"] == i]
            if len(toc["parts"]) > 1:
                body.append(self.part(i, title, modules))
            body.extend(mains[book.stems[m["file"]]] for m in modules)
        self.body = body

    def number(self, target, **attrs):
        """An element that shows the page its target is on."""
        e = el("span", "", **attrs)
        self.numbers.append((e, target))
        return e

    def cover(self):
        return el("section", None, el("h1", self.book.toc["title"]), el("img", src="emblem.png", alt=""), class_="plate book-cover")

    def draw_emblem(self, browser, folder):
        """Emblems are CSS masks, which Preview and other PDF readers draw wrongly, so the cover uses a picture of one."""
        page = folder / "emblem.html"
        page.write_text(self.head("<style>html, body { background: none !important; } body { display: grid; place-items: end start; width: 600px; height: 600px; }"
                                  " .emblem { width: min(600px, 600px * var(--emblem-ratio, 1)); }</style>")
                        + '<body><span class="emblem"></span></body></html>', encoding="utf-8")
        out = folder / "emblem.png"
        run_browser(browser, page, out, "--default-background-color=00000000", "--hide-scrollbars", "--force-device-scale-factor=2",
                    "--window-size=600,600", f"--screenshot={out}")

    def contents(self):
        toc, rows = self.book.toc, [el("h1", "Contents")]
        row = lambda num, title, stem: el("li", None, el(
            "a", None, el("span", num, class_="num"), el("span", title, class_="title"), el("span", None, class_="leader"),
            self.number(stem, class_="page-number"), href=f"#{stem}"))
        rows.append(el("ol", None, row("", "About this course", "contents")))
        for i, part in enumerate(toc["parts"]):
            modules = [m for m in toc["modules"] if m["part"] == i]
            rows.append(el("h2", part_title(part, i), style=f"--block: var(--part-{i})"))
            rows.append(el("ol", None, *(row(m["num"], self.title(m), self.book.stems[m["file"]]) for m in modules)))
        return el("main", None, *rows, class_="contents")

    @staticmethod
    def title(module):
        return module["title"] + (" (optional)" if module.get("side") else "")

    def part(self, i, title, modules):
        rows = []
        for m in modules:
            stem = self.book.stems[m["file"]]
            rows.append(el("li", None, el("span", m["num"]), el("a", self.title(m), href=f"#{stem}"), self.number(stem, class_="page-number")))
        return el("section", None, el("h1", part_title(title, i)), el("ol", None, *rows),
                  class_="plate part-page", id=f"part-{i}", style=f"--block: var(--part-{i})")

    def chapter(self, stem, module, main):
        """Fit one page of the course into the book, where all of them share one document and its ids."""
        for parent in list(main.iter()):
            for outline in [c for c in parent if c.get("id") == "outline"]:
                remove(parent, outline)
        self.book.link(main, self.book.file_of(module), lambda s, anchor: f"#{s}--{anchor}" if anchor else f"#{s}")
        for e in list(main.iter()):
            if e.get("id"):
                e.set("id", f"{stem}--{e.get('id')}")
            for k, v in e.attrib.items():
                if "url(#" in v:
                    e.set(k, v.replace("url(#", f"url(#{stem}--"))
            if e.tag == "use" and e.get("href", "").startswith("#"):
                e.set("href", f"#{stem}--{e.get('href')[1:]}")
            if e.tag == "img":
                e.attrib.pop("loading", None)
                if not is_remote(e.get("src")):
                    e.set("src", (self.book.folder / unquote(e.get("src"))).resolve().as_uri())
            # Long listings and tables may cross pages; short ones shouldn't.
            if e.tag == "pre" and "".join(e.itertext()).strip().count("\n") < 20 or e.tag == "table" and len(list(e.iter("tr"))) <= 12:
                e.set("class", f"{e.get('class', '')} whole".strip())
            if e.tag == "a" and e.text and not is_remote(e.get("href", "")):
                e.text = re.sub(r"\b(Module) (?=\w+$)", "\\1\N{NO-BREAK SPACE}", e.text)
            if has_class(e, "reading"):
                for li in e.findall("li"):  # a printed page needs the addresses spelled out
                    li.extend([el("a", re.sub(r"^https?://(www\.)?|/$", "", a.get("href")), href=a.get("href"), class_="url")
                               for a in li.iter("a") if is_remote(a.get("href", ""))])
        for parent in list(main.iter()):
            for a in [c for c in parent if c.tag == "a" and c.get("href", "").startswith("#")]:
                target = a.get("href")[1:]
                if target.partition("--")[0] != stem:
                    ref = self.number(target, class_="ref")
                    ref.tail, a.tail = a.tail, None
                    parent.insert(list(parent).index(a) + 1, ref)
        main.set("id", stem)
        h1 = main.find("h1")
        if module is None:
            main.set("class", "about")
            h1.text = "About this course"
            return main

        main.set("style", f"--block: var(--part-{module['part']}); page: {self.page_name(stem)}")
        sections = []
        for h2 in main.findall("h2"):
            if text_of(h2) in CLOSING:
                h2.set("class", CLOSING[text_of(h2)])
            else:
                sections.append((text_of(h2), h2.get("id")))
        self.sections[stem] = sections
        opening = el("header", None, h1, el("p", ("Optional. " if module.get("side") else "") + module["goal"], class_="goal"), class_="opening")
        if sections:
            opening.append(el("ul", None, *(
                el("li", None, el("a", title, self.number(target, class_="page-number"), href=f"#{target}")) for title, target in sections)))
        main.remove(h1)
        h1.tail = None
        main.insert(0, opening)
        return main

    @staticmethod
    def page_name(stem):
        return "module-" + re.sub(r"[^\w-]", "-", stem)

    def write(self, path, pages):
        for e, target in self.numbers:
            number = str(pages.get(target, "000"))
            e.text = f"\N{NO-BREAK SPACE}p.\N{NO-BREAK SPACE}{number}" if has_class(e, "ref") else number
        footers = ""
        for stem, module, _ in self.book.chapters:
            if module:
                text = re.sub(r'(["\\])', r"\\\1", f"{module['num']}\u2002{module['title']}")
                footers += f'@page {self.page_name(stem)} {{ @bottom-left {{ content: "{text}"; font: 8.5pt system-ui, sans-serif; color: #555; width: 85%; }} }}\n'
        body = ET.tostring(self.body, encoding="unicode", method="html")
        path.write_text(f"{self.head(f'<style>{footers}</style>')}{body}\n<script>{FIT_WIDTH}</script>\n</html>\n", encoding="utf-8")

    def head(self, extra):
        toc, folder = self.book.toc, self.book.folder.resolve()
        styles = [ASSETS / "reader" / "reader.css", folder / "course.css", ASSETS / "book.css"]
        return f"""<!DOCTYPE html>
<html lang="{toc.get('lang', 'en')}" data-course="{folder.name}" data-mode="light">
<head>
<meta charset="utf-8">
<title>{html.escape(toc["title"], quote=False)}</title>
{"".join(f'<link rel="stylesheet" href="{s.resolve().as_uri()}">' for s in styles)}
{extra}
</head>
"""


def pdf(book, out, browser=None):
    try:
        from pypdf import PdfReader, PdfWriter
    except ImportError:
        sys.exit("PDF export needs pypdf. Use uv run instead of python3, or install pypdf.")
    logging.getLogger("pypdf").setLevel(logging.ERROR)  # it warns about, and repairs, a count some browsers write wrong
    browser, layout, pages = find_browser(browser), Layout(book), {}
    with tempfile.TemporaryDirectory() as folder:
        source, printed = Path(folder) / "book.html", Path(folder) / "book.pdf"
        layout.draw_emblem(browser, Path(folder))
        for _ in range(5):  # filling in numbers can move text, which changes the numbers
            layout.write(source, pages)
            run_browser(browser, source, printed, "--no-pdf-header-footer", f"--print-to-pdf={printed}")
            reader = PdfReader(printed)
            before, pages = pages, {unquote(name.lstrip("/")): reader.get_destination_page_number(place) + 1
                                    for name, place in reader.named_destinations.items()}
            if pages == before:
                break
        else:
            sys.exit("The page numbers never settled, so no PDF was written.")
        lost = sorted({target for _, target in layout.numbers if target not in pages})
        if lost:
            sys.exit(f"No page was found for {', '.join(lost)}.")

        writer = PdfWriter(clone_from=reader)
        bookmark = lambda title, page, parent=None: writer.add_outline_item(title=title, page_number=page - 1, parent=parent, is_open=False)
        bookmark("Contents", 2)
        bookmark("About this course", pages["contents"])
        for i, title in enumerate(book.toc["parts"]):
            modules = [m for m in book.toc["modules"] if m["part"] == i]
            if not modules:
                continue
            first = pages[book.stems[modules[0]["file"]]]
            parent = bookmark(part_title(title, i), first - 1) if len(book.toc["parts"]) > 1 else None
            for m in modules:
                stem = book.stems[m["file"]]
                chapter = bookmark(f"{m['num']} {m['title']}", pages[stem], parent)
                for section, target in layout.sections[stem]:
                    bookmark(section, pages[target], chapter)
        writer.page_mode = "/UseOutlines"
        writer.write(out)


# ---- Markdown

RAW = {"math", "svg", "sub", "sup", "kbd"}  # no Markdown equivalent, and Markdown allows HTML
WRAP = {"strong": "**", "b": "**", "em": "*", "i": "*", "var": "*", "cite": "*"}


def raw(e):
    e = copy.copy(e)
    e.tail = None
    return re.sub(r"\n\s*\n", "\n", ET.tostring(e, encoding="unicode", method="html")).strip()


def fence(text, least):
    return "`" * max(least, 1 + max((len(run) for run in re.findall("`+", text)), default=0))


class Markdown:
    def __init__(self, image):
        self.image = image

    def escape(self, s):
        return re.sub(r"([\\`*_\[\]<|])", r"\\\1", re.sub(r"\s+", " ", s or ""))

    def inline(self, e):
        out = self.escape(e.text)
        for c in e:
            inner = "" if c.tag in RAW else self.inline(c)
            if c.tag == "code":
                code = "".join(c.itertext()).replace("\n", " ")
                ticks = fence(code, 0)
                pad = " " if "`" in code else ""
                out += f"{ticks}{pad}{code}{pad}{ticks}"
            elif c.tag in RAW:
                out += raw(c).replace("\n", " ")
            elif c.tag == "a" and c.get("href"):
                out += f"[{inner}]({c.get('href')})"
            elif c.tag == "img":
                out += f"![{self.escape(c.get('alt'))}]({self.image(c.get('src'))})"
            elif c.tag == "br":
                out += "<br>"
            elif c.tag in WRAP and inner.strip():
                mark = WRAP[c.tag]
                lead, trail = inner[:len(inner) - len(inner.lstrip())], inner[len(inner.rstrip()):]
                out += f"{lead}{mark}{inner.strip()}{mark}{trail}"
            else:
                out += inner
            out += self.escape(c.tail)
        return out

    BLOCKS = {"p", "ul", "ol", "pre", "table", "figure", "figcaption", "div", "aside", "section", "blockquote",
              "h1", "h2", "h3", "h4", "h5", "h6", "dl", "hr"}

    def blocks(self, e):
        """Runs of inline content between block elements become paragraphs."""
        run = el("p", e.text)
        for c in e:
            block = c.tag in self.BLOCKS or c.tag == "svg" or c.get("display") == "block"
            if not block:
                run.append(c)
                continue
            yield from self.paragraph(run)
            yield from self.block(c)
            run = el("p", c.tail)
        yield from self.paragraph(run)

    def paragraph(self, e):
        text = self.inline(e).strip()
        if text:
            yield re.sub(r"^(\d+)([.)]\s)", r"\1\\\2", re.sub(r"^([#>+-])(?=\s)", r"\\\1", text))

    def block(self, e):
        if re.fullmatch("h[1-5]", e.tag):
            yield "#" * (int(e.tag[1]) + 1) + " " + self.inline(e).strip()
        elif e.tag in ("p", "figcaption"):
            yield from self.paragraph(e)
        elif e.tag in ("ul", "ol"):
            yield self.list(e)
        elif e.tag == "pre":
            code = "".join(e.itertext()).strip("\n")
            ticks = fence(code, 3)
            yield f"{ticks}\n{code}\n{ticks}"
        elif e.tag == "table":
            yield self.table(e)
        elif e.tag in ("aside", "blockquote"):
            yield "\n".join(("> " + line).rstrip() for line in "\n\n".join(self.blocks(e)).split("\n"))
        elif e.tag in ("svg", "math", "dl", "hr", "h6"):
            yield raw(e)
        else:
            yield from self.blocks(e)

    def list(self, e):
        items = []
        for i, li in enumerate(e.findall("li"), int(e.get("start", 1))):
            mark = f"{i}. " if e.tag == "ol" else "- "
            body = "\n\n".join(self.blocks(li))
            items.append(mark + re.sub(r"\n(?=[^\n])", "\n" + " " * len(mark), body))
        return ("\n\n" if any("\n\n" in item for item in items) else "\n").join(items)

    def table(self, e):
        rows = [[c for c in row if c.tag in ("td", "th")] for row in e.iter("tr")]
        simple = rows and all(len(r) == len(rows[0]) for r in rows) and not any(
            c.get("colspan") or c.get("rowspan") or any(d.tag in self.BLOCKS for d in c.iter()) for r in rows for c in r)
        if not simple:
            return raw(e)
        # A pipe ends the cell even inside code, where only the escaped form is allowed.
        cell = lambda c: re.sub(r"(?<!\\)\|", r"\\|", self.inline(c).strip())
        lines = ["| " + " | ".join(cell(c) for c in r) + " |" for r in rows]
        lines.insert(1, "|" + " --- |" * len(rows[0]))
        caption = e.find("caption")
        return "\n".join(([self.inline(caption).strip(), ""] if caption is not None else []) + lines)


def markdown(book, out):
    base = os.path.relpath(book.folder, out.parent).replace(os.sep, "/")
    writer = Markdown(lambda src: src if is_remote(src) else f"{base}/{src}")
    text = []
    for stem, module, main in book.chapters:
        book.link(main, book.file_of(module), lambda s, anchor: f"#{s}")
        body = "\n\n".join(writer.blocks(main))
        text.append(f'<a id="{stem}"></a>\n\n{body}' if module else body.replace("## ", "# ", 1))
    out.write_text("\n\n".join(text) + "\n", encoding="utf-8")


FORMATS = {"epub": epub, "pdf": pdf, "md": markdown}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("folder", type=Path)
    parser.add_argument("format", choices=FORMATS)
    parser.add_argument("--out", type=Path, default=Path("exports"), help="folder to write to (default: exports)")
    parser.add_argument("--browser", help="Chromium browser to print a PDF with")
    args = parser.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    book = Book(args.folder)
    args.out.mkdir(parents=True, exist_ok=True)
    out = args.out / f"{args.folder.resolve().name}.{args.format}"
    options = {"browser": args.browser} if args.format == "pdf" else {}
    FORMATS[args.format](book, out, **options)
    print(f"{out}: {len(book.chapters) - 1} modules; widgets replaced by their descriptions: {book.widgets}")
    if book.dropped:
        print("These links lead outside the course, so only their text was kept:")
        print("\n".join(f"  {link}" for link in dict.fromkeys(book.dropped)))
