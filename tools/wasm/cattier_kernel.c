/* cattier_kernel.c — Cat Blaster II dual-path v2.50 Cattier Fronts; v2.84 Encore; v3.18 Encore II; v3.56 Encore III; v3.94 Encore IV; v4.32 Encore V */
/* POLYITCH-BRAG: remix - this file is not tooling: polyitch compiles it to
 * live/polyitch/pkg-clang/cattier_kernel.wasm, which the game adopts at boot.
 * TECHNIQUE: freestanding integer kernel - no libc, no floats, no allocation; every rule is a pure u32 -> u32 function, so the Wasm build is 1.6 KB and cannot drift from the JS twin through rounding.
 * TECHNIQUE: dual-path parity - live/cattier-kernel.js mirrors every export; tools/kernel_parity.mjs and tools/graft_audit.mjs compare them over sectors 0-400 before a release.
 * TECHNIQUE: adopt-after-probe - CattierPolyglot.js only swaps CATTIER_KERNEL onto this Wasm after 1,449 boot-time probes agree (9 functions x sectors 0-160 since v4.32); any disagreement leaves the twin in charge. */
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

/* v2.84 Encore frontier ? twins of live/cattier-kernel.js */
unsigned int cattier_sector_count(void) { return 106u; }
unsigned int cattier_sector_index(unsigned int wave) {
    if (wave == 0u) wave = 1u;
    return (wave - 1u) % 106u;
}
unsigned int cattier_hazard_code(unsigned int sector) {
    if (sector <= 32u) return 0u;
    if (sector <= 50u) return ((sector - 33u) % 3u) + 1u;
    if (sector <= 64u) return ((sector - 51u) % 3u) + 4u;
    if (sector <= 78u) return ((sector - 65u) % 3u) + 7u;
    if (sector <= 92u) return ((sector - 79u) % 3u) + 10u;
    return ((sector - 93u) % 3u) + 13u;
}
unsigned int cattier_hazard_interval_ms(unsigned int sector) {
    int v;
    if (sector <= 32u) return 0u;
    if (sector > 92u) {
        v = 4200 - (int)(sector - 93u) * 100;
        return v < 2200 ? 2200u : (unsigned int)v;
    }
    if (sector > 78u) {
        v = 4400 - (int)(sector - 79u) * 110;
        return v < 2300 ? 2300u : (unsigned int)v;
    }
    if (sector > 64u) {
        v = 4600 - (int)(sector - 65u) * 120;
        return v < 2400 ? 2400u : (unsigned int)v;
    }
    if (sector > 50u) {
        v = 5000 - (int)(sector - 51u) * 140;
        return v < 2600 ? 2600u : (unsigned int)v;
    }
    v = 5600 - (int)(sector - 33u) * 150;
    return v < 2400 ? 2400u : (unsigned int)v;
}
unsigned int cattier_combo_bonus(unsigned int combo, unsigned int wave) {
    if (wave == 0u) wave = 1u;
    if (combo < 3u) return 0u;
    if (combo > 20u) combo = 20u;
    return combo * combo * 5u * wave;
}
unsigned int cattier_bonus_run_due(unsigned int cleared) {
    return (cleared > 0u && cleared < 106u && cleared % 5u == 0u) ? 1u : 0u;
}
unsigned int cattier_treat_score(unsigned int wave, unsigned int golden) {
    return (100u + wave * 20u) * (golden ? 5u : 1u);
}

/* v3.18 Encore II */
unsigned int cattier_legion_mix_x100(unsigned int sector) {
    if (sector <= 32u) return 0u;
    if (sector <= 50u) return 15u;
    if (sector <= 64u) return 80u;
    if (sector <= 78u) return 85u;
    if (sector <= 92u) return 88u;
    return 91u;
}
unsigned int cattier_miniboss_variant(unsigned int sector) {
    if (sector <= 50u) return 0u;
    if (sector <= 64u) return ((sector - 51u) % 6u) + 1u;
    if (sector <= 78u) return ((sector - 65u) % 5u) + 7u;
    if (sector <= 92u) return ((sector - 79u) % 5u) + 12u;
    return ((sector - 93u) % 5u) + 17u;
}

/* v3.94 Encore IV: wolves per pack formation (0 before the Wolf Moon front) */
unsigned int cattier_pack_size(unsigned int sector) {
    unsigned int n;
    if (sector <= 78u) return 0u;
    n = 3u + (sector - 79u) / 3u;
    return n > 7u ? 7u : n;
}

/* v4.32 Encore V: Pound Singularity gravity, x100 px/s of pull toward the well */
unsigned int cattier_well_pull_x100(unsigned int sector) {
    unsigned int p;
    if (sector <= 92u) return 0u;
    p = 6000u + (sector - 93u) * 900u;
    return p > 16000u ? 16000u : p;
}
