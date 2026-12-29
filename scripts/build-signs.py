#!/usr/bin/env python3
"""Builds the carved-sign textures used by temple.js.

  assets/signs.webp    one hieroglyph for each byte value (16 x 16), then the 16 hex digits
  assets/figures.webp  the large figures on the hall walls and columns

Both are greyscale distance fields. Left half: the filled outline of a sign, so it can be sunk into
the stone with a rounded body. Right half: its drawn lines, so the inner detail can be engraved.

The byte table is not random:
  - capital letters use the Egyptian sign with the same sound   (P D F -> p, d, f)
  - digits use Egyptian numerals, and 0 is nfr, the sign scribes wrote for a zero balance
  - every byte has its own sign, so the inscription can be turned back into the file

Usage:  pip install fonttools brotli numpy scipy pillow
        python scripts/build-signs.py HIEROGLYPHS.woff2 MONO.woff2
Fonts:  Noto Sans Egyptian Hieroglyphs and IBM Plex Mono SemiBold (both SIL OFL 1.1)
"""
import io
import sys
from pathlib import Path

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

ASSETS = Path(__file__).resolve().parent.parent / "assets"
BASE = 0x13000

# --- which sign stands for which byte -------------------------------------------------
LETTERS = {  # sound values, Gardiner's sign list
    "A": 0x13F, "B": 0x0C0, "C": 0x37F, "D": 0x0A7, "E": 0x09D, "F": 0x191, "G": 0x3BC, "H": 0x254,
    "I": 0x1CB, "J": 0x193, "K": 0x3A1, "L": 0x0ED, "M": 0x153, "N": 0x216, "O": 0x36F, "P": 0x2AA,
    "Q": 0x20E, "R": 0x08B, "S": 0x2F4, "T": 0x3CF, "U": 0x171, "V": 0x19B, "W": 0x3F2, "X": 0x40D,
    "Y": 0x1CC, "Z": 0x283,
}
DIGITS = {"0": 0x124, "1": 0x3FA, "2": 0x3FB, "3": 0x3FC, "4": 0x3FD, "5": 0x3FE, "6": 0x3FF, "7": 0x400, "8": 0x401, "9": 0x402}
OTHERS = {"%": 0x41B, "-": 0x3ED, ".": 0x3CC, "/": 0x3F0, " ": 0x3E4, "\n": 0x3E5}

POOL = [int(x, 16) for x in """
0 1 2 3 A B 13 17 1B 1D 20 22 24 50 51 5A 5B 5D 5F 60 62 63 64 65 67 68 69 6A 6C 6D 6F 70 72 74 76 77 79 7A 7B 7C 7F 80
86 87 88 8D 8F 91 93 94 95 97 99 A1 A3 A9 BB C3 D2 D3 D7 D8 DF E0 E1 E2 E3 E5 E6 E7 EB EC EF F0 F1 F2 F6 F9 FB
FE 100 102 103 107 10B 10D 114 11B 11F 121 122 123 12C 143 144 146 149 14A 14F 150 158 15A 15B 15E 15F 163 165 166 167 168
16B 16E 173 177 17D 17F 182 184 187 188 189 18A 18C 18F 195 197 199 19D 1A1 1A3 1A4 1A7 1AD 1BC 1C5 1D1 1D3 1D7 1DA 1DC
1DF 1E3 1E4 1EF 1F3 1F4 1F5 1F9 1FC 1FD 204 209 20B 20C 20D 211 217 21C 250 258 264 26F 271 272 274 276 277 278 279 281
28D 296 297 29D 29E 2A1 2A8 2AF 2B0 2B9 2BD 2BF 2C1 2D1 2D4 2D6 2F8 2F9 2FA 2FE 301 30F 316 317 31D 31E 333 337 341 35D
362 379 382 39B 3A3 3AF 3BA 3BD 3C0 3CA 3CB 3D0 3DB 3DE 3E0 3E1 3E2 3E3 3F4 419 426 42A 0E9 0EA 0F4 0F7 156 178 1B9 1C9 252
""".split()]

FIGURES = [0x05F, 0x062, 0x143, 0x080, 0x1A3, 0x0E3, 0x0FB, 0x35D]  # Thoth, Anubis, Horus, wedjat, scarab, jackal on shrine, baboon, scales


