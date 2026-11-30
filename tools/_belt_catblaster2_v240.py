# -*- coding: utf-8 -*-
"""Getting Even Cattier! / Cat Blaster II v2.40 — belt dual-path + CATTIER MASTERY."""
from pathlib import Path
import shutil, subprocess, re, json

ROOT = Path(r"D:\DPS Phaser Projects\Rosebud Cat Blaster II 2025-11-02")
LIVE = ROOT / "live"
assert (LIVE / "main.js").is_file()

VER = "2.40"

main = LIVE / "main.js"
mt = main.read_text(encoding="utf-8", errors="replace")

# version stamp at top (after import)
if "CATTIER_VERSION" not in mt:
    mt = mt.replace(
        "import Phaser from 'phaser';",
        "import Phaser from 'phaser';\nconst CATTIER_VERSION = '" + VER + "';\n",
        1,
    )
else:
    mt = re.sub(r"CATTIER_VERSION\s*=\s*'[^']+'", "CATTIER_VERSION = '%s'" % VER, mt, count=1)

# Title string in attract
if "Getting Even Cattier!" in mt:
    # avoid double-version
    mt = re.sub(
        r'const titleString = "Getting Even Cattier!(?: v[\d.]+)?";',
        'const titleString = "Getting Even Cattier! v%s";' % VER,
        mt,
        count=1,
    )

# winGame mastery (after GOOD JOB bonus)
if "CATTIER MASTERY" not in mt:
    win_hook = """    winGame() {
        if (this.gameOver) return;
        this.gameOver = true;"""
    win_new = """    winGame() {
        if (this.gameOver) return;
        this.gameOver = true;
        // v2.40 CATTIER MASTERY (victory)
        try {
            const K = (typeof window !== 'undefined' && window.CATTIER_KERNEL) ? window.CATTIER_KERNEL : null;
            const stars = K ? K.mastery_stars(this.score|0, this.wave|0, this.lives|0, 1)
                : 3;
            const starStr = stars >= 3 ? '\\u2605\\u2605\\u2605' : (stars === 2 ? '\\u2605\\u2605' : '\\u2605');
            this.add.text(this.sys.game.config.width / 2, this.sys.game.config.height / 2 + 200,
                'CATTIER MASTERY ' + starStr, { fontSize: '20px', fill: '#ffd700', fontFamily: "'Press Start 2P'" })
                .setOrigin(0.5).setDepth(250);
        } catch (e) {}"""
    if win_hook in mt:
        mt = mt.replace(win_hook, win_new, 1)
        print("win mastery")
    else:
        print("win mastery SKIP")

# endGame mastery
if "CATTIER MASTERY" not in mt or mt.count("CATTIER MASTERY") < 2:
    end_hook = """    // End game and show game over screen
    endGame() {
        if (this.gameOver) return;
        this.gameOver = true;
        if (!this.player.active) {
            this.sound.play('gameOverSound');
        }"""
    end_new = """    // End game and show game over screen
    endGame() {
        if (this.gameOver) return;
        this.gameOver = true;
        // v2.40 CATTIER MASTERY
        try {
            const K = (typeof window !== 'undefined' && window.CATTIER_KERNEL) ? window.CATTIER_KERNEL : null;
            const stars = K ? K.mastery_stars(this.score|0, this.wave|0, this.lives|0, 0)
                : (this.score >= 200000 ? 3 : (this.score >= 50000 || this.wave >= 10 ? 2 : 1));
            const starStr = stars >= 3 ? '\\u2605\\u2605\\u2605' : (stars === 2 ? '\\u2605\\u2605' : '\\u2605');
            this._cattierMasteryStars = stars;
            this.time.delayedCall(400, () => {
                const hud = this.add.text(this.sys.game.config.width / 2, this.sys.game.config.height / 2 + 80,
                    'CATTIER MASTERY ' + starStr, {
                        fontSize: '18px', fill: '#ffd700', fontFamily: "'Press Start 2P'",
                        stroke: '#000', strokeThickness: 4
                    }).setOrigin(0.5).setDepth(200);
                this.tweens.add({ targets: hud, alpha: 0.35, yoyo: true, duration: 500, repeat: 8 });
            });
        } catch (e) {}
        if (!this.player.active) {
            this.sound.play('gameOverSound');
        }"""
    if end_hook in mt:
        mt = mt.replace(end_hook, end_new, 1)
        print("endgame mastery")
    else:
        # softer
        if "CATTIER MASTERY" not in mt:
            mt = mt.replace(
                "this.gameOver = true;\n        if (!this.player.active) {\n            this.sound.play('gameOverSound');",
                """this.gameOver = true;
        try {
            const K = window.CATTIER_KERNEL;
            const stars = K ? K.mastery_stars(this.score|0, this.wave|0, this.lives|0, 0) : 1;
            const starStr = stars >= 3 ? '***' : (stars === 2 ? '**' : '*');
            if (this.add) this.add.text(400, 380, 'CATTIER MASTERY ' + starStr, {fontSize:'16px',fill:'#ffd700'}).setOrigin(0.5).setDepth(999);
        } catch(e) {}
        if (!this.player.active) {
            this.sound.play('gameOverSound');""",
                1,
            )
            print("endgame soft")

