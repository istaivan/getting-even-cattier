# Cat Blaster II / Getting Even Cattier! - v2.84 "Encore"

**Prior:** 2.50 -> **2.84** (+0.34: levels, audio, visuals, offline build, desktop wrap)

## Levels
- **18 new sectors 33-50** (Catnip Jungle ... Doghouse Frontier) - 50 total
- Each Encore sector: runtime-painted terrain, biome weather, its own hazard
- **Hazards:** laser sweeps, meteor showers, hairball mines (through the game's `loseLife()`)
- **Catnip Bonus Run** after every 5th sector cleared - collect treats, no enemies

## Visuals
- Weather per biome: rain + lightning, snow, embers, sand, neon motes, stars,
  fireflies, bubbles, fog, leaves; night overlay
- Kill bursts (sparks, smoke, shards, shock ring, glow), screen shake, hit flash, boss glow
- "SECTOR N SECURED!" card, COMBO banner, splash ticker
- **G** = FX level (CLASSIC / LITE / FULL)

## Audio
- WebAudio-synthesised SFX layer + biome ambience beds, through Phaser's master mute
- **N** = ambience on/off. Music tracks untouched.

## Play
- **P / Esc** pause menu: resume, FX, ambience, quit to title
- Combo chains pay a score bonus (kernel twin `combo_bonus`)

## Build
- Offline-complete: every hotlink vendored byte-identically (`tools/vendor_offline.py`,
  sha256 manifest `live/vendor/offline-manifest.json`); smoke fails on any network request
- Desktop EXE (Electron, `cat://` origin), `tools/release.py` for the whole beat
- Kernel twin JS <-> C parity: sector_count, sector_index, hazard_code,
  hazard_interval_ms, combo_bonus, bonus_run_due, treat_score

## Ship
`catblaster2-v2_84-itch.zip` / `_FULL.zip` / `_ARCHIVE_FULL.zip` / `-win-unpacked.zip` / `-win64.exe`

A game by Douglas P. Stoothoff / (c) 2026 Douglas P. Stoothoff
