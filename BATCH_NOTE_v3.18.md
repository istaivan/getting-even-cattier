# Cat Blaster II / Getting Even Cattier! - v3.18 "Encore II"

**Prior:** 2.84 -> **3.18** (+0.34: levels, new enemies, ground targets, achievements, gamepad, Steam kit)

## Levels
- **14 new sectors 51-64**: 64 total, each with new scrolling terrain built on polyasset algorithmic stills
- **Hazards 4-6:** sprinkler sweeps, vacuum vortex, cucumber scares

## Enemies
- 12 new procedural air craft (low / mid / elite / ace tiers)
- 6 named minibosses (Hound Zeppelin and friends); they now hold position instead of being shoved off-screen
- 9 ground targets to strafe

## Play
- 36 achievements with toast + gallery; one hidden meta
- Gamepad (Standard layout); hints follow your last device
- Splash title fitted so the version number always shows

## Steam (machine half)
- Atomic file saves under %APPDATA% (Auto-Cloud ready), `npm run dist:steam`
- `steam/`: VDFs (AppID 0), Steam Input actions, store copy, content survey, EULA, privacy,
  achievements + 72 icons, 11 capsules, 9 gameplay screenshots
- `python tools/valve_check.py` -> OK. The partner-site half (AppID, trailer, review) is human.

## Build
- Smoke 20/20, fps 61, zero network requests; kernel parity OK; packaged-EXE probe
- Four zips + portable EXE via `python tools/release.py`