def byte_table():
    table = [None] * 256
    for ch, cp in {**LETTERS, **DIGITS, **OTHERS}.items():
        table[ord(ch)] = cp
    used = {c for c in table if c is not None}
    assert len(used) == len(LETTERS) + len(DIGITS) + len(OTHERS), "a sign is used twice in the fixed part"
    rest = sorted({c for c in POOL if c not in used})
    free = [i for i, c in enumerate(table) if c is None]
    assert len(rest) >= len(free), f"need {len(free) - len(rest)} more signs"
    for i, cp in zip(free, rest):
        table[i] = cp
    assert len(set(table)) == 256
    return table


# --- distance fields ------------------------------------------------------------------
def load_font(path, size):
    f = TTFont(path)
    f.flavor = None
    buf = io.BytesIO()
    f.save(buf)
    buf.seek(0)
    return ImageFont.truetype(buf, size)


def draw(font, ch, box, natural, max_scale):
    """Draws one glyph centred in a square of `box` pixels; returns its ink as booleans."""
    probe = ImageDraw.Draw(Image.new("L", (8, 8)))
    l, t, r, b = probe.textbbox((0, 0), ch, font=font)
    w, h = max(1, r - l), max(1, b - t)
    scale = min(box / w, box / h, max_scale * natural)
    big = Image.new("L", (w + 8, h + 8), 0)
    ImageDraw.Draw(big).text((4 - l, 4 - t), ch, font=font, fill=255)
    big = big.resize((max(1, round(big.width * scale)), max(1, round(big.height * scale))), Image.Resampling.LANCZOS)
    return np.asarray(big) > 127


def signed_distance(ink):
    return ndimage.distance_transform_edt(ink) - ndimage.distance_transform_edt(~ink)


def shrink(a, k):
    h, w = a.shape
    return a.reshape(h // k, k, w // k, k).mean(axis=(1, 3))


def cell(ink, size, k, out_px, in_px, line_px):
    """One atlas cell: (outline field, line field), each 0..255."""
    n = size * k
    pad = np.zeros((n, n), bool)
    h, w = ink.shape
    y, x = (n - h) // 2, (n - w) // 2
    pad[y:y + h, x:x + w] = ink[:n, :n]
    body = ndimage.binary_fill_holes(pad)
    outline = shrink(signed_distance(body), k) / k
    lines = shrink(signed_distance(pad), k) / k
    a = np.clip((outline + out_px) / (out_px + in_px), 0, 1)
    b = np.clip(0.5 + lines / (2 * line_px), 0, 1)
    return np.round(a * 255).astype(np.uint8), np.round(b * 255).astype(np.uint8)


def build(hiero_path, mono_path):
    font = load_font(hiero_path, 1000)
    size, k = 96, 6
    left = np.zeros((17 * size, 16 * size), np.uint8)
    right = np.zeros_like(left)
    for i, cp in enumerate(byte_table()):
        a, b = cell(draw(font, chr(BASE + cp), int(size * k * 0.86), size * k * 0.86 / 1000, 1.5), size, k, 6, 22, 4)
        y, x = (i // 16) * size, (i % 16) * size
        left[y:y + size, x:x + size], right[y:y + size, x:x + size] = a, b
    mono = load_font(mono_path, 1000)
    for i, ch in enumerate("0123456789ABCDEF"):   # digits keep their holes: both halves hold the letter shape
        ink = draw(mono, ch, int(size * k * 0.62), 1, 9)
        n = size * k
        pad = np.zeros((n, n), bool)
        h, w = ink.shape
        pad[(n - h) // 2:(n - h) // 2 + h, (n - w) // 2:(n - w) // 2 + w] = ink
        d = shrink(signed_distance(pad), k) / k
        y, x = 16 * size, i * size
        left[y:y + size, x:x + size] = np.round(np.clip((d + 6) / 28, 0, 1) * 255)
        right[y:y + size, x:x + size] = np.round(np.clip(0.5 + d / 8, 0, 1) * 255)
    Image.fromarray(np.hstack([left, right])).save(ASSETS / "signs.webp", "WEBP", quality=82, method=6)

    size, k = 448, 3
    left = np.zeros((2 * size, 4 * size), np.uint8)
    right = np.zeros_like(left)
    for i, cp in enumerate(FIGURES):
        a, b = cell(draw(font, chr(BASE + cp), int(size * k * 0.92), size * k * 0.92 / 1000, 3), size, k, 24, 88, 10)
        y, x = (i // 4) * size, (i % 4) * size
        left[y:y + size, x:x + size], right[y:y + size, x:x + size] = a, b
    Image.fromarray(np.hstack([left, right])).save(ASSETS / "figures.webp", "WEBP", quality=80, method=6)
    for name in ("signs.webp", "figures.webp"):
        p = ASSETS / name
        print(name, Image.open(p).size, f"{p.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    build(sys.argv[1], sys.argv[2])
