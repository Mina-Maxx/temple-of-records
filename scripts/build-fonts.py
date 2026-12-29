#!/usr/bin/env python3
"""Cuts the site's typefaces down to what the pages use and writes them to assets/.

  hepta-slab.woff2       headings, Latin            variable weight 500-900
  kufam.woff2            headings, Arabic           variable weight 500-900
  plex-sans-400/600      body text, Latin
  plex-arabic-400/600    body text, Arabic
  plex-mono-400          code, hashes, hex

Usage:  pip install fonttools brotli
        python scripts/build-fonts.py DIR     (DIR holds the unpacked @fontsource packages, see fetch-fonts.md)
All five families are licensed under the SIL Open Font License 1.1; the copyright and licence records stay in the files.
"""
import io
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ASSETS = Path(__file__).resolve().parent.parent / "assets"
LATIN = [*range(0x20, 0x7F), *range(0xA0, 0x100), 0x131, 0x152, 0x153, 0x2013, 0x2014, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E,
         0x2020, 0x2022, 0x2026, 0x2032, 0x2033, 0x2039, 0x203A, 0x20AC, 0x2122, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212, 0x2215, 0x2260, 0x2264, 0x2265]
ARABIC = [0x20, 0x2E, 0x3A, 0xAB, 0xBB, 0x60C, 0x61B, 0x61F, *range(0x621, 0x656), *range(0x660, 0x66E), 0x670, 0x671, 0x67E, 0x686, 0x698,
          0x6A4, 0x6AF, 0x6CC, 0x6D4, *range(0x6F0, 0x6FA), 0x200C, 0x200D, 0x200E, 0x200F]
JOBS = [
    ("hepta-slab-latin-wght-normal", "hepta-slab", LATIN, (500, 900)),
    ("kufam-arabic-wght-normal", "kufam", ARABIC, (500, 900)),
    ("ibm-plex-sans-latin-400-normal", "plex-sans-400", LATIN, None),
    ("ibm-plex-sans-latin-600-normal", "plex-sans-600", LATIN, None),
    ("ibm-plex-sans-arabic-arabic-400-normal", "plex-arabic-400", ARABIC, None),
    ("ibm-plex-sans-arabic-arabic-600-normal", "plex-arabic-600", ARABIC, None),
    ("ibm-plex-mono-latin-400-normal", "plex-mono-400", LATIN, None),
]


def main(source):
    for name, out, chars, weights in JOBS:
        found = next(Path(source).rglob(name + ".woff2"), None)
        if not found:
            sys.exit(f"{name}.woff2 is not under {source}")
        font = TTFont(found)
        if weights:
            font = instancer.instantiateVariableFont(font, {"wght": weights})
            font.flavor, buf = None, io.BytesIO()      # write and read back, so every table is complete before the cut
            font.save(buf)
            buf.seek(0)
            font = TTFont(buf)
        opts = subset.Options(flavor="woff2", layout_features=["*"], name_IDs=["*"], name_languages=["*"], notdef_outline=True, hinting=False)
        cut = subset.Subsetter(opts)
        cut.populate(unicodes=chars)
        cut.subset(font)
        font.flavor = "woff2"
        path = ASSETS / (out + ".woff2")
        font.save(path)
        print(f"{path.name:24s}{found.stat().st_size / 1024:6.0f} KB -> {path.stat().st_size / 1024:4.0f} KB   {len(font.getBestCmap())} characters")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
