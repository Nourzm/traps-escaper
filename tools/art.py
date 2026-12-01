"""Turn the generated art in art/incoming into small WebP files for the game.

Run: python -I tools/art.py [contact]
  contact  also write art/contact.png, a preview of everything side by side.
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art" / "incoming"
OUT = ROOT / "src" / "client" / "art"

# name -> (max width, max height, keep transparency)
SIZES = {
    "bg-": (720, 1260, False),
    "hero-": (320, 320, True),
    "pool-": (192, 192, True),
    "logo": (900, 300, True),
    "button": (720, 250, True),
    "tablet": (720, 360, True),
}


def size_for(name: str):
    for prefix, spec in SIZES.items():
        if name.startswith(prefix):
            return spec
    return (192, 192, True)  # board pieces


# Sheets with several transparent items, cut apart by the empty space between them.
SHEETS = {
    "sheet-heroes": [["hero-pyra", "hero-pyros", "hero-hydora", "hero-hydoros"]],
    "sheet-pools": [["pool-poison", "pool-tar", "pool-lava", "pool-water"]],
    "sheet-pieces": [["door", "coin", "grave", "heart"], ["skull", "wall", "crack", "torch"]],
    "sheet-frames": [["button-blank"], ["tablet"]],
}

STEP = 4  # work on a quarter-size mask; plenty to find whole items


def blobs(img):
    """Bounding boxes of the separate items on a transparent sheet."""
    w, h = img.width // STEP, img.height // STEP
    small = img.getchannel("A").resize((w, h), Image.BOX).load()
    solid = [[small[x, y] > 60 for x in range(w)] for y in range(h)]
    seen = [[False] * w for _ in range(h)]
    boxes = []
    for y0 in range(h):
        for x0 in range(w):
            if not solid[y0][x0] or seen[y0][x0]:
                continue
            stack, box, size = [(x0, y0)], [x0, y0, x0, y0], 0
            seen[y0][x0] = True
            while stack:
                x, y = stack.pop()
                size += 1
                box = [min(box[0], x), min(box[1], y), max(box[2], x), max(box[3], y)]
                # Reach 3 cells, so a flame tip or a wisp of fume stays with its item.
                for dy in range(-3, 4):
                    for dx in range(-3, 4):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h and solid[ny][nx] and not seen[ny][nx]:
                            seen[ny][nx] = True
                            stack.append((nx, ny))
            boxes.append((size, box))
    biggest = max(s for s, _ in boxes)
    return [[b[0] * STEP, b[1] * STEP, (b[2] + 1) * STEP, (b[3] + 1) * STEP] for s, b in boxes if s > biggest * 0.05]


def columns(img):
    """Items in one row, split where a column holds no solid pixel."""
    a = img.getchannel("A").point(lambda v: 255 if v > 200 else 0)
    px = a.load()
    filled = [any(px[x, y] for y in range(0, img.height, 2)) for x in range(img.width)]
    runs, start = [], None
    for x, f in enumerate(filled + [False]):
        if f and start is None:
            start = x
        elif not f and start is not None:
            if x - start > 12:
                runs.append([start, 0, x, img.height])
            start = None
    return runs


def cut_sheets():
    for sheet, layout in SHEETS.items():
        path = SRC / f"{sheet}.png"
        if not path.exists():
            continue
        img = Image.open(path).convert("RGBA")
        want = sum(len(r) for r in layout)
        # One row of items: split at the empty columns between them.
        boxes = columns(img) if len(layout) == 1 else blobs(img)
        if len(boxes) != want:
            sys.exit(f"{sheet}: found {len(boxes)} items, expected {want}")
        # Rows from top to bottom, then left to right within a row.
        boxes.sort(key=lambda b: (b[1] + b[3]) / 2)
        start = 0
        for names in layout:
            row = sorted(boxes[start : start + len(names)], key=lambda b: b[0])
            start += len(names)
            for box, name in zip(row, names):
                piece = img.crop(box)
                # Trim to the visible part, ignoring the faintest haze.
                piece = piece.crop(piece.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())
                piece.save(SRC / f"{name}.png")
                print(f"cut {name}: {piece.width}x{piece.height}")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    cut_sheets()
    made = []
    for path in sorted(SRC.glob("*.png")):
        if not (path.stem.startswith(("bg-", "hero-", "pool-", "logo", "tile-", "wall", "door", "coin", "grave", "crack", "heart", "skull", "torch", "button", "tablet"))):
            continue
        w, h, alpha = size_for(path.stem)
        img = Image.open(path)
        img = img.convert("RGBA" if alpha else "RGB")
        if alpha:
            # Drop empty transparent margins, so sizes in CSS match what you see.
            box = img.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
            if box:
                img = img.crop(box)
        img.thumbnail((w, h), Image.LANCZOS)
        target = OUT / f"{path.stem}.webp"
        img.save(target, "WEBP", quality=80 if not alpha else 88, method=6)
        made.append((target, img))
        print(f"{target.name}: {img.width}x{img.height}, {target.stat().st_size // 1024} KB")

    if "contact" in sys.argv and made:
        thumbs = [im.copy() for _, im in made]
        for t in thumbs:
            t.thumbnail((180, 315))
        sheet = Image.new("RGB", (190 * len(thumbs), 325), (20, 16, 12))
        for i, t in enumerate(thumbs):
            sheet.paste(t, (190 * i + 5, 5), t if t.mode == "RGBA" else None)
        sheet.save(ROOT / "art" / "contact.png")


if __name__ == "__main__":
    main()
