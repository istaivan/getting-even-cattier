# -*- coding: utf-8 -*-
"""Cat Blaster II v2.50 — Cattier Fronts: enemies + environments; wire intboss."""
from pathlib import Path
import re, json, shutil

ROOT = Path(r"D:\DPS Phaser Projects\Rosebud Cat Blaster II 2025-11-02")
LIVE = ROOT / "live"
VER = "2.50"
main = LIVE / "main.js"
mt = main.read_text(encoding="utf-8", errors="replace")

mt = re.sub(r"CATTIER_VERSION\s*=\s*'[^']+'", "CATTIER_VERSION = '%s'" % VER, mt, count=1)
if "CATTIER_VERSION" not in mt:
    mt = mt.replace(
        "import Phaser from 'phaser';",
        "import Phaser from 'phaser';\nconst CATTIER_VERSION = '%s';\n" % VER,
        1,
    )

mt = re.sub(
    r'const titleString = "Getting Even Cattier!(?: v[\d.]+)?";',
    'const titleString = "Getting Even Cattier! v%s";' % VER,
    mt,
    count=1,
)

# Expand air tiers
old_air = """        this.airTargetTiers = {
            low: {
                assets: ['air01', 'air02', 'air03', 'air04', 'air05', 'air06', 'air07', 'air08',
                         'air09', 'air10', 'air11', 'air12', 'air13', 'air14', 'air15', 'air16',
                         'air17', 'air18', 'air19', 'air20', 'air21', 'air22', 'air23', 'air24',
                         'air25', 'air26', 'air27', 'air28', 'air29', 'air30', 'air31', 'air32'],
                health: 5,
                score: 10,
                baseScore: 10,
                velocity: 200
            }
        };"""
new_air = """        this.airTargetTiers = {
            low: {
                assets: ['air01', 'air02', 'air03', 'air04', 'air05', 'air06', 'air07', 'air08'],
                health: 5, score: 10, baseScore: 10, velocity: 200
            },
            mid: {
                assets: ['air09', 'air10', 'air11', 'air12', 'air13', 'air14', 'air15', 'air16',
                         'air17', 'air18', 'air19', 'air20'],
                health: 8, score: 28, baseScore: 28, velocity: 190
            },
            elite: {
                assets: ['air17', 'air18', 'air19', 'air20', 'air21', 'air22', 'air23', 'air24'],
                health: 12, score: 55, baseScore: 55, velocity: 240
            },
            ace: {
                assets: ['air24', 'air25', 'air26', 'air27', 'air28', 'air29', 'air30', 'air31', 'air32'],
                health: 18, score: 100, baseScore: 100, velocity: 150
            }
        };
        this._intBossSpawnedThisWave = false;
        this.currentBiome = null;
        this.intBossGroup = this.physics.add.group();"""
if old_air in mt:
    mt = mt.replace(old_air, new_air, 1)
    print("air tiers")
else:
    print("air tiers SKIP")

# After ground tiers, ensure intBoss collider once in create - inject after boss colliders
if "intBossGroup" in mt and "hitIntBoss" not in mt:
    # add colliders after boss colliders block
    boss_col = "        this.physics.add.collider(this.player, this.boss, this.loseLife, null, this);"
    if boss_col in mt and "intBossGroup, this.bullets" not in mt:
        mt = mt.replace(
            boss_col,
            boss_col + """
        // v2.50 intermediate bosses (intboss01-16)
        this.physics.add.collider(this.intBossGroup, this.bullets, this.hitIntBoss, null, this);
        this.physics.add.collider(this.intBossGroup, this.optionBullets, this.hitIntBoss, null, this);
        this.physics.add.overlap(this.player, this.intBossGroup, this.loseLife, null, this);""",
            1,
        )
        print("intBoss colliders")

