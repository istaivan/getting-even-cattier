/* cattier_kernel.c — Cat Blaster II dual-path v2.50 Cattier Fronts */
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