main.write_text(mt, encoding="utf-8")
print("main.js patched")

# kernel
(ROOT / "tools" / "wasm").mkdir(parents=True, exist_ok=True)
(ROOT / "tools" / "wasm" / "cattier_kernel.c").write_text(
    """/* cattier_kernel.c — Cat Blaster II dual-path v2.40 */
unsigned int cattier_start_lives(void) { return 3u; }
unsigned int cattier_wave_score_bonus(unsigned int wave) { return wave * 8u; }
/* victory=1 soft-boosts rating; score/wave thresholds tuned for Cattier scale */
unsigned int cattier_mastery_stars(unsigned int score, unsigned int wave,
                                   unsigned int lives, unsigned int victory) {
    if (victory) {
        if (score >= 5000000u || wave >= 20u) return 3u;
        if (wave >= 12u || score >= 500000u) return 2u;
        return 3u; /* clear final boss always at least ★★★ if pure win */
    }
    if (score >= 250000u || (wave >= 15u && score >= 100000u)) return 3u;
    if (score >= 60000u || wave >= 8u) return 2u;
    return 1u;
}
unsigned int cattier_option_damage_mult_x100(unsigned int option_level) {
    if (option_level >= 8u) return 160u;
    if (option_level >= 4u) return 130u;
    if (option_level >= 1u) return 110u;
    return 100u;
}
""",
    encoding="utf-8",
)
(LIVE / "cattier-kernel.js").write_text(
    """// cattier-kernel.js — twin of tools/wasm/cattier_kernel.c (v2.40)
window.CATTIER_KERNEL = {
  start_lives() { return 3; },
  wave_score_bonus(wave) { return (wave >>> 0) * 8; },
  mastery_stars(score, wave, lives, victory) {
    const s = score >>> 0, w = wave >>> 0, v = victory >>> 0;
    if (v) {
      if (s >= 5000000 || w >= 20) return 3;
      if (w >= 12 || s >= 500000) return 2;
      return 3;
    }
    if (s >= 250000 || (w >= 15 && s >= 100000)) return 3;
    if (s >= 60000 || w >= 8) return 2;
    return 1;
  },
  option_damage_mult_x100(option_level) {
    const o = option_level >>> 0;
    if (o >= 8) return 160;
    if (o >= 4) return 130;
    if (o >= 1) return 110;
    return 100;
  },
};
""",
    encoding="utf-8",
)

idx = LIVE / "index.html"
it = idx.read_text(encoding="utf-8", errors="replace")
if "cattier-kernel.js" not in it:
    it = it.replace(
        '<script type="module" src="main.js"></script>',
        '<script src="cattier-kernel.js"></script>\n    <script type="module" src="main.js"></script>',
    )
if "Getting Even Cattier" in it:
    it = re.sub(
        r"<title>.*?</title>",
        "<title>Getting Even Cattier! v%s</title>" % VER,
        it,
        count=1,
    )
else:
    it = it.replace(
        "<title>It's Time To Get Catty!</title>",
        "<title>Getting Even Cattier! v%s</title>" % VER,
    )
idx.write_text(it, encoding="utf-8")
print("index")