# Rewrite spawnAirTarget
marker = "    // Spawn air target with pilot - themed to current terrain\n    spawnAirTarget() {"
if marker in mt:
    i0 = mt.find(marker)
    i1 = mt.find("\n    // Spawn power-up at position with type\n    spawnPowerUp(", i0)
    if i1 < 0:
        i1 = mt.find("\n    spawnPowerUp(x, y, type)", i0)
    if i0 >= 0 and i1 > i0:
        new_spawn = r'''    // Spawn air target with pilot - multi-tier + formations (v2.50 Cattier Fronts)
    spawnAirTarget() {
        const F = (typeof window !== 'undefined' && window.CATTIER_FRONTS) ? window.CATTIER_FRONTS : null;
        // mid-wave intermediate boss (uses loaded intboss01-16 art)
        if (F && F.shouldSpawnIntBoss(this.wave, this.airTargetsDefeated, this.airTargetsToDefeat, this._intBossSpawnedThisWave)
            && !this.bossSpawned) {
            this._intBossSpawnedThisWave = true;
            this.spawnIntermediateBoss();
            return;
        }
        const form = F ? F.formationForWave(this.wave) : null;
        const offsets = form ? F.formationOffsets(form) : [{ x: 0, y: 0 }];
        const cx = Phaser.Math.Between(90, this.sys.game.config.width - 90);
        offsets.forEach((off) => {
            const tierKey = F ? F.pickAirTier(this.wave) : 'low';
            const tier = this.airTargetTiers[tierKey] || this.airTargetTiers.low;
            const a = F ? F.airAssetFor(this, tierKey, this.wave) : Phaser.Math.RND.pick(tier.assets);
            // fallback if texture missing
            const tex = (this.textures && this.textures.exists(a)) ? a : Phaser.Math.RND.pick(tier.assets);
            const x = Phaser.Math.Clamp(cx + off.x, 40, this.sys.game.config.width - 40);
            const e = this.enemies.create(x, off.y, tex);
            const hp = F ? F.hpForTier(tierKey, this.wave) : tier.health;
            const sc = F ? F.scoreForTier(tierKey, this.wave, tier.baseScore || tier.score) : tier.score;
            const vel = F ? F.velocityForTier(tierKey, this.wave) : (tier.velocity + this.wave * 10);
            e.health = hp;
            e.scoreValue = sc;
            e.setData('tierKey', tierKey);
            e.setData('isEnraged', tierKey === 'ace' || tierKey === 'elite');
            e.setData('isErratic', tierKey === 'elite');
            e.setAngle(180).setFlipY(true)
                .setScale(tierKey === 'ace' ? 0.22 : (tierKey === 'elite' ? 0.18 : 0.15))
                .setBlendMode(Phaser.BlendModes.MULTIPLY);
            if (tierKey === 'ace') e.setTint(0xffcc66);
            else if (tierKey === 'elite') e.setTint(0xff88ff);
            const pattern = F ? F.flightForTier(tierKey, this.wave) : 'dive';
            if (F) F.applyFlightPattern(this, e, pattern, vel);
            else e.setVelocityY(vel);
            // pause-and-return for low tier early waves
            if (tierKey === 'low' && this.wave <= 50) {
                this.time.delayedCall(1000, () => {
                    if (e.active && e.y >= this.sys.game.config.height * 0.75) {
                        e.setVelocityY(0);
                        this.time.delayedCall(1000, () => { if (e.active) e.setVelocityY(-vel); });
                    }
                });
            }
            const p = this.airPilots.create(x, off.y - 10, `bird0${Phaser.Math.Between(1, 5)}`)
                .setScale(0.13).setAngle(90).setDepth(e.depth - 1).setData('enemy', e);
            e.setData('pilot', p);
            const pA = this.time.addEvent({
                delay: 300,
                callback: () => p.active && (p.angle = 90 + Phaser.Math.Between(-10, 10)),
                loop: true
            });
            e.on('destroy', () => pA.remove());
            this.addPilotAnimation(p);
            this.addDamageEffect(e, hp);
            const shootDelay = tierKey === 'ace' ? 900 : (tierKey === 'elite' ? 1400 : (tierKey === 'mid' ? 1700 : 2000));
            const shootTimer = this.time.addEvent({
                delay: shootDelay + Phaser.Math.Between(-300, 300),
                callback: () => {
                    if (e.active && e.y > 0 && this.player && this.player.active) {
                        const fire = (spreadOff) => {
                            let b = this.enemyBullets.create(e.x, e.y + 10, 'enemyBullet');
                            const ang = Phaser.Math.Angle.Between(e.x, e.y, this.player.x, this.player.y) + spreadOff;
                            const spd = tierKey === 'elite' ? 260 : 200;
                            this.physics.velocityFromRotation(ang, spd, b.body.velocity);
                            b.angle = Phaser.Math.RadToDeg(ang) + 180;
                            const tint = tierKey === 'ace' ? 0xffaa00 : (tierKey === 'elite' ? 0xff00ff : 0xff0000);
                            b.setScale(tierKey === 'ace' ? 1.8 : 1.5).setTint(tint).setBlendMode(Phaser.BlendModes.ADD);
                        };
                        fire(0);
                        if (tierKey === 'mid' || tierKey === 'elite' || tierKey === 'ace') {
                            fire(0.22); fire(-0.22);
                        }
                        if (tierKey === 'ace') { fire(0.4); fire(-0.4); }
                    }
                },
                loop: true
            });
            e.setData('shootTimer', shootTimer);
        });
    }
    // Intermediate boss — finally uses intboss01-16 (v2.50)
    spawnIntermediateBoss() {
        const F = (typeof window !== 'undefined' && window.CATTIER_FRONTS) ? window.CATTIER_FRONTS : null;
        const key = F ? F.intBossKeyForWave(this.wave) : ('intboss' + String(((this.wave - 1) % 16) + 1).padStart(2, '0'));
        const tex = (this.textures && this.textures.exists(key)) ? key : key;
        const stats = F ? F.intBossStats(this.wave) : { health: 18 + this.wave * 3, score: 2500 + this.wave * 400, scale: 0.25 };
        const x = this.sys.game.config.width / 2;
        const ib = this.intBossGroup.create(x, -60, tex);
        ib.health = stats.health;
        ib.maxHealth = stats.health;
        ib.scoreValue = stats.score;
        ib.setData('isIntBoss', true);
        ib.setAngle(180).setFlipY(true).setScale(stats.scale).setDepth(2).setBlendMode(Phaser.BlendModes.MULTIPLY);
        ib.setVelocityY(45);
        this.addDamageEffect(ib, stats.health);
        const label = this.add.text(x, 90, 'INTERMEDIATE BOSS', {
            fontSize: '16px', fill: '#ff6666', fontFamily: "'Press Start 2P'", stroke: '#000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(220);
        this.tweens.add({ targets: label, alpha: 0, y: 60, duration: 2000, onComplete: () => label.destroy() });
        // enter then patrol
        this.time.delayedCall(1800, () => {
            if (!ib.active) return;
            ib.setVelocityY(0);
            this.tweens.add({
                targets: ib,
                x: x + 160,
                duration: 2000,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        });
        const shootTimer = this.time.addEvent({
            delay: 700,
            callback: () => {
                if (!ib.active || !this.player || !this.player.active) return;
                const pattern = this.wave % 3;
                if (pattern === 0) {
                    for (let i = -3; i <= 3; i++) {
                        let b = this.enemyBullets.create(ib.x, ib.y + 20, 'enemyBullet');
                        const ang = Math.PI / 2 + i * 0.15;
                        this.physics.velocityFromRotation(ang, 210 + this.wave * 4, b.body.velocity);
                        b.setScale(1.4).setTint(0x66ffff).setBlendMode(Phaser.BlendModes.ADD);
                    }
                } else if (pattern === 1) {
                    for (let i = 0; i < 8; i++) {
                        let b = this.enemyBullets.create(ib.x, ib.y + 10, 'enemyBullet');
                        const ang = (this.time.now / 200 + i * Math.PI / 4) % (Math.PI * 2);
                        this.physics.velocityFromRotation(ang, 180, b.body.velocity);
                        b.setScale(1.3).setTint(0xff66aa).setBlendMode(Phaser.BlendModes.ADD);
                    }
                } else {
                    for (let i = -1; i <= 1; i++) {
                        let b = this.enemyBullets.create(ib.x, ib.y + 20, 'enemyBullet');
                        const ang = Phaser.Math.Angle.Between(ib.x, ib.y, this.player.x, this.player.y) + i * 0.12;
                        this.physics.velocityFromRotation(ang, 240, b.body.velocity);
                        b.setScale(1.6).setTint(0xffaa00).setBlendMode(Phaser.BlendModes.ADD);
                    }
                }
            },
            loop: true
        });
        ib.setData('shootTimer', shootTimer);
    }
    hitIntBoss(ib, bullet) {
        if (!ib || !ib.active) return;
        if (bullet && bullet.destroy) bullet.destroy();
        ib.health--;
        this.updateDamageEffect(ib);
        ib.setTint(0xff0000);
        this.time.delayedCall(80, () => { if (ib.active) ib.clearTint(); });
        if (ib.health <= 0) {
            const s = ib.scoreValue || 2500;
            this.score += s;
            this.updateHighScoreText();
            this.displayScore(ib.x, ib.y, s, { fontSize: '40px' });
            const st = ib.getData('shootTimer');
            if (st) st.remove();
            const dg = ib.getData('damageGraphics');
            if (dg) dg.destroy();
            this.sound.play('enemyExplosionSound');
            this.explosion.explode(40, ib.x, ib.y);
            ib.destroy();
            if (Phaser.Math.Between(1, 2) === 1) this.spawnPowerUp(ib.x, ib.y, 'O');
            else this.spawnPowerUp(ib.x, ib.y, 'H');
            // count as several air kills toward boss threshold
            this.airTargetsDefeated = Math.min(this.airTargetsToDefeat, this.airTargetsDefeated + 5);
            this.updateTargetsRemainingText(this.airTargetsDefeated, this.airTargetsToDefeat);
            if (!this.bossSpawned && this.airTargetsDefeated >= this.airTargetsToDefeat) {
                this.spawnBoss();
            }
        }
    }
'''
        mt = mt[:i0] + new_spawn + mt[i1:]
        print("spawnAir + intBoss")
    else:
        print("spawn bounds fail", i0, i1)
