"""Subreddit banner and icon, composed from the game's own painted art.

Run: python -I tools/branding.py
Writes art/branding/banner-desktop.png (10:3), banner-mobile.png and icon.png.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art" / "incoming"
OUT = ROOT / "art" / "branding"


def load(name: str) -> Image.Image:
    return Image.open(SRC / name).convert("RGBA")


def fit_height(img: Image.Image, height: int) -> Image.Image:
    return img.resize((round(img.width * height / img.height), height), Image.LANCZOS)


def fit_width(img: Image.Image, width: int) -> Image.Image:
    return img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)


def backdrop(width: int, height: int) -> Image.Image:
    """The night temple from the feed card, widened, softened and darkened so the
    logo and heroes stand out sharp in front of it."""
    bg = load("bg-intro.png")
    # The band with the moon, ruins and torches.
    band = bg.crop((0, int(bg.height * 0.02), bg.width, int(bg.height * 0.02) + round(bg.width * height / width)))
    band = band.resize((width, height), Image.LANCZOS).filter(ImageFilter.GaussianBlur(width / 900))
    band = ImageEnhance.Brightness(band).enhance(0.72)
    # A soft dark vignette towards the edges.
    shade = Image.new("L", (width, height), 0)
    d = ImageDraw.Draw(shade)
    d.ellipse((-width * 0.15, -height * 0.6, width * 1.15, height * 1.6), fill=255)
    shade = shade.filter(ImageFilter.GaussianBlur(width / 12))
    dark = Image.new("RGBA", (width, height), (6, 8, 6, 255))
    return Image.composite(band, dark, shade)


def shadow(img: Image.Image, blur: int) -> Image.Image:
    alpha = img.getchannel("A").filter(ImageFilter.GaussianBlur(blur))
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.putalpha(alpha.point(lambda v: v * 0.75))
    return out


def paste(canvas: Image.Image, img: Image.Image, x: int, y: int, blur: int = 12) -> None:
    pad = blur * 3
    s = shadow(img.crop((0, 0, img.width, img.height)), blur)
    canvas.alpha_composite(s, (max(0, x + blur // 2), max(0, y + blur)))
    canvas.alpha_composite(img, (x, y))


def banner(width: int, height: int, name: str, heroes: bool = True) -> None:
    canvas = backdrop(width, height)
    logo = fit_width(load("logo.png"), round(width * (0.52 if heroes else 0.7)))
    if logo.height > height * 0.62:
        logo = fit_height(logo, round(height * 0.62))
    paste(canvas, logo, (width - logo.width) // 2, (height - logo.height) // 2, blur=max(6, width // 160))
    if heroes:
        h = round(height * 0.9)
        pyra = fit_height(load("happy-pyra.png"), h)
        hydoros = fit_height(load("happy-hydoros.png"), h)
        y = height - h + round(height * 0.04)
        paste(canvas, pyra, round(width * 0.06), y)
        paste(canvas, hydoros, width - hydoros.width - round(width * 0.06), y)
    canvas.convert("RGB").save(OUT / name, optimize=True)
    print(f"{name}: {width}x{height}, {(OUT / name).stat().st_size // 1024} KB")


def icon(size: int = 512) -> None:
    """The door in its stone arch with the poison pool in front, on a dark round."""
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    disc = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(disc)
    d.ellipse((0, 0, size - 1, size - 1), fill=(20, 26, 18, 255))
    glow = Image.new("L", (size, size), 0)
    ImageDraw.Draw(glow).ellipse((size * 0.18, size * 0.5, size * 0.82, size * 1.0), fill=170)
    glow = glow.filter(ImageFilter.GaussianBlur(size / 10))
    green = Image.new("RGBA", (size, size), (90, 210, 60, 255))
    disc = Image.composite(green, disc, glow.point(lambda v: v // 2))
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    canvas.paste(disc, (0, 0), mask)
    door = fit_height(load("door.png"), round(size * 0.62))
    paste(canvas, door, (size - door.width) // 2, round(size * 0.1), blur=size // 50)
    pool = load("pool-poison.png")
    pool = pool.resize((round(size * 0.52), round(size * 0.52 * pool.height / pool.width * 0.5)), Image.LANCZOS)
    paste(canvas, pool, (size - pool.width) // 2, round(size * 0.66), blur=size // 60)
    # Keep everything inside the round frame.
    canvas.putalpha(Image.composite(canvas.getchannel("A"), Image.new("L", (size, size), 0), mask))
    canvas.save(OUT / "icon.png", optimize=True)
    print(f"icon.png: {size}x{size}, {(OUT / 'icon.png').stat().st_size // 1024} KB")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    banner(1920, 576, "banner-desktop.png")
    banner(1080, 324, "banner-mobile.png")
    icon()
