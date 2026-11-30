// CattierFronts.js — Cat Blaster II v2.50 enemy + environment expansion; v2.84 Encore: sectors 33-50; v3.18 Encore II: 51-64; v3.56 Encore III: 65-78; v3.94 Encore IV: 79-92; v4.32 Encore V: 93-106
// Wires intboss01-16 as mid-wave mini-bosses; multi-tier air; 32 biomes; formations.
(function (g) {
  const BIOME_NAMES = [
    'Dust Prairie', 'Pine March', 'Rust Canyons', 'Night Moor',
    'Salt Flats', 'Volcanic Rim', 'Mist Fen', 'Neon Ruins',
    'Glass Dunes', 'Frozen Quay', 'Copper Steppe', 'Ash Orchard',
    'Tide Causeway', 'Obsidian Shelf', 'Saffron Bowl', 'Chrome Delta',
    'Bracken Gulf', 'Ivory Wastes', 'Thorn Coast', 'Mercury Basin',
    'Amber Ridges', 'Cobalt Trench', 'Jade Wetlands', 'Crimson Shelf',
    'Pearl Atoll', 'Iron Fen', 'Violet Taiga', 'Bronze Hollow',
    'Silver Isthmus', 'Onyx Promontory', 'Golden Ravine', 'Eclipse Reach',
    // v2.84 Encore frontier (sectors 33-50)
    'Catnip Jungle', 'Yarn Canyons', 'Litterbox Dunes', 'Scratchpost Forest',
    'Tuna Reef', 'Laser Dot Plains', 'Hairball Marsh', 'Cardboard Citadel',
    'Milk River Delta', 'Sunbeam Meadow', 'Nine Lives Necropolis', 'Whisker Glacier',
    'Purr Nebula Shores', 'Kibble Quarry', 'Feather Wand Heights', 'Moonlit Rooftops',
    'Catacomb Keep', 'Doghouse Frontier',
    // v3.18 Encore II frontier (sectors 51-64): the household strikes back
    'Sunflower Litter Fields', 'Bathroom Tile Flats', 'Yarn Weave Steppes', 'Vacuum Wastes',
    'Circuit Moss Lowlands', 'Garden Hose Bayou', 'Neon Plasma Bog', 'Stained Glass Basilica',
    'Tabby Stripe Dunes', 'Cosmic Litter Void', 'Cucumber Patch', 'Yarn Galaxy',
    'Purr Reactor Core', 'Kennel Capital',
    // v3.56 Encore III frontier (sectors 65-78): the Dog Star campaign
    'Fire Hydrant Belt', 'Squeaky Toy Nebula', 'Tennis Ball Moon', 'Leash Line Orbit',
    'Fetch Comet Trail', 'Bone Asteroid Field', 'Doggy Door Gate', 'Bark Pulsar',
    'Slobber Sea', 'Chew Toy Foundry', 'Dog Park Ringworld', 'Collar Constellation',
    'Sirius Kennelworks', 'The Dog Star',
    // v3.94 Encore IV frontier (sectors 79-92): the Wolf Moon campaign
    'Howling Rim', 'Moonfang Crater', 'Pack Den Nebula', 'Silver Collar Belt',
    'Lunar Kennel', 'Wolfsbane Fields', 'Eclipse Gate', 'Den Mother Station',
    'Full Moon Approach', 'Lupus Constellation', 'Fenrir Chains', 'Twilight Pack Run',
    'Moonhowl Citadel', 'The Wolf Moon',
    // v4.32 Encore V frontier (sectors 93-106): the Pound Singularity campaign
    'Event Kennel Horizon', 'Redshift Run', 'Spaghetti Leash Belt', 'Accretion Dog Bowl',
    'Hawking Kibble Drift', 'Tidal Tail Reach', 'Wormhole Doggy Door', 'Photon Fetch Ring',
    'Dark Pound Nebula', 'Ergosphere Kennels', 'Gravity Leash Lattice', 'Quasar Bark Jet',
    'Last Stable Orbit', 'The Pound Singularity',
  ];
  const LEGACY_SECTORS = 32;
  const ENCORE_SECTORS = 50;
  const ENCORE2_SECTORS = 64;
  const ENCORE3_SECTORS = 78;
  const ENCORE4_SECTORS = 92;
  const SECTOR_COUNT = BIOME_NAMES.length; // 106

  const TINTS = [
    0xC4A35A, 0x3D5C3A, 0x8B4513, 0x2A2A4A, 0xD0D0C0, 0x5A1A10, 0x4A6A5A, 0x3A1050,
    0xC8B89A, 0xA0C4D8, 0xB87333, 0x6B5B4A, 0x4A90A4, 0x1A1A1A, 0xE0B050, 0x708090,
    0x556B2F, 0xF5F0E0, 0x2E8B57, 0x696969, 0xCD853F, 0x0047AB, 0x228B22, 0x8B0000,
    0xF0EAD6, 0x4A5D4A, 0x4B0082, 0xCD7F32, 0xC0C0C0, 0x0A0A12, 0xDAA520, 0x1A0030,
    // v2.84: generated textures carry their own colour, so tints stay near-white
    0xE8FFE8, 0xFFE8F0, 0xFFF4E0, 0xF0E8DC, 0xE0F4FF, 0xFFE8E8, 0xE8F0DC, 0xF4ECDC,
    0xF8F8FF, 0xFFFBE0, 0xD8D0E8, 0xE8F8FF, 0xE8E0FF, 0xF0E8E0, 0xFFF0F8, 0xD0D8F0,
    0xE0D8D0, 0xF0E0D0,
    // v3.18 Encore II
    0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF,
    0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF,
    // v3.56 Encore III
    0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF,
    0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF,
    // v3.94 Encore IV
    0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF,
    0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF,
    // v4.32 Encore V
    0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF,
    0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF,
  ];

  // per-sector hazard codes: 0 none, 1 laser sweep, 2 meteor fall, 3 hairball mines (v2.84);
  // 4 sprinkler sweep, 5 vacuum vortex, 6 cucumber scare (v3.18 Encore II);
  // 7 fetch-ball ricochet, 8 bark rings, 9 Dog Star flares (v3.56 Encore III);
  // 10 howl waves, 11 lunar eclipse, 12 pack charge (v3.94 Encore IV);
  // 13 gravity well, 14 event horizon ring, 15 spaghetti stream (v4.32 Encore V)
  function hazardForSector(index) {
    const n = index >>> 0;
    if (n <= LEGACY_SECTORS) return 0;
    if (n <= ENCORE_SECTORS) return ((n - LEGACY_SECTORS - 1) % 3) + 1;
    if (n <= ENCORE2_SECTORS) return ((n - ENCORE_SECTORS - 1) % 3) + 4;
    if (n <= ENCORE3_SECTORS) return ((n - ENCORE2_SECTORS - 1) % 3) + 7;
    if (n <= ENCORE4_SECTORS) return ((n - ENCORE3_SECTORS - 1) % 3) + 10;
    return ((n - ENCORE4_SECTORS - 1) % 3) + 13;
  }

  function biomeIndex(wave) {
    return ((Math.max(1, wave >>> 0) - 1) % SECTOR_COUNT);
  }

  function biomeForWave(wave) {
    const i = biomeIndex(wave);
    return {
      index: i + 1,
      name: BIOME_NAMES[i],
      tint: TINTS[i],
      terrainKey: i < LEGACY_SECTORS ? 'terraintarget' + (i + 1) : 'cattierterrain' + (i + 1),
      airKey: 'air' + String((i % LEGACY_SECTORS) + 1).padStart(2, '0'),
      encore: i >= LEGACY_SECTORS,
      hazard: hazardForSector(i + 1),
      intBossKey: 'intboss' + String(((i % 16) + 1)).padStart(2, '0'),
      road: i % 2 === 0 ? 0x444444 : 0x554433,
      river: i % 3 === 0 ? 0x1E90FF : (i % 3 === 1 ? 0x2E5A88 : 0x00CED1),
      density: 0.85 + (i % 5) * 0.08,
    };
  }

  function pickAirTier(wave) {
    const w = wave >>> 0;
    const roll = Math.random();
    if (w >= 12 && roll < 0.10) return 'ace';
    if (w >= 7 && roll < 0.18) return 'elite';
    if (w >= 3 && roll < 0.38) return 'mid';
    return 'low';
  }

  function airAssetFor(scene, tier, wave) {
    const b = biomeForWave(wave);
    const E2 = g.CATTIER_ENCORE_II;
    if (E2 && E2.airKeyFor) { const k = E2.airKeyFor(scene, tier, wave, b.index); if (k) return k; }
    const idx = ((b.index - 1) % LEGACY_SECTORS) + 1; // air art exists for 01-32
    // prefer biome-matched air; fall back to random in range
    const pad = (n) => 'air' + String(n).padStart(2, '0');
    if (tier === 'ace') {
      // toughest ships: high index cluster
      const n = 24 + ((idx + wave) % 9); // air24-32
      return pad(Math.min(32, n));
    }
    if (tier === 'elite') {
      const n = 16 + ((idx + wave * 2) % 8);
      return pad(Math.min(32, n));
    }
    if (tier === 'mid') {
      const n = 8 + ((idx + wave) % 12);
      return pad(Math.min(32, n));
    }
    // low: prefer current biome air, with mix-ins
    if (Math.random() < 0.65) return pad(idx);
    return pad(1 + ((idx + Math.floor(Math.random() * 7)) % 32));
  }

  function hpForTier(tier, wave) {
    const w = Math.max(0, (wave >>> 0) - 1);
    const base = 5;
    if (tier === 'ace') return base + 12 + Math.floor(w * 0.8);
    if (tier === 'elite') return base + 6 + Math.floor(w * 0.5);
    if (tier === 'mid') return base + 3 + Math.floor(w * 0.35);
    return base + Math.floor(w * 0.15);
  }

  function scoreForTier(tier, wave, baseScore) {
    const b = baseScore || 10;
    const mult = tier === 'ace' ? 10 : tier === 'elite' ? 5 : tier === 'mid' ? 2.5 : 1;
    return Math.floor(b * mult * (1 + (wave - 1) * 0.08));
  }

  function velocityForTier(tier, wave) {
    const base = 200 + wave * 10;
    if (tier === 'ace') return base * 0.7;
    if (tier === 'elite') return base * 1.2;
    if (tier === 'mid') return base * 0.95;
    return base;
  }

  const FLIGHT = ['dive', 'zigzag', 'swoop', 'hover', 'sine', 'rush', 'spiral'];

  function flightForTier(tier, wave) {
    if (tier === 'ace') return Math.random() < 0.5 ? 'spiral' : 'hover';
    if (tier === 'elite') return Math.random() < 0.5 ? 'swoop' : 'zigzag';
    if (tier === 'mid') return FLIGHT[1 + (wave % (FLIGHT.length - 1))];
    return FLIGHT[Math.floor(Math.random() * FLIGHT.length)];
  }

  function formationForWave(wave) {
    if (wave < 2) return null;
    if (wave >= 12 && Math.random() < 0.2) return 'circle';
    if (wave >= 8 && Math.random() < 0.25) return 'diamond';
    if (wave >= 5 && Math.random() < 0.3) return 'vee';
    if (Math.random() < 0.35) return 'pair';
    if (Math.random() < 0.2) return 'line';
    return null;
  }

  function formationOffsets(kind) {
    switch (kind) {
      case 'pair': return [{ x: -36, y: 0 }, { x: 36, y: 0 }];
      case 'line': return [-80, -40, 0, 40, 80].map((x) => ({ x, y: 0 }));
      case 'vee': return [{ x: 0, y: 0 }, { x: -40, y: -28 }, { x: 40, y: -28 }, { x: -80, y: -56 }, { x: 80, y: -56 }];
      case 'diamond': return [{ x: 0, y: 0 }, { x: -45, y: -32 }, { x: 45, y: -32 }, { x: 0, y: -64 }];
      case 'circle': {
        const out = [];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          out.push({ x: Math.cos(a) * 60, y: Math.sin(a) * 40 - 20 });
        }
        return out;
      }
      default: return [{ x: 0, y: 0 }];
    }
  }

  function applyFlightPattern(scene, enemy, pattern, baseVy) {
    if (!enemy || !enemy.active) return;
    enemy.setData('flightPattern', pattern);
    enemy.setData('flightT0', scene.time.now);
    enemy.setData('baseVy', baseVy);
    enemy.setData('homeX', enemy.x);
    switch (pattern) {
      case 'dive': enemy.setVelocity(Phaser.Math.Between(-50, 50), baseVy * 1.4); break;
      case 'zigzag': enemy.setVelocity(130, baseVy * 0.85); enemy.setData('zigDir', 1); break;
      case 'swoop': enemy.setVelocity(0, baseVy * 0.75); break;
      case 'hover': enemy.setVelocity(0, baseVy * 0.55); break;
      case 'sine': enemy.setVelocity(0, baseVy); break;
      case 'rush': enemy.setVelocity(0, baseVy * 1.65); break;
      case 'spiral': enemy.setVelocity(80, baseVy * 0.6); break;
      default: enemy.setVelocity(0, baseVy);
    }
  }

  function tickFlight(scene, enemy, t) {
    if (!enemy || !enemy.active) return;
    const pattern = enemy.getData('flightPattern');
    if (!pattern) return;
    const baseVy = enemy.getData('baseVy') || 200;
    const homeX = enemy.getData('homeX') || enemy.x;
    const age = (t - (enemy.getData('flightT0') || t)) / 1000;
    const w = scene.sys.game.config.width;
    switch (pattern) {
      case 'zigzag':
        if (enemy.x < 40 || enemy.x > w - 40) enemy.setData('zigDir', -(enemy.getData('zigDir') || 1));
        enemy.setVelocityX(150 * (enemy.getData('zigDir') || 1));
        enemy.setVelocityY(baseVy * 0.85);
        break;
      case 'swoop':
        enemy.x = homeX + Math.sin(age * 2.4) * (100 + (scene.wave || 1) * 2);
        enemy.setVelocityY(baseVy * (0.5 + 0.3 * Math.sin(age)));
        break;
      case 'hover':
        if (enemy.y > scene.sys.game.config.height * 0.32 && !enemy.getData('hovered')) {
          enemy.setData('hovered', true);
          enemy.setVelocityY(15);
          scene.time.delayedCall(1100, () => { if (enemy.active) enemy.setVelocityY(baseVy * 1.15); });
        }
        enemy.x = homeX + Math.sin(age * 3.2) * 40;
        break;
      case 'sine':
        enemy.x = homeX + Math.sin(age * 3) * (55 + (scene.wave || 0) * 2);
        enemy.setVelocityY(baseVy);
        break;
      case 'spiral': {
        const r = 40 + age * 12;
        enemy.x = homeX + Math.cos(age * 3) * Math.min(r, 120);
        enemy.setVelocityY(baseVy * 0.65);
        break;
      }
      case 'rush':
        enemy.setVelocityY(baseVy * 1.65);
        break;
      default: break;
    }
  }

  function shouldSpawnIntBoss(wave, airDefeated, airToDefeat, already) {
    if (already) return false;
    if (wave < 2) return false;
    const thresh = Math.max(4, Math.floor(airToDefeat * 0.5));
    return airDefeated >= thresh;
  }

  function intBossKeyForWave(wave) {
    const E2 = g.CATTIER_ENCORE_II;
    if (E2 && E2.intBossKeyFor) { const k = E2.intBossKeyFor(wave, biomeIndex(wave) + 1); if (k) return k; }
    return 'intboss' + String((((wave >>> 0) - 1) % 16) + 1).padStart(2, '0');
  }

  function intBossStats(wave) {
    const w = wave >>> 0;
    return {
      health: 18 + w * 3,
      score: 2500 + w * 400,
      scale: 0.22 + Math.min(0.12, w * 0.004),
    };
  }

  function applyBiomeVisuals(scene, wave) {
    const b = biomeForWave(wave);
    const ENC = g.CATTIER_ENCORE;
    if (ENC && ENC.ensureTerrain) { try { ENC.ensureTerrain(scene, b); } catch (e) {} }
    if (scene.background1) {
      if (scene.textures && scene.textures.exists(b.terrainKey)) {
        try { scene.background1.setTexture(b.terrainKey); } catch (e) {}
      }
      if (scene.background1.setTint) scene.background1.setTint(b.tint);
    }
    // optional parallax layer tint
    if (scene.parallaxLayer && scene.parallaxLayer.setTint) {
      scene.parallaxLayer.setTint(b.tint);
    }
    scene.currentBiome = b;
    if (scene.biomeBanner) {
      try { scene.biomeBanner.destroy(); } catch (e) {}
    }
    if (scene.add) {
      scene.biomeBanner = scene.add.text(
        scene.sys.game.config.width / 2, 125,
        'SECTOR ' + b.index + ' — ' + b.name.toUpperCase(),
        { fontSize: '12px', fill: '#ffd700', fontFamily: "'Press Start 2P'", stroke: '#000', strokeThickness: 3 }
      ).setOrigin(0.5).setDepth(180).setAlpha(0);
      scene.tweens.add({
        targets: scene.biomeBanner, alpha: 1, y: 105, duration: 450, yoyo: true, hold: 1400,
        onComplete: () => { try { scene.biomeBanner.destroy(); scene.biomeBanner = null; } catch (e) {} }
      });
    }
    if (ENC && ENC.onSector) { try { ENC.onSector(scene, b, wave); } catch (e) {} }
    return b;
  }

  function terrainFeatureCounts(biome) {
    const d = (biome && biome.density) || 1;
    return {
      roads: Math.floor(14 * d + 5),
      rivers: Math.floor(5 * d + 2),
      grounds: Math.floor(18 * d + 8),
      roadColor: (biome && biome.road) || 0x444444,
      riverColor: (biome && biome.river) || 0x1E90FF,
    };
  }

  g.CATTIER_FRONTS = {
    VERSION: '4.32',
    BIOME_NAMES,
    SECTOR_COUNT,
    LEGACY_SECTORS,
    ENCORE_SECTORS,
    hazardForSector,
    biomeIndex,
    biomeForWave,
    pickAirTier,
    airAssetFor,
    hpForTier,
    scoreForTier,
    velocityForTier,
    flightForTier,
    formationForWave,
    formationOffsets,
    applyFlightPattern,
    tickFlight,
    shouldSpawnIntBoss,
    intBossKeyForWave,
    intBossStats,
    applyBiomeVisuals,
    terrainFeatureCounts,
  };
})(typeof window !== 'undefined' ? window : globalThis);