else:
    print("spawn marker missing")

# Flight tick in update
if "CATTIER_FRONTS.tickFlight" not in mt:
    hook = "        this.background1.tilePositionY -= 1;"
    if hook in mt:
        mt = mt.replace(
            hook,
            hook + """
        // v2.50 Cattier Fronts flight patterns
        if (typeof window !== 'undefined' && window.CATTIER_FRONTS && this.enemies) {
            this.enemies.getChildren().forEach(e => window.CATTIER_FRONTS.tickFlight(this, e, this.time.now));
        }
        if (this.intBossGroup) {
            this.intBossGroup.children.each(b => {
                if (b.y > this.sys.game.config.height + 80) b.destroy();
            });
        }""",
            1,
        )
        print("flight tick")

# Biome on getTerrainForWave + drawInitialTerrain wave change
# Enhance getTerrainForWave
old_gt = """    getTerrainForWave(wave) {
        // Waves 1-4: Original terrains (terraintarget1-4)
        if (wave <= 4) return `terraintarget${wave}`;
        // Waves 5+: Cycle through all 32 terrains
        const terrainIndex = ((wave - 1) % 32) + 1;
        return `terraintarget${terrainIndex}`;
    }"""
new_gt = """    getTerrainForWave(wave) {
        const F = (typeof window !== 'undefined' && window.CATTIER_FRONTS) ? window.CATTIER_FRONTS : null;
        if (F) return F.biomeForWave(wave).terrainKey;
        const terrainIndex = ((wave - 1) % 32) + 1;
        return `terraintarget${terrainIndex}`;
    }"""