meta = LIVE / "export-metadata.json"
if meta.exists():
    try:
        m = json.loads(meta.read_text(encoding="utf-8"))
        m["version"] = VER
        m["name"] = "Getting Even Cattier! v%s" % VER
        m["revisionLabel"] = "Belt dual-path CATTIER MASTERY"
        meta.write_text(json.dumps(m, indent=2), encoding="utf-8")
    except Exception as e:
        print("meta", e)

# UE project
ue = ROOT / "ue5"
gen = ROOT / "tools" / "ue5" / "new_ue_project.py"
if not (ue / "CatBlasterII.uproject").exists():
    subprocess.check_call(
        ["python", str(gen), "--name", "CatBlasterII", "--engine", "5.8", "--out", str(ue), "--modeling"]
    )
    nested = ue / "CatBlasterII"
    if (nested / "CatBlasterII.uproject").exists():
        for item in nested.iterdir():
            dest = ue / item.name
            if item.is_dir():
                shutil.copytree(item, dest, dirs_exist_ok=True)
            else:
                shutil.copy2(item, dest)
        shutil.rmtree(nested)

priv = ue / "Source" / "CatBlasterII" / "Private"
pub = ue / "Source" / "CatBlasterII" / "Public"
priv.mkdir(parents=True, exist_ok=True)
pub.mkdir(parents=True, exist_ok=True)
shutil.copy2(ROOT / "tools" / "wasm" / "cattier_kernel.c", priv / "cattier_kernel.c")
(pub / "CattierKernel.h").write_text(
    '#pragma once\nextern "C" {\n'
    "unsigned int cattier_start_lives(void);\n"
    "unsigned int cattier_wave_score_bonus(unsigned int);\n"
    "unsigned int cattier_mastery_stars(unsigned int, unsigned int, unsigned int, unsigned int);\n"
    "unsigned int cattier_option_damage_mult_x100(unsigned int);\n}\n",
    encoding="utf-8",
)
(pub / "CattierRaidSubsystem.h").write_text(
    "#pragma once\n#include \"CoreMinimal.h\"\n#include \"Subsystems/GameInstanceSubsystem.h\"\n"
    "#include \"CattierRaidSubsystem.generated.h\"\nUCLASS()\n"
    "class CATBLASTERII_API UCattierRaidSubsystem : public UGameInstanceSubsystem {\n"
    "GENERATED_BODY()\npublic:\n"
    "UFUNCTION(BlueprintCallable, Category=\"Cattier\") int32 StartLives() const;\n"
    "UFUNCTION(BlueprintCallable, Category=\"Cattier\") int32 MasteryStars(int32 Score, int32 Wave, int32 Lives, int32 Victory) const;\n"
    "UFUNCTION(BlueprintCallable, Category=\"Cattier\") int32 OptionDamageMultX100(int32 OptionLevel) const;\n};\n",
    encoding="utf-8",
)
(priv / "CattierRaidSubsystem.cpp").write_text(
    '#include "CattierRaidSubsystem.h"\n#include "CattierKernel.h"\n'
    "int32 UCattierRaidSubsystem::StartLives() const { return (int32)cattier_start_lives(); }\n"
    "int32 UCattierRaidSubsystem::MasteryStars(int32 Score, int32 Wave, int32 Lives, int32 Victory) const {\n"
    "return (int32)cattier_mastery_stars((unsigned)FMath::Max(0,Score),(unsigned)FMath::Max(0,Wave),"
    "(unsigned)FMath::Max(0,Lives),(unsigned)FMath::Max(0,Victory)); }\n"
    "int32 UCattierRaidSubsystem::OptionDamageMultX100(int32 OptionLevel) const {\n"
    "return (int32)cattier_option_damage_mult_x100((unsigned)FMath::Max(0,OptionLevel)); }\n",
    encoding="utf-8",
)
build = ue / "Source" / "CatBlasterII" / "CatBlasterII.Build.cs"
if build.exists():
    bt = build.read_text(encoding="utf-8")
    if "CStandard" not in bt:
        bt = bt.replace(
            "PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;",
            "PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;\n\t\tCStandard = CStandardVersion.C99;\n\t\tCppStandard = CppStandardVersion.Cpp20;",
        )
        build.write_text(bt, encoding="utf-8")

