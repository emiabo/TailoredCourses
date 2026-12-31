# /// script
# requires-python = ">=3.10"
# dependencies = ["resvg-py"]
# ///
"""Render each icons/app.svg into the PNG sizes that manifests and iOS expect.

    uv run tools/icons.py                      # the landing page and every course
    uv run tools/icons.py home-espresso        # one course

Draw app.svg as a full square with the emblem inside the middle 80%, so Android
can crop it to a circle or rounded square without clipping.
"""
import sys
from pathlib import Path

import resvg_py

ROOT = Path(__file__).resolve().parent.parent
COURSES = ROOT / "courses"
SIZES = {"icon-512.png": 512, "icon-192.png": 192, "apple-touch-icon.png": 180}

folders = [COURSES / name for name in sys.argv[1:]] or sorted(p.parent.parent for p in COURSES.glob("*/icons/app.svg")) + [ROOT]
for folder in folders:
    source = folder / "icons" / "app.svg"
    if not source.exists():
        continue
    svg = source.read_text()
    for name, size in SIZES.items():
        png = resvg_py.svg_to_bytes(svg_string=svg, width=size, height=size)
        (folder / "icons" / name).write_bytes(bytes(png))
    print(source.relative_to(ROOT))