if old_gt in mt:
    mt = mt.replace(old_gt, new_gt, 1)
    print("getTerrain")

# After background created in create, apply biome banner
if "applyBiomeVisuals" not in mt:
    bg_line = "        this.background1 = this.add.tileSprite(0, 0, this.sys.game.config.width, this.sys.game.config.height, terrainKey).setOrigin(0, 0).setDepth(-2);"
    if bg_line in mt:
        mt = mt.replace(
            bg_line,
            bg_line + """
        // parallax haze layer
        this.parallaxLayer = this.add.rectangle(
            this.sys.game.config.width / 2, this.sys.game.config.height / 2,
            this.sys.game.config.width, this.sys.game.config.height, 0x000000, 0.08
        ).setDepth(-1);
        if (typeof window !== 'undefined' && window.CATTIER_FRONTS) {
            window.CATTIER_FRONTS.applyBiomeVisuals(this, this.wave);
        }""",
            1,
        )
        print("biome create")

# On wave advance after boss kill - find drawInitialTerrain and inject biome reset
if "_intBossSpawnedThisWave = false" not in mt:
    # common pattern when wave++
    for pat in [
        "this.wave++;\n                        this.drawInitialTerrain(false);",
        "this.wave++;\n                        this.drawInitialTerrain();",
    ]:
        if pat in mt:
            mt = mt.replace(
                pat,
                """this.wave++;
                        this._intBossSpawnedThisWave = false;
                        if (typeof window !== 'undefined' && window.CATTIER_FRONTS) {
                            window.CATTIER_FRONTS.applyBiomeVisuals(this, this.wave);
                            const tk = this.getTerrainForWave(this.wave);
                            if (this.textures.exists(tk)) this.background1.setTexture(tk);
                        }
                        this.drawInitialTerrain(false);""",
                1,
            )
            print("wave biome")
            break

