#!/usr/bin/env python3
"""steam_capsules.py - Getting Even Cattier! Valve-sized store set (v4.32).

Inputs (all from the game itself; run `npx electron tools/steam_shots.cjs` first):
  steam/assets/source/tex/*.png      generated sprites + Encore II terrain
  steam/assets/shots_raw/*.png       1920x1080 gameplay captures, HUD on
  desktop/icon.png                   pixel-cat pilot card
Outputs (steam/assets/):
  header_920x430, small_462x174, main_1232x706, vertical_748x896,
  library_600x900, library_header_920x430 (.jpg)  title + art only
  page_bg_1438x810.jpg                             ambient, no words
  library_hero_3840x1240.png                       NO WORDS (Valve rule)
  library_logo_1280x720.png                        wordmark on transparency
  client_icon_32.png, community_icon_184.jpg
  screenshot_NN_1920x1080.jpg                      gameplay only
and steam/achievements/<ID>.png + <ID>_gray.png (256x256), achievements.json.
Title letters are drawn by PIL (exact spelling), never by an image model.
"""
from __future__ import annotations

import json
import math
import random
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "steam" / "assets"
TEX = OUT / "source" / "tex"
RAW = OUT / "shots_raw"
ACH = ROOT / "steam" / "achievements"
ICON = ROOT / "desktop" / "icon.png"
TITLE = "GETTING EVEN CATTIER!"
FONTS = [Path(r"C:\Windows\Fonts\impact.ttf"), Path(r"C:\Windows\Fonts\segoeuib.ttf"), Path(r"C:\Windows\Fonts\arialbd.ttf")]

SIZES = {
    "header_920x430": (920, 430),
    "small_462x174": (462, 174),
    "main_1232x706": (1232, 706),
    "vertical_748x896": (748, 896),
    "library_600x900": (600, 900),
    "library_header_920x430": (920, 430),
}


def font(size: int) -> ImageFont.FreeTypeFont:
    for p in FONTS:
        if p.is_file():
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()


def tex(name: str) -> Image.Image:
    p = TEX / f"{name}.png"
    if not p.is_file():
        raise SystemExit(f"missing {p} - run: npx electron tools/steam_shots.cjs")
    return Image.open(p).convert("RGBA")


def tiled(name: str, w: int, h: int, tile: int) -> Image.Image:
    t = tex(name).convert("RGB").resize((tile, tile), Image.Resampling.LANCZOS)
    c = Image.new("RGB", (w, h))
    for y in range(0, h, tile):
        for x in range(0, w, tile):
            c.paste(t, (x, y))
    return c


