# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools[woff]"]
# ///
"""Subset a font to the letters of the wordmark and save it as reader/fonts/wordmark.woff2.

    uv run tools/wordmark.py path/to/Font.ttf [--weight 600] [--license path/to/OFL.txt]

Variable fonts are pinned to one weight first. Copy the font's license beside the
output with --license; the Open Font License requires it.
"""
import argparse
import shutil
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

TEXT = "Tailored Courses"
FONTS = Path(__file__).resolve().parent.parent / "reader" / "fonts"

parser = argparse.ArgumentParser()
parser.add_argument("font", type=Path)
parser.add_argument("--weight", type=float, help="weight for a variable font")
parser.add_argument("--license", type=Path, help="license file to copy beside the output")
args = parser.parse_args()

font = TTFont(args.font)
if "fvar" in font:
    axes = {a.axisTag: a.defaultValue for a in font["fvar"].axes}
    if args.weight is not None:
        axes["wght"] = args.weight
    font = instancer.instantiateVariableFont(font, axes)

options = subset.Options()
options.layout_features = ["kern", "liga", "calt"]
options.flavor = "woff2"
options.name_IDs = ["*"]
subsetter = subset.Subsetter(options)
subsetter.populate(text=TEXT)
subsetter.subset(font)

out = FONTS / "wordmark.woff2"
font.flavor = "woff2"
font.save(out)
print(f"{out} ({out.stat().st_size} bytes) from {font['name'].getDebugName(4)}")
if args.license:
    shutil.copy(args.license, FONTS / "wordmark-LICENSE.txt")