# Soft enhance drawInitialTerrain road counts if similar to cat1 - cat2 may differ
# Search for for (let i = 0; i < 15
if "terrainFeatureCounts" not in mt:
    # try patch roads loop
    if "for (let i = 0; i < 15; i++)" in mt and "drawTerrainFeature" in mt:
        # inject at start of drawInitialTerrain
        dmark = "drawInitialTerrain(isScrolling = false)"
        # find function body start - fragile; use replace on roads only
        mt = mt.replace(
            "for (let i = 0; i < 15; i++)",
            """const _fc = (typeof window !== 'undefined' && window.CATTIER_FRONTS && this.currentBiome)
            ? window.CATTIER_FRONTS.terrainFeatureCounts(this.currentBiome)
            : { roads: 15, rivers: 5, grounds: 20, roadColor: 0x444444, riverColor: 0x1E90FF };
        for (let i = 0; i < _fc.roads; i++)""",
            1,
        )
        print("roads density")

main.write_text(mt, encoding="utf-8")
print("main written")

# kernel
(LIVE / "cattier-kernel.js").write_text(
    """// cattier-kernel.js — twin of tools/wasm/cattier_kernel.c (v2.50 Cattier Fronts)
window.CATTIER_KERNEL = {
  VERSION: '2.50',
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
  biome_index(wave) { return ((Math.max(1, wave >>> 0) - 1) % 32); },
  air_tier_code(wave) {
    const w = wave >>> 0;
    if (w >= 12) return 4;
    if (w >= 7) return 3;
    if (w >= 3) return 2;
    return 1;
  },
  intboss_hp(wave) { return 18 + (wave >>> 0) * 3; },
  intboss_score(wave) { return 2500 + (wave >>> 0) * 400; },
};
""",
    encoding="utf-8",
)
(ROOT / "tools" / "wasm" / "cattier_kernel.c").write_text(
    """/* cattier_kernel.c — Cat Blaster II dual-path v2.50 Cattier Fronts */
unsigned int cattier_start_lives(void) { return 3u; }
unsigned int cattier_wave_score_bonus(unsigned int wave) { return wave * 8u; }
unsigned int cattier_mastery_stars(unsigned int score, unsigned int wave,
                                   unsigned int lives, unsigned int victory) {
    if (victory) {
        if (score >= 5000000u || wave >= 20u) return 3u;
        if (wave >= 12u || score >= 500000u) return 2u;
        return 3u;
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
unsigned int cattier_biome_index(unsigned int wave) {
    if (wave == 0u) wave = 1u;
    return (wave - 1u) % 32u;
}
unsigned int cattier_air_tier_code(unsigned int wave) {
    if (wave >= 12u) return 4u;
    if (wave >= 7u) return 3u;
    if (wave >= 3u) return 2u;
    return 1u;
}
unsigned int cattier_intboss_hp(unsigned int wave) { return 18u + wave * 3u; }
unsigned int cattier_intboss_score(unsigned int wave) { return 2500u + wave * 400u; }
""",
    encoding="utf-8",
)
priv = ROOT / "ue5" / "Source" / "CatBlasterII" / "Private"
pub = ROOT / "ue5" / "Source" / "CatBlasterII" / "Public"
if priv.is_dir():
    shutil.copy2(ROOT / "tools" / "wasm" / "cattier_kernel.c", priv / "cattier_kernel.c")