def vignette(im: Image.Image, strength: float = 0.55) -> Image.Image:
    w, h = im.size
    m = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(m)
    steps = 40
    for i in range(steps):
        f = i / steps
        d.ellipse((-w * 0.25 + w * 0.25 * f, -h * 0.35 + h * 0.3 * f, w * 1.25 - w * 0.25 * f, h * 1.35 - h * 0.3 * f), fill=int(255 * f))
    m = m.filter(ImageFilter.GaussianBlur(max(w, h) // 30))
    dark = Image.blend(im, Image.new("RGB", im.size, (6, 4, 14)), strength)
    return Image.composite(im, dark, m)


def glow(sprite: Image.Image, color=(255, 210, 90), radius=14, alpha=0.75) -> Image.Image:
    a = sprite.split()[3].filter(ImageFilter.GaussianBlur(radius))
    a = a.point(lambda v: int(min(255, v * 2.2 * alpha)))
    g = Image.new("RGBA", sprite.size, color + (0,))
    g.putalpha(a)
    out = Image.new("RGBA", sprite.size, (0, 0, 0, 0))
    out.alpha_composite(g)
    out.alpha_composite(sprite)
    return out


def place(canvas: Image.Image, sprite: Image.Image, cx: float, cy: float, size: float, rot: float = 0, glow_col=None, pixel=False):
    s = sprite
    scale = size / max(s.width, s.height)
    s = s.resize((max(1, int(s.width * scale)), max(1, int(s.height * scale))), Image.Resampling.NEAREST if pixel else Image.Resampling.LANCZOS)
    if rot:
        s = s.rotate(rot, expand=True, resample=Image.Resampling.BICUBIC)
    pad = int(size * 0.12)
    if glow_col:
        big = Image.new("RGBA", (s.width + pad * 2, s.height + pad * 2), (0, 0, 0, 0))
        big.alpha_composite(s, (pad, pad))
        s = glow(big, glow_col, radius=max(4, int(size * 0.05)))
    canvas.alpha_composite(s, (int(cx - s.width / 2), int(cy - s.height / 2)))


def pilot(size: int, horizontal: bool = False) -> Image.Image:
    """Hero ship (gold) with the upright pixel-cat pilot card, as in play."""
    ship = tex("hero-ship1")
    ship = ship.resize((ship.width * 4, ship.height * 4), Image.Resampling.NEAREST)
    if horizontal:
        ship = ship.rotate(-90, expand=True)
    card = Image.open(ICON).convert("RGBA") if ICON.is_file() else None
    c = Image.new("RGBA", (ship.width + 40, ship.height + 40), (0, 0, 0, 0))
    c.alpha_composite(ship, (20, 20))
    if card:
        bb = card.getbbox() or (0, 0, card.width, card.height)
        card = card.crop(bb)
        cw = int(min(ship.width, ship.height) * 0.62)
        card = card.resize((cw, int(card.height * cw / card.width)), Image.Resampling.NEAREST)
        c.alpha_composite(card, (20 + (ship.width - cw) // 2, 20 + (ship.height - card.height) // 2))
    scale = size / max(c.width, c.height)
    return c.resize((int(c.width * scale), int(c.height * scale)), Image.Resampling.NEAREST)


def shots_streak(canvas: Image.Image, x0, y0, x1, y1, n, width):
    """The cat's spread fire: warm comet streaks, additive-looking."""
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rnd = random.Random(7)
    for i in range(n):
        f = (i + 0.5) / n
        ang = (f - 0.5) * 0.5
        L = (x1 - x0) * (0.55 + rnd.random() * 0.4)
        sx = x0 + rnd.random() * L * 0.85
        sy = y0 + math.tan(ang) * (sx - x0) + (y1 - y0) * (f - 0.5) * 0.15
        ln = width * 7
        for k in range(6):
            t = k / 6
            col = (255, int(230 - 90 * t), int(120 - 100 * t), int(230 * (1 - t)))
            r = width * (1 - t * 0.7)
            cx = sx - ln * t
            d.ellipse((cx - r * 1.6, sy - r, cx + r * 1.6, sy + r), fill=col)
    layer = Image.alpha_composite(layer.filter(ImageFilter.GaussianBlur(width * 0.9)), layer)
    canvas.alpha_composite(layer)


def wordmark(img: Image.Image, box, text=TITLE, fill=(255, 214, 64), stroke=(20, 8, 30)):
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = box
    bw, bh = x1 - x0, y1 - y0
    size = int(bh)
    while size > 10:
        f = font(size)
        sw = max(2, size // 11)
        bb = d.textbbox((0, 0), text, font=f, stroke_width=sw)
        if bb[2] - bb[0] <= bw and bb[3] - bb[1] <= bh:
            break
        size -= 1
    f = font(size)
    sw = max(2, size // 11)
    bb = d.textbbox((0, 0), text, font=f, stroke_width=sw)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    x = x0 + (bw - tw) // 2 - bb[0]
    y = y0 + (bh - th) // 2 - bb[1]
    # drop shadow + glow
    sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.text((x + sw, y + sw * 1.4), text, font=f, fill=(0, 0, 0, 200), stroke_width=sw, stroke_fill=(0, 0, 0, 200))
    sh = sh.filter(ImageFilter.GaussianBlur(sw))
    img.alpha_composite(sh)
    d = ImageDraw.Draw(img)
    d.text((x, y), text, font=f, fill=fill + (255,), stroke_width=sw, stroke_fill=stroke + (255,))
    # top highlight band
    hi = Image.new("RGBA", img.size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(hi)
    hd.text((x, y), text, font=f, fill=(255, 250, 210, 255))
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rectangle((0, 0, img.width, y + bb[1] + th * 0.42), fill=150)
    hi.putalpha(Image.composite(hi.split()[3], Image.new("L", img.size, 0), mask))
    img.alpha_composite(hi)


def scene(w: int, h: int, terrain: str, words: bool, seed: int = 3) -> Image.Image:
    """Key art: the cat pilot (left/bottom) firing into the Encore II dog armada."""
    tall = h > w
    unit = min(w, h)
    bg = tiled(terrain, w, h, max(160, int(unit * 0.62)))
    bg = ImageEnhance.Brightness(bg).enhance(0.62)
    bg = vignette(bg, 0.6).convert("RGBA")
    rnd = random.Random(seed)
    # ground targets on the terrain, dim
    # no cgx_g_bowl here: it carries painted letters, and the library hero must have no words
    for name in ["cgx_g_dogpalace", "cgx_g_kennel", "cgx_g_vet", "cgx_g_bathhouse", "cgx_g_greenhouse", "cgx_g_mousetrap", "cg3_g_kennelworks", "cg3_g_ballpit", "cg4_g_kennelfort", "cg4_g_den"]:
        g = tex(name)
        g = ImageEnhance.Brightness(g).enhance(0.55)
        place(bg, g, rnd.uniform(0.05, 0.95) * w, rnd.uniform(0.55, 0.97) * h, unit * rnd.uniform(0.14, 0.24))
    if tall:
        boss_xy, boss_sz = (w * 0.56, h * 0.20), unit * 0.70
        pilot_xy, pilot_sz = (w * 0.30, h * 0.80), unit * 0.40
        fleet = [("cgx_air09", 0.84, 0.50, 0.24), ("cgx_air10", 0.12, 0.33, 0.22), ("cgx_air01", 0.85, 0.08, 0.2),
                 ("cgx_air11", 0.18, 0.06, 0.2), ("cgx_air05", 0.72, 0.64, 0.17), ("cg3_air10", 0.50, 0.42, 0.16),
                 ("cg4_air08", 0.14, 0.58, 0.15)]
    else:
        boss_xy, boss_sz = (w * 0.74, h * 0.46), unit * 0.92
        pilot_xy, pilot_sz = (w * 0.16, h * 0.56), unit * 0.52
        fleet = [("cgx_air09", 0.48, 0.20, 0.26), ("cgx_air10", 0.54, 0.80, 0.24), ("cgx_air01", 0.93, 0.12, 0.2),
                 ("cgx_air11", 0.36, 0.62, 0.2), ("cgx_air05", 0.94, 0.86, 0.2), ("cgx_air12", 0.40, 0.08, 0.17),
                 ("cg3_air10", 0.62, 0.50, 0.17), ("cg3_air05", 0.30, 0.30, 0.15),
                 ("cg4_air08", 0.80, 0.10, 0.16), ("cg4_air05", 0.66, 0.90, 0.14)]
    place(bg, tex("cgx_boss6"), *boss_xy, boss_sz, rot=-90 if not tall else 0, glow_col=(255, 170, 60))
    for name, fx, fy, sz in fleet:
        place(bg, tex(name), fx * w, fy * h, unit * sz, rot=(-90 if not tall else 0) + rnd.uniform(-12, 12), glow_col=(120, 200, 255))
    if tall:
        shots_streak_vertical(bg, pilot_xy[0], pilot_xy[1] - pilot_sz * 0.4, h * 0.2, 9, max(4, unit // 90))
    else:
        shots_streak(bg, pilot_xy[0] + pilot_sz * 0.35, pilot_xy[1], w * 0.62, pilot_xy[1], 11, max(4, unit // 80))
    p = pilot(int(pilot_sz), horizontal=not tall)
    place(bg, p, *pilot_xy, pilot_sz, glow_col=(120, 230, 255), pixel=True)
    if words:
        if tall:
            band = (int(w * 0.05), int(h * 0.52), int(w * 0.95), int(h * 0.66))
        elif w / h > 2.4:  # small capsule: logo nearly fills
            band = (int(w * 0.03), int(h * 0.08), int(w * 0.97), int(h * 0.92))
            bg = Image.blend(bg, Image.new("RGBA", bg.size, (6, 4, 14, 255)), 0.35)
        else:
            band = (int(w * 0.05), int(h * 0.66), int(w * 0.95), int(h * 0.94))
        wordmark(bg, band)
    return bg.convert("RGB")


def shots_streak_vertical(canvas, x, y0, y1, n, width):
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rnd = random.Random(11)
    for i in range(n):
        ang = (i / (n - 1) - 0.5) * 0.6
        L = (y0 - y1) * (0.4 + rnd.random() * 0.5)
        sy = y0 - rnd.random() * L
        sx = x + math.tan(ang) * (y0 - sy)
        ln = width * 7
        for k in range(6):
            t = k / 6
            col = (255, int(230 - 90 * t), int(120 - 100 * t), int(230 * (1 - t)))
            r = width * (1 - t * 0.7)
            cy = sy + ln * t
            d.ellipse((sx - r, cy - r * 1.6, sx + r, cy + r * 1.6), fill=col)
    layer = Image.alpha_composite(layer.filter(ImageFilter.GaussianBlur(width * 0.9)), layer)
    canvas.alpha_composite(layer)


def capsules() -> list[str]:
    OUT.mkdir(parents=True, exist_ok=True)
    made = []
    terrains = {"header_920x430": "cattierterrain58", "small_462x174": "cattierterrain60", "main_1232x706": "cattierterrain58",
                "vertical_748x896": "cattierterrain62", "library_600x900": "cattierterrain62", "library_header_920x430": "cattierterrain58"}
    for name, (w, h) in SIZES.items():
        im = scene(w, h, terrains[name], True)
        assert im.size == (w, h)
        im.save(OUT / f"{name}.jpg", quality=93, optimize=True)
        made.append(f"{name}.jpg")
    bg = scene(1438, 810, "cattierterrain60", False, seed=9).filter(ImageFilter.GaussianBlur(6))
    Image.blend(bg, Image.new("RGB", bg.size, (6, 4, 14)), 0.45).save(OUT / "page_bg_1438x810.jpg", quality=90)
    hero = scene(3840, 1240, "cattierterrain58", False, seed=5)
    hero.save(OUT / "library_hero_3840x1240.png", optimize=True)
    logo = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    wordmark(logo, (40, 200, 1240, 520))
    logo.save(OUT / "library_logo_1280x720.png")
    made += ["page_bg_1438x810.jpg", "library_hero_3840x1240.png", "library_logo_1280x720.png"]
    if ICON.is_file():
        ic = Image.open(ICON).convert("RGBA")
        ic.resize((32, 32), Image.Resampling.LANCZOS).save(OUT / "client_icon_32.png")
        ic.resize((184, 184), Image.Resampling.LANCZOS).convert("RGB").save(OUT / "community_icon_184.jpg", quality=92)
        made += ["client_icon_32.png", "community_icon_184.jpg"]
    return made


def screenshots() -> list[str]:
    made = []
    for old in OUT.glob("screenshot_*_1920x1080*.jpg"):  # names carry a _<label> suffix; the old glob never matched them
        old.unlink()
    for i, p in enumerate(sorted(RAW.glob("shot_*.png")), 1):
        im = Image.open(p).convert("RGB")
        if im.size != (1920, 1080):
            im = ImageOps.fit(im, (1920, 1080), Image.Resampling.LANCZOS)
        label = re.sub(r"^shot_\d+_", "", p.stem)
        name = f"screenshot_{i:02d}_1920x1080_{label}.jpg".replace("_1920x1080_", "_1920x1080_")
        im.save(OUT / name, quality=94)
        made.append(name)
    return made


ACH_MOTIF = {
    "FIRST_BLOOD": "cgx_air01", "SECTOR_1": "cattierterrain51", "SECTOR_10": "cattierterrain53", "SECTOR_32": "cattierterrain55",
    "SECTOR_50": "cattierterrain57", "SECTOR_64": "cgx_g_dogpalace", "FIRST_BOSS": "cgx_boss4", "BOSS_10": "cgx_boss5",
    "FIRST_MINIBOSS": "cgx_boss1", "ALL_MINIBOSSES": "cgx_boss6", "COMBO_10": "cgx_air07", "COMBO_25": "cgx_air11",
    "KILLS_1K": "cgx_air05", "KILLS_10K": "cgx_air09", "SCORE_1M": "cgx_g_bowl", "SCORE_10M": "cgx_g_dogpalace",
    "NO_HIT_SECTOR": "hero-ship1", "FLAWLESS_BOSS": "cgx_boss3", "PERFECT_BONUS": "cattierterrain63", "TREATS_500": "cgx_g_bowl",
    "POWER_W5": "cgx_air02", "POWER_O5": "cgx_air04", "POWER_H8": "cgx_air06", "POWER_S3": "cgx_g_vet",
    "HAZARD_LASER": "cattierterrain55", "HAZARD_METEOR": "cattierterrain60", "HAZARD_MINES": "cgx_g_mousetrap",
    "HAZARD_SPRINKLER": "cgx_g_sprinkler", "HAZARD_VORTEX": "cgx_air03", "HAZARD_CUCUMBER": "cgx_air10",
    "GROUND_100": "cgx_g_kennel", "LEGION_ALL": "cgx_air08", "EXTEND": "cgx_g_bathhouse", "GAME_OVER": "cgx_g_vacdock",
    "PAD_SECTOR": "cgx_air12", "META": "cgx_boss2",
    # v3.56 Encore III "The Dog Star"
    "SECTOR_65": "cattierterrain65", "SECTOR_70": "cattierterrain70", "SECTOR_78": "cg3_dogstar",
    "E3_LEGION": "cg3_air05", "E3_BOSSES": "cg3_boss5", "SIRIUS": "cg3_g_kennelworks", "ACE_NAMED": "cg3_air10",
    "BALLS_10": "cg3_g_ballpit", "HAZARD_FETCH": "cg3_air03", "HAZARD_BARK": "cg3_boss4", "HAZARD_FLARE": "cg3_g_launcher",
    "NO_HIT_E3": "cg3_air08",
    # v3.94 Encore IV "The Wolf Moon"
    "SECTOR_79": "cattierterrain79", "SECTOR_85": "cattierterrain85", "SECTOR_92": "cg4_moon",
    "E4_LEGION": "cg4_air05", "E4_BOSSES": "cg4_boss2", "FENRIR": "cg4_boss5", "WOLF_NAMED": "cg4_air09",
    "WOLVES_50": "cg4_air01", "HAZARD_HOWL": "cg4_boss3", "HAZARD_ECLIPSE": "cg4_g_observatory",
    "HAZARD_CHARGE": "cg4_g_trap", "NO_HIT_E4": "cg4_air10",
    # v4.32 Encore V "The Pound Singularity"
    "SECTOR_93": "cattierterrain93", "SECTOR_99": "cattierterrain99", "SECTOR_106": "cg5_hole",
    "E5_LEGION": "cg5_air05", "E5_BOSSES": "cg5_boss2", "SINGULARITY": "cg5_boss5", "SPIRAL_50": "cg5_air08",
    "HAZARD_WELL": "cg5_g_lens", "HAZARD_HORIZON": "cg5_boss4", "HAZARD_SPAGHETTI": "cg5_boss3",
    "NO_HIT_E5": "cg5_air10", "DEBRIS_25": "cg5_g_collider",
}
ACH_RING = {"SECTOR": (90, 200, 255), "BOSS": (255, 90, 90), "MINIBOSS": (255, 140, 60), "HAZARD": (190, 120, 255),
            "POWER": (90, 255, 160), "META": (255, 214, 64)}


def read_achievements() -> list[dict]:
    src = (ROOT / "live" / "CattierAchievements.js").read_text(encoding="utf-8")
    rows = re.findall(r"\['(ACH_[A-Z0-9_]+)', '([^']*)', '([^']*)'\]", src)
    return [{"id": i, "name": n, "desc": d} for i, n, d in rows]


def ach_icon(ident: str) -> Image.Image:
    short = ident[4:]
    ring = next((c for k, c in ACH_RING.items() if k in short), (255, 214, 64))
    S = 256
    im = Image.new("RGBA", (S, S), (14, 10, 28, 255))
    m = ACH_MOTIF.get(short, "cgx_air01")
    t = tex(m)
    if m.startswith("cattierterrain"):
        bgt = t.convert("RGB").resize((S, S), Image.Resampling.LANCZOS)
        im.paste(bgt, (0, 0))
        place(im, pilot(150), S / 2, S / 2, 150, glow_col=(120, 230, 255), pixel=True)
    elif m == "hero-ship1":
        place(im, pilot(190), S / 2, S / 2, 190, glow_col=(120, 230, 255), pixel=True)
    else:
        bgt = tex("cattierterrain60").convert("RGB").resize((S, S))
        im.paste(ImageEnhance.Brightness(bgt).enhance(0.8), (0, 0))
        place(im, t, S / 2, S / 2 + 6, 200, glow_col=ring)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((4, 4, S - 5, S - 5), radius=26, outline=ring + (255,), width=10)
    d.rounded_rectangle((14, 14, S - 15, S - 15), radius=18, outline=(0, 0, 0, 200), width=3)
    return im


def achievements() -> int:
    ACH.mkdir(parents=True, exist_ok=True)
    rows = read_achievements()
    out = []
    for a in rows:
        icon = ach_icon(a["id"]).convert("RGB")
        icon.save(ACH / f"{a['id']}.png")
        gray = ImageOps.grayscale(icon).convert("RGB")
        Image.blend(gray, Image.new("RGB", gray.size, (16, 14, 22)), 0.45).save(ACH / f"{a['id']}_gray.png")
        out.append({**a, "icon": f"{a['id']}.png", "icon_gray": f"{a['id']}_gray.png", "hidden": a["id"] == "ACH_META"})
    (ACH / "achievements.json").write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    return len(out)


def main() -> None:
    caps = capsules()
    shots = screenshots()
    n = achievements()
    print(f"steam_capsules: {len(caps)} capsules, {len(shots)} screenshots, {n} achievement icon pairs")


if __name__ == "__main__":
    main()