(ROOT / "BATCH_NOTE_v2.40.md").write_text(
    """# Cat Blaster II / Getting Even Cattier! — v2.40 belt (2026-07-22)
**Prior:** 2.35 → **2.40**
- **CATTIER MASTERY ★★★** on game over + victory
- `cattier_kernel` dual-path (lives, wave bonus, mastery, option dmg mult)
- UE L3 `CatBlasterII` + `UCattierRaidSubsystem`
""",
    encoding="utf-8",
)

(ROOT / "tools" / "package_catblaster2_zips.py").write_text(
    r'''#!/usr/bin/env python3
import os, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = os.path.join(ROOT, "live")
SKIP_EXT = {".zip", ".pdb", ".exp", ".7z", ".pyc", ".mp4"}
SKIP_DIRS = {".git", "node_modules", "Intermediate", ".vs", "Saved", "DerivedDataCache", "__pycache__", "Binaries", "source code versions", "_ex", "_extract_cat"}
def add(zf, ap, arc):
    zi = zipfile.ZipInfo(arc.replace("\\", "/")); zi.compress_type = zipfile.ZIP_DEFLATED; zi.external_attr = 0o644 << 16
    with open(ap, "rb") as f: zf.writestr(zi, f.read())
def pack(base, z, prefix=""):
    n = 0
    for root, dirs, files in os.walk(base):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not d.startswith(".") and not d.startswith("_")]
        for fn in files:
            if os.path.splitext(fn)[1].lower() in SKIP_EXT: continue
            ap = os.path.join(root, fn)
            add(z, ap, (prefix + os.path.relpath(ap, base)).replace("\\", "/")); n += 1
    return n
if __name__ == "__main__":
    itch = os.path.join(ROOT, "catblaster2-v2_40-itch.zip")
    with zipfile.ZipFile(itch, "w") as z: print("ITCH", pack(LIVE, z))
    full = os.path.join(ROOT, "catblaster2-v2_40_FULL.zip")
    n = 0
    with zipfile.ZipFile(full, "w") as z:
        n += pack(LIVE, z, "live/")
        for d in ("tools",):
            base = os.path.join(ROOT, d)
            if not os.path.isdir(base): continue
            for root, dirs, files in os.walk(base):
                dirs[:] = [x for x in dirs if x not in SKIP_DIRS and not x.startswith("_")]
                for fn in files:
                    if fn.startswith("_") or os.path.splitext(fn)[1].lower() in SKIP_EXT: continue
                    ap = os.path.join(root, fn); add(z, ap, os.path.relpath(ap, ROOT).replace("\\", "/")); n += 1
        for f in ("BATCH_NOTE_v2.40.md",):
            p = os.path.join(ROOT, f)
            if os.path.isfile(p): add(z, p, f); n += 1
        ue = os.path.join(ROOT, "ue5")
        for root, dirs, files in os.walk(ue):
            rel = os.path.relpath(root, ue).replace("\\", "/")
            parts = [] if rel == "." else rel.split("/")
            if parts and parts[0] == "Binaries":
                for fn in files:
                    if "CatBlasterII" in fn and (fn.endswith(".dll") or fn.endswith(".modules") or fn.endswith(".target")):
                        ap = os.path.join(root, fn); add(z, ap, os.path.relpath(ap, ROOT).replace("\\", "/")); n += 1
                dirs[:] = [d for d in dirs if d == "Win64"]
                continue
            if any(p in SKIP_DIRS for p in parts): dirs.clear(); continue
            for fn in files:
                if os.path.splitext(fn)[1].lower() in SKIP_EXT: continue
                if fn.endswith((".sln", ".slnx")): continue
                ap = os.path.join(root, fn); add(z, ap, os.path.relpath(ap, ROOT).replace("\\", "/")); n += 1
        receipt = os.path.join(ue, "BUILD_RECEIPT_L3.txt")
        if os.path.isfile(receipt):
            add(z, receipt, "ue5/BUILD_RECEIPT_L3.txt"); n += 1
    print("FULL", n)
''',
    encoding="utf-8",
)
print("DONE Cat Blaster II v2.40")
