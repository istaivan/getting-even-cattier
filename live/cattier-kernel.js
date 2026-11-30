// cattier-kernel.js — twin of tools/wasm/cattier_kernel.c (v2.50 Cattier Fronts; v2.84 Encore; v3.18 Encore II; v3.56 Encore III; v3.94 Encore IV; v4.32 Encore V)
window.CATTIER_KERNEL = {
  VERSION: '4.32',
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
  // v2.84 Encore frontier
  sector_count() { return 106; },
  sector_index(wave) { return ((Math.max(1, wave >>> 0) - 1) % 106); },
  hazard_code(sector) {
    const s = sector >>> 0;
    if (s <= 32) return 0;
    if (s <= 50) return ((s - 33) % 3) + 1;
    if (s <= 64) return ((s - 51) % 3) + 4;
    if (s <= 78) return ((s - 65) % 3) + 7;
    if (s <= 92) return ((s - 79) % 3) + 10;
    return ((s - 93) % 3) + 13;
  },
  hazard_interval_ms(sector) {
    const s = sector >>> 0;
    if (s <= 32) return 0;
    if (s > 92) { const z = 4200 - (s - 93) * 100; return z < 2200 ? 2200 : z; }
    if (s > 78) { const y = 4400 - (s - 79) * 110; return y < 2300 ? 2300 : y; }
    if (s > 64) { const x = 4600 - (s - 65) * 120; return x < 2400 ? 2400 : x; }
    if (s > 50) { const u = 5000 - (s - 51) * 140; return u < 2600 ? 2600 : u; }
    const v = 5600 - (s - 33) * 150;
    return v < 2400 ? 2400 : v;
  },
  combo_bonus(combo, wave) {
    let c = combo >>> 0;
    const w = Math.max(1, wave >>> 0);
    if (c < 3) return 0;
    if (c > 20) c = 20;
    return c * c * 5 * w;
  },
  bonus_run_due(cleared) {
    const c = cleared >>> 0;
    return (c > 0 && c < 106 && c % 5 === 0) ? 1 : 0;
  },
  // v3.18 Encore II: share of new household art in air waves, and miniboss variant
  legion_mix_x100(sector) {
    const s = sector >>> 0;
    if (s <= 32) return 0;
    if (s <= 50) return 15;
    if (s <= 64) return 80;
    if (s <= 78) return 85;
    if (s <= 92) return 88;
    return 91;
  },
  miniboss_variant(sector) {
    const s = sector >>> 0;
    if (s <= 50) return 0;
    if (s <= 64) return ((s - 51) % 6) + 1;
    if (s <= 78) return ((s - 65) % 5) + 7;
    if (s <= 92) return ((s - 79) % 5) + 12;
    return ((s - 93) % 5) + 17;
  },
  // v3.94 Encore IV: wolves per pack formation
  pack_size(sector) {
    const s = sector >>> 0;
    if (s <= 78) return 0;
    const n = 3 + Math.floor((s - 79) / 3);
    return n > 7 ? 7 : n;
  },
  // v4.32 Encore V: Pound Singularity gravity, x100 px/s of pull toward the well
  well_pull_x100(sector) {
    const s = sector >>> 0;
    if (s <= 92) return 0;
    const p = 6000 + (s - 93) * 900;
    return p > 16000 ? 16000 : p;
  },
  treat_score(wave, golden) { return (100 + (wave >>> 0) * 20) * ((golden >>> 0) ? 5 : 1); },
};
