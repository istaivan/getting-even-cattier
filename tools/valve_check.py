#!/usr/bin/env python3
"""Tree half of CONFORMING_TO_VALVE_PLAYBOOK for Getting Even Cattier!. Partner-site half is human."""
from __future__ import annotations

import json
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
TITLE = "Getting Even Cattier!"
FOREIGN = ["Riders of the Nine Planes", "Rider Of The Nine Planes", "Hidden Warmth", "Castle of Fortune"]
CAPSULES = {
    "header_920x430.jpg": (920, 430), "small_462x174.jpg": (462, 174), "main_1232x706.jpg": (1232, 706),
    "vertical_748x896.jpg": (748, 896), "library_600x900.jpg": (600, 900),
    "library_header_920x430.jpg": (920, 430), "page_bg_1438x810.jpg": (1438, 810),
    "library_hero_3840x1240.png": (3840, 1240), "library_logo_1280x720.png": (1280, 720),
    "client_icon_32.png": (32, 32), "community_icon_184.jpg": (184, 184),
}


def ok(cond: bool, msg: str, problems: list[str]) -> None:
    if not cond:
        problems.append(msg)


def main() -> int:
    problems: list[str] = []
    steam = ROOT / "steam"
    desk = ROOT / "desktop"
    ok((desk / "main.js").is_file(), "missing desktop/main.js", problems)
    ok((desk / "preload.js").is_file(), "missing desktop/preload.js", problems)
    pkg = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    ok(pkg.get("build", {}).get("productName") == TITLE, f"productName must be {TITLE}", problems)
    ok("asInvoker" in json.dumps(pkg), "win.requestedExecutionLevel asInvoker missing", problems)
    ok("dist:steam" in pkg.get("scripts", {}), "npm run dist:steam missing", problems)
    meta = json.loads((ROOT / "live" / "export-metadata.json").read_text(encoding="utf-8"))
    ver = str(meta.get("version", ""))
    ok(pkg.get("version", "").startswith(ver), f"package.json version {pkg.get('version')} != metadata {ver}", problems)
    wrap = (desk / "main.js").read_text(encoding="utf-8")
    ok("SCHEME = 'cat'" in wrap, "custom scheme cat missing", problems)
    ok("SAVE_KEYS" in wrap and "renameSync" in wrap, "atomic saves (SAVE_KEYS + rename) missing", problems)

    # no SpaceWar, no stray appid file, no foreign titles anywhere in the shipped/steam text
    ok(not list(ROOT.glob("**/steam_appid.txt")) or all("node_modules" in str(p) for p in ROOT.glob("**/steam_appid.txt")),
       "steam_appid.txt must not exist before a real AppID", problems)
    # 480 only matters as an AppID (minHeight: 480 is a window size); lineage notes may name Rider, store text may not
    appid480 = re.compile(r"(appid|AppID|app_id|steam_appid)[\"'\s:=]*480\b|SpaceWar", re.I)
    texts = [desk / "main.js", desk / "preload.js", ROOT / "package.json"] + list(steam.glob("*.md")) + list(steam.glob("*.vdf")) + [steam / "input" / "actions.vdf"]
    facing = {"STORE_COPY.md", "CONTENT_SURVEY.md", "ACHIEVEMENTS.md", "EULA.md", "PRIVACY.md", "actions.vdf", "app_build.vdf", "depot_build.vdf", "package.json"}
    for t in texts:
        if not t.is_file():
            continue
        s = t.read_text(encoding="utf-8")
        ok(not appid480.search(s), f"{t.relative_to(ROOT)} uses SpaceWar / AppID 480", problems)
        if t.name in facing:
            for f in FOREIGN:
                ok(f not in s, f"{t.relative_to(ROOT)} leaked another title ({f})", problems)
    for v in ("app_build.vdf", "depot_build.vdf"):
        p = steam / v
        ok(p.is_file(), f"missing steam/{v}", problems)
        if p.is_file():
            s = p.read_text(encoding="utf-8")
            ok(re.search(r'"(appid|DepotID)"\s+"0"', s) is not None, f"{v} id must stay 0 until Steamworks issues one", problems)
            ok("win-unpacked" in s, f"{v} contentroot must be win-unpacked", problems)

    for d in ("UPLOAD_ROADMAP.md", "STORE_COPY.md", "CONTENT_SURVEY.md", "ACHIEVEMENTS.md", "PRIVACY.md", "EULA.md", "README.md"):
        ok((steam / d).is_file(), f"missing steam/{d}", problems)
    ok((steam / "input" / "actions.vdf").is_file(), "missing steam/input/actions.vdf", problems)
    store = (steam / "STORE_COPY.md").read_text(encoding="utf-8") if (steam / "STORE_COPY.md").is_file() else ""
    m = re.search(r"## Short description[^\n]*\n\n(.+?)\n\n", store, re.S)
    ok(m is not None and len(m.group(1).strip()) <= 300, "short description missing or > 300 chars", problems)

    # achievements: game list == steam json == icon pairs
    src = (ROOT / "live" / "CattierAchievements.js").read_text(encoding="utf-8")
    ids = re.findall(r"\[\s*'(ACH_[A-Z0-9_]+)'", src)
    ach = json.loads((steam / "achievements" / "achievements.json").read_text(encoding="utf-8"))
    ok(len(ids) == 72, f"expected 72 achievements in game, found {len(ids)}", problems)
    ok(sorted(ids) == sorted(a["id"] for a in ach), "achievements.json ids differ from CattierAchievements.js", problems)
    for a in ach:
        for k in ("icon", "icon_gray"):
            p = steam / "achievements" / a[k]
            ok(p.is_file() and Image.open(p).size == (256, 256), f"achievement icon {a[k]} missing or not 256x256", problems)

    for name, size in CAPSULES.items():
        p = steam / "assets" / name
        ok(p.is_file(), f"missing capsule {name}", problems)
        if p.is_file():
            ok(Image.open(p).size == size, f"{name} is {Image.open(p).size}, want {size}", problems)
    shots = sorted((steam / "assets").glob("screenshot_*_1920x1080*.jpg"))
    ok(len(shots) >= 5, f"need >= 5 gameplay screenshots, have {len(shots)}", problems)
    for p in shots:
        ok(Image.open(p).size == (1920, 1080), f"{p.name} is not 1920x1080", problems)

    if problems:
        print("valve_check FAIL")
        for p in problems:
            print(" -", p)
        return 1
    print(f"valve_check OK v{ver}: {len(CAPSULES)} capsules, {len(shots)} screenshots, {len(ach)} achievements. "
          "Partner-site half is human (steam/UPLOAD_ROADMAP.md).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
