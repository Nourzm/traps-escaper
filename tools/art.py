"""Turn the generated art in art/incoming into small WebP files for the game.

Run: python -I tools/art.py [contact]
  contact  also write art/contact.png, a preview of everything side by side.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


def clear_checker(img):
    """Some sheets come back with a grey-and-white checkerboard painted in
    instead of real transparency. Clear every light grey pixel connected to
    the edge of the image; the characters (even white robes) are enclosed by
    dark outlines, so they stay."""
    if img.getpixel((2, 2))[3] < 255:
        return img  # already transparent
    rgb = img.convert("RGB")
    # Light and grey: every channel high and all three close together.
    r, g, b = rgb.split()
    spread = Image.eval(
        Image.merge("RGB", (r, g, b)).convert("HSV").split()[1], lambda s: 255 if s <= 18 else 0
    )
    light = Image.eval(rgb.convert("L"), lambda v: 255 if v >= 185 else 0)
    mask = Image.composite(light, Image.new("L", img.size, 0), spread)
    # Flood from many points along the edges, marking the background as 128.
    w, h = img.size
    for x in range(0, w, 6):
        for y in (0, h - 1):
            if mask.getpixel((x, y)) == 255:
                ImageDraw.floodfill(mask, (x, y), 128)
    for y in range(0, h, 6):
        for x in (0, w - 1):
            if mask.getpixel((x, y)) == 255:
                ImageDraw.floodfill(mask, (x, y), 128)
    background = mask.point(lambda v: 255 if v == 128 else 0)
    # Grow it by a pixel to take the pale fringe along the outlines too.
    background = background.filter(ImageFilter.MaxFilter(3))
    alpha = Image.composite(Image.new("L", img.size, 0), img.getchannel("A"), background)
    out = img.copy()
    out.putalpha(alpha)
    print(f"cleared a painted checkerboard ({sum(1 for v in background.getdata() if v) * 100 // (w * h)}% of the image)")
    return out

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art" / "incoming"
OUT = ROOT / "src" / "client" / "art"

# name -> (max width, max height, keep transparency)
SIZES = {
    "bg-": (720, 1260, False),
    "hero-": (420, 960, True),  # shown up to 320pt tall on 3x phones
    "pool-": (192, 192, True),
    "tile-": (256, 256, True),
    "happy-": (360, 360, True),
    "sad-": (360, 360, True),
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
    "sheet-tiles": [["tile-floor", "tile-greek"]],
    "sheet-happy": [["happy-pyra", "happy-pyros", "happy-hydora", "happy-hydoros"]],
    "sheet-sad": [["sad-pyra", "sad-pyros", "sad-hydora", "sad-hydoros"]],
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
            stack, box, size, cells = [(x0, y0)], [x0, y0, x0, y0], 0, []
            seen[y0][x0] = True
            while stack:
                x, y = stack.pop()
                size += 1
                cells.append((x, y))
                box = [min(box[0], x), min(box[1], y), max(box[2], x), max(box[3], y)]
                # Reach 3 cells, so a flame tip or a wisp of fume stays with its item.
                for dy in range(-3, 4):
                    for dx in range(-3, 4):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h and solid[ny][nx] and not seen[ny][nx]:
                            seen[ny][nx] = True
                            stack.append((nx, ny))
            # Remember which cells are this item, to hide neighbours that poke into its box.
            own = Image.new("L", (w, h), 0)
            for cell in cells:
                own.putpixel(cell, 255)
            own = own.resize(img.size, Image.NEAREST).filter(ImageFilter.MaxFilter(2 * STEP + 1))
            boxes.append((size, box, own))
    biggest = max(s for s, _, _ in boxes)
    return [
        [b[0] * STEP, b[1] * STEP, (b[2] + 1) * STEP, (b[3] + 1) * STEP, own]
        for s, b, own in boxes
        if s > biggest * 0.05
    ]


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
        img = clear_checker(Image.open(path).convert("RGBA"))
        want = sum(len(r) for r in layout)
        # One row of items: split at the empty columns between them.
        boxes = columns(img) if len(layout) == 1 else []
        if len(boxes) != want:
            boxes = blobs(img)
        if len(boxes) != want:
            sys.exit(f"{sheet}: found {len(boxes)} items, expected {want}")
        # Rows from top to bottom, then left to right within a row.
        boxes.sort(key=lambda b: (b[1] + b[3]) / 2)
        start = 0
        for names in layout:
            row = sorted(boxes[start : start + len(names)], key=lambda b: b[0])
            start += len(names)
            for box, name in zip(row, names):
                piece = img.crop(box[:4])
                if len(box) > 4:
                    own = box[4].crop(box[:4])
                    piece.putalpha(Image.composite(piece.getchannel("A"), own, own))
                # Trim to the visible part, ignoring the faintest haze.
                piece = piece.crop(piece.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())
                piece.save(SRC / f"{name}.png")
                print(f"cut {name}: {piece.width}x{piece.height}")


def bigger_pool(bg):
    """The intro's painted poison pool is small; lay our own pool art over it,
    about twice as wide and flattened to lie in the floor."""
    pool_path = SRC / "pool-poison.png"
    if not pool_path.exists():
        return bg
    px = bg.load()
    spots = [
        (x, y)
        for y in range(bg.height // 2, bg.height * 9 // 10, 2)
        for x in range(bg.width // 5, bg.width * 4 // 5, 2)
        if px[x, y][1] > 150 and px[x, y][1] > px[x, y][0] * 1.6 and px[x, y][1] > px[x, y][2] * 1.6
    ]
    if not spots:
        return bg
    xs = [x for x, _ in spots]
    ys = [y for _, y in spots]
    cx = (min(xs) + max(xs)) // 2
    width = (max(xs) - min(xs)) * 2
    pool = Image.open(pool_path).convert("RGBA")
    height = round(pool.height * width / pool.width * 0.42)
    pool = pool.resize((width, height), Image.LANCZOS)
    out = bg.convert("RGBA")
    out.alpha_composite(pool, (cx - width // 2, max(ys) + height // 6 - height))
    print(f"intro pool: {max(xs) - min(xs)}px wide, now {width}px")
    return out.convert("RGB")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    cut_sheets()
    made = []
    for path in sorted(SRC.glob("*.png")):
        if not (path.stem.startswith(("bg-", "hero-", "pool-", "logo", "tile-", "wall", "door", "coin", "grave", "crack", "heart", "skull", "torch", "button", "tablet", "happy-", "sad-"))):
            continue
        w, h, alpha = size_for(path.stem)
        img = Image.open(path)
        img = img.convert("RGBA" if alpha else "RGB")
        if path.stem == "bg-intro":
            img = bigger_pool(img)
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