if pub.is_dir():
    (pub / "CattierKernel.h").write_text(
        '#pragma once\nextern "C" {\n'
        "unsigned int cattier_start_lives(void);\n"
        "unsigned int cattier_wave_score_bonus(unsigned int);\n"
        "unsigned int cattier_mastery_stars(unsigned int, unsigned int, unsigned int, unsigned int);\n"
        "unsigned int cattier_option_damage_mult_x100(unsigned int);\n"
        "unsigned int cattier_biome_index(unsigned int);\n"
        "unsigned int cattier_air_tier_code(unsigned int);\n"
        "unsigned int cattier_intboss_hp(unsigned int);\n"
        "unsigned int cattier_intboss_score(unsigned int);\n}\n",
        encoding="utf-8",
    )

idx = LIVE / "index.html"
it = idx.read_text(encoding="utf-8", errors="replace")
if "CattierFronts.js" not in it:
    it = it.replace(
        '<script src="cattier-kernel.js"></script>',
        '<script src="cattier-kernel.js"></script>\n    <script src="CattierFronts.js"></script>',
    )
it = re.sub(
    r"<title>.*?</title>",
    "<title>Getting Even Cattier! v%s</title>" % VER,
    it,
    count=1,
)
idx.write_text(it, encoding="utf-8")

meta = LIVE / "export-metadata.json"
if meta.exists():
    try:
        m = json.loads(meta.read_text(encoding="utf-8"))
        m["version"] = VER
        m["name"] = "Getting Even Cattier! v%s" % VER
        m["revisionLabel"] = "Cattier Fronts: intboss, multi-tier air, 32 biomes, formations"
        meta.write_text(json.dumps(m, indent=2), encoding="utf-8")
    except Exception:
        pass

(ROOT / "BATCH_NOTE_v2.50.md").write_text(
    """# Cat Blaster II / Getting Even Cattier! — v2.50 Cattier Fronts (2026-07-22)

**Prior:** 2.40 → **2.50** significant enemy + environment expansion

## Enemies
- Air tiers: **low / mid / elite / ace** (32 air hulls partitioned + biome-matched picks)
- **Flight patterns**: dive, zigzag, swoop, hover, sine, rush, spiral
- **Formations**: pair, line, vee, diamond, circle
- Fan / spiral / aimed shot patterns by tier
- **INTERMEDIATE BOSSES** — finally uses loaded **intboss01–16** mid-wave (patrol + danmaku patterns)
- Counts toward wave clear; power-up drops

## Environments
- **32 named sectors** (Dust Prairie → Eclipse Reach) with tints
- Terrain texture swap per wave + parallax haze
- Sector banner on advance
- Road density scales with biome

## Dual-path
`cattier_kernel` biome_index / air_tier_code / intboss_hp / intboss_score  
`CattierFronts.js` runtime roster

## Ship
`catblaster2-v2_50-itch.zip` / `_FULL.zip`
""",
    encoding="utf-8",
)

pkg = (ROOT / "tools" / "package_catblaster2_zips.py").read_text(encoding="utf-8")
pkg = pkg.replace("catblaster2-v2_40-itch.zip", "catblaster2-v2_50-itch.zip")
pkg = pkg.replace("catblaster2-v2_40_FULL.zip", "catblaster2-v2_50_FULL.zip")
pkg = pkg.replace("BATCH_NOTE_v2.40.md", "BATCH_NOTE_v2.50.md")
(ROOT / "tools" / "package_catblaster2_zips.py").write_text(pkg, encoding="utf-8")

print("DONE Cattier Fronts v2.50")
