#!/usr/bin/env python3
"""Regenerates every app icon from the logo at the repo root (default: logo.png).

Usage: python3 scripts/generate-icons.py [path/to/logo.png]   (needs Pillow)

The logo may be any size or aspect ratio; it is cropped to its visible pixels
and centered on a transparent square. badge.png (unread dot) is not touched.
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ALPHA_MIN = 24  # ignore near-invisible specks when finding the logo's bounds

# (output, size, margin as a fraction of the side)
TARGETS = [
    ("desktop/build/icon.png", 1024, 0.06),  # installer / executable (electron-builder)
    ("desktop/assets/icon.png", 512, 0.06),  # window icon
    ("frontend/public/logo.png", 256, 0.04),  # in-app logo
    ("frontend/public/favicon.png", 48, 0.02),
    ("desktop/assets/tray-16.png", 16, 0.0),
    ("desktop/assets/tray-22.png", 22, 0.0),
    ("desktop/assets/tray-32.png", 32, 0.0),
    ("desktop/assets/tray-32@2x.png", 64, 0.0),
]


def square(src: Image.Image, margin: float) -> Image.Image:
    bbox = src.getchannel("A").point(lambda a: 255 if a > ALPHA_MIN else 0).getbbox()
    if bbox is None:
        raise SystemExit("logo is fully transparent")
    art = src.crop(bbox)
    side = round(max(art.size) / (1 - 2 * margin))
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(art, ((side - art.width) // 2, (side - art.height) // 2))
    return canvas


def main() -> None:
    logo = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "logo.png"
    src = Image.open(logo).convert("RGBA")
    for rel, size, margin in TARGETS:
        out = ROOT / rel
        square(src, margin).resize((size, size), Image.LANCZOS).save(out, optimize=True)
        print(f"{rel} ({size}x{size})")


if __name__ == "__main__":
    main()
