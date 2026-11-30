# ROADMAP - Getting Even Cattier! (Cat Blaster II)

<!-- LINECOUNT:START -->

## Line count - v4.32

*Regenerated every version by `tools/linecount.py`, in this spot. Never hand-edited.*

| Language | Lines | Files | What it is |
|---|---:|---:|---|
| **JavaScript** | 9,543 | 24 | the game (main.js), the Fronts, the Encore layer, the kernel twin, smoke + probe harnesses |
| **C99** | 180 | 5 | the sector kernel (tools/wasm/cattier_kernel.c), compiled to Wasm by polyitch and adopted in-game; parity-checked against cattier-kernel.js |
| **Zig** | 107 | 1 | the Dog Star route chart (zig/main.zig), Wasm, twin-checked by graft_audit |
| **Rust** | 72 | 1 | the ace callsigns, K9 tags and wolf callsigns (rust/src/lib.rs), Wasm via wasm-bindgen, twin-checked by graft_audit |
| **Go** | 107 | 1 | the Wolf Moon pack formations (go/main.go), TinyGo Wasm, twin-checked by graft_audit |
| **WAT** | 105 | 1 | the Pound Singularity infall spirals and gravity wells (wat/singularity.wat), hand-written WebAssembly text, twin-checked by graft_audit |
| **C++** | 13 | 2 | the UE5 module (ue5/Source) |
| **C#** | 55 | 3 | UnrealBuildTool rules |
| **Python** | 2,371 | 10 | packager, release recipe, offline vendoring, line count, Steam kit |
| **HTML** | 114 | 2 | the page shell |
| **Total code** | **12,667** | **50** | |
| Documentation (.md) | 922 | 17 | roadmap, batch notes, docs/ (_playbooks excluded) |

*Excluded: live/vendor (Phaser 3.70.0, WebFont loader, Rosebud helpers, fonts), _playbooks, UE5 Intermediate/Binaries.*

<!-- LINECOUNT:END -->

> Living document. Updated every beat with (a) what just shipped and (b) new
> deferred ideas. Sequel to *It's Time To Get Catty!*
> A game by Douglas P. Stoothoff / (c) 2026 Douglas P. Stoothoff.
> **Philosophy: ADDITIVE ONLY** - new systems are separate modules hooked into
> `live/main.js` through optional chaining; delete a module and the game still
> runs as the version before it. Playbooks: `_playbooks/` (start with
> `_playbooks/COPILOT_HANDBOOK.md`).

---

Related extra: · `POLYASSET_PLAYBOOK` (polyasset — extra file formats in the itch HTML zip)

## Release method (the Rider Of The Nine Planes method)

Every beat ships **four zips + a portable Windows EXE**, all kept forever:

| Artifact | What |
|---|---|
| `catblaster2-vX_YY-itch.zip` | playable, `index.html` at zip root - upload to itch as HTML |
| `catblaster2-vX_YY_FULL.zip` | playable at root + authored source (tools, docs, playbooks, desktop, ue5 source) |
| `catblaster2-vX_YY_ARCHIVE_FULL.zip` | the whole tree: FULL + art masters, prior source versions, store JPGs, screenshots |
| `catblaster2-vX_YY-win-unpacked.zip` | the Electron `win-unpacked/` folder (Steam-style depot) |
| `catblaster2-vX_YY-win64.exe` | portable EXE (also in `dist-desktop/` as `GettingEvenCattier-vX.YY.0-win64.exe`) |

One command: `python tools/release.py` - linecount -> offline gate -> kernel parity -> graft audit -> smoke ->
zips -> electron-builder -> EXE rename/copy -> win-unpacked zip -> EXE probe ->
sha256 receipt in `_out/release-vX_YY.sha256`. It refuses to overwrite any
existing artifact. Beats are regular and closely spaced.

**Version arithmetic:** each beat adds 0.01 x magnitude of the work.
v2.50 + 0.34 (Encore: 18 sectors, hazards, bonus run, generated art, synth audio,
pause menu, offline build, desktop wrap) = **v2.84**.
v2.84 + 0.34 (Encore II: 14 sectors +0.14, 12 craft / 6 minibosses / 9 ground targets +0.09,
3 hazards +0.03, 36 achievements +0.03, gamepad +0.01, atomic file saves +0.01,
SFX + polyasset stills +0.01, Steam kit +0.02) = **v3.18**.
v3.18 + 0.38 (Encore III: 14 sectors +0.14, 10 craft / 5 bosses / 6 ground targets +0.07,
3 hazards +0.03, 12 achievements + Steam refresh +0.01, SFX + pulsar bed +0.01,
sky / Dog Star / warp / route-chart card / boss banners +0.02; first polyglot graft:
C + Zig + Rust as in-game Wasm +0.06, adoption layer + twins + HOW THIS WAS MADE +0.02,
graft audit + brag gate + release gate +0.01, upstream polyitch fixes +0.01) = **v3.56**.
v3.56 + 0.38 (Encore IV: 14 sectors +0.14, 10 craft / 5 bosses / 6 ground targets +0.07,
3 hazards +0.03, moon / mist / moon-phase card +0.02, wolf SFX + lunar bed +0.01,
12 achievements + Steam refresh +0.01; Go pack formations + Rust wolf callsigns +0.06,
Go adoption + WOLF PACKS panel row +0.02, Go audit + brag +0.01, polyitch doctor fix +0.01) = **v3.94**.
v3.94 + 0.38 (Encore V: 14 sectors +0.14, 10 craft / 5 bosses / 6 ground targets +0.07,
3 hazards +0.03, black hole / accretion disk / redshift card +0.02, void SFX + accretion bed +0.01,
12 achievements + Steam refresh +0.01; hand-written WAT gravity + infall spirals + C `well_pull_x100` +0.06,
three-way arbitration + SINGULARITY GRAVITY panel row +0.02, WAT audit + brag +0.01,
upstream polyitch WAT build fix + polyasset need-run verdict fix +0.01) = **v4.32**.

---

## v2.84 - "Encore" (shipped)

- **Levels:** 18 new sectors 33-50 (Catnip Jungle ... Doghouse Frontier), 50 total,
  each with a runtime-painted terrain (`CattierEncoreArt.js`), a biome tint and
  its own hazard.
- **Hazards** (`CattierEncoreStages.js`): laser sweeps, meteor showers, hairball
  mines - all damage routed through the game's own `loseLife()`.
- **Catnip Bonus Run** every 5th sector cleared: collect treats, no enemies spawn.
- **Combo chains:** kills within 1.6 s chain; x3+ pays a kernel `combo_bonus` with a
  colour-cycling COMBO banner and a rising chime.
- **Visuals:** per-biome live weather (rain + lightning, snow, embers, sand,
  neon motes, stars, fireflies, bubbles, fog, leaves), night overlay, kill
  bursts (sparks, smoke, shards, shock ring, glow flash), screen shake,
  player-hit flash, boss glow, "SECTOR N SECURED!" card (kills / time / best
  combo), ENCORE FRONTIER hazard captions, splash "NEW IN v2.84" ticker.
  **G** cycles FX level (CLASSIC / LITE / FULL).
- **Audio** (`CattierEncoreAudio.js`): WebAudio-synthesised SFX layer and biome
  ambience beds routed through Phaser's master mute. **N** toggles ambience.
  Music tracks untouched.
- **Pause menu** (**P** / Esc): resume, FX level, ambience, quit to title.
- **Kernel twin:** `live/cattier-kernel.js` <-> `tools/wasm/cattier_kernel.c`,
  parity-checked (sector_count, sector_index, hazard_code, hazard_interval_ms,
  combo_bonus, bonus_run_due, treat_score).
- **Offline-complete:** every hotlinked asset (Phaser 3.70.0 from esm.sh, 140+
  Rosebud art/audio files, WebFont loader, Google Fonts, Rosebud helpers)
  vendored byte-identically by `tools/vendor_offline.py`, with sha256 provenance
  in `live/vendor/offline-manifest.json`. The smoke fails on any network request.
- **Desktop:** Electron wrap (`desktop/`), privileged `cat://` origin, single
  instance, F11 fullscreen, probe mode (`CAT_PROBE=1`).
- **Tooling:** muted Electron smoke (`tools/smoke.mjs`), wrap/EXE probe
  (`tools/probe_wrap.mjs`), Riders-style packager, release recipe, line count.
- Zip layout change: the playable is now at the zip ROOT in FULL too (v2.40/v2.50
  FULL nested it under `live/`).

## v3.18 - "Encore II" (shipped)

- **Levels:** 14 new sectors 51-64 (`CattierEncoreII.js`), 64 total. Each sector has its own
  scrolling terrain built on a DPS Polyasset algorithmic still (voronoi, plasma,
  automata, phyllotaxis, clifford, harmonic, silk, starfield), so 11 new terrain bases
  ship in `live/assets/polyasset/`. The kernel twin and parity harness were extended to 64.
- **New enemy roster:** 12 procedural Encore II air craft, organised in low, mid, elite and ace tiers.
  - **6 named minibosses**, including the Hound Zeppelin.
  - **9 ground targets**: kennels, dog palace, vet clinic, greenhouse, mousetrap battery and more.
  - The dog-ship finale is now keyed to `SECTOR_COUNT`, not a hardcoded 50.
- **Hazards 4-6:** sprinkler sweeps, vacuum vortex, cucumber scares.
- **Achievements (36):** `CattierAchievements.js` covers clears, combos, no-hit, power-ups, hazards,
  the full legion, the gamepad and a hidden meta achievement, with a toast and gallery screen.
- **Gamepad:** `CattierPad.js` maps the Standard layout onto the game's own keys, and the
  on-screen hints follow the last device used.
- **Audio/visual:** new SFX voices and a splash title fitted so the version always shows.
- **Steam-ready (machine half):**
  - Atomic file saves (tmp + fsync + rename + `.bak`, in `%APPDATA%\Getting Even Cattier!\saves`).
  - `npm run dist:steam`.
  - `steam/` kit: VDFs with AppID 0, Steam Input `actions.vdf`, store copy, content survey with the
    AI disclosure, EULA, privacy, achievements table plus 72 icons, 11 capsules (the hero has no words),
    and 9 gameplay screenshots captured at 1920x1080 by `tools/steam_shots.cjs`.
  - `python tools/valve_check.py` gates the tree half.
- **Fix:** minibosses were knocked off-screen by bullet colliders. They are now immovable and
  settle into view.

## v3.56 - "Encore III: The Dog Star" (shipped)

- **Levels:** 14 new sectors 65-78 (`CattierEncoreIII.js`), 78 total. They run from the Fire Hydrant Belt
  to The Dog Star, on a fourth front. Each has a kaleidoscope terrain on a polyasset base. The kernel
  twin and the parity harness are extended to 78, and the dog-ship finale moves to sector 78.
- **New enemies:** 10 space-dog craft (Squeaky Toy Saucer ... Corgi Comet).
  - **5 named bosses** (Fire Hydrant Fortress ... Sirius, the Dog Star), each with a WARNING banner.
  - **6 ground targets**, up to Sirius Kennelworks.
- **Hazards 7-9:** fetch-ball ricochets (shootable, +150), bark rings (fly the gap), Dog Star flares.
- **Visuals:** two parallax star fields and a Dog Star that grows toward sector 78; a warp streak on
  entry; the Encore III sector card draws a route chart of the 14 stars.
- **Audio:** squeak, bark, ricochet, flare, ring, warp, and a pulsar ambience bed. Music untouched.
- **Achievements:** 36 -> 48.
- **Polyglot graft (first):** see `docs/POLYGLOT.md`.
  - C sector kernel, Zig route chart and Rust ace callsigns / K9 tags run in-game as Wasm, built
    by `polyitch build --graft` into `live/polyitch/`.
  - Every export keeps a JS twin. `CattierPolyglot.js` probes each module at boot and adopts it
    only on full agreement.
  - Pause -> HOW THIS WAS MADE shows which language answered each job.
  - `tools/graft_audit.mjs` (C 2,807 / Zig 300 / Rust 2,000 probes) is now a release gate.
  - `polyitch brag`: exit 0, with 3 TECHNIQUE citations each for C, Zig and Rust.
- **Steam refresh:** 14 screenshots, new capsules and key art, 48 icon pairs, and updated store copy and
  survey. `valve_check` OK.
- **Fix:** ace callsign labels could pile into a strip. Now at most 2 show at once, and they fade out
  after about 4 s.
- **Upstream polyitch fixes** (field notes in the playbooks):
  - The summary no longer reports a failed backend as shipped.
  - The graft keeps `polyitch/` in the glue src when path case differs, and repairs stale tags.
  - The PS5 launcher survives native stderr.
  - New `POLYITCH-BRAG: remix` opt-in.

## v3.94 - "Encore IV: The Wolf Moon" (shipped)

**Arithmetic:** 3.56 -> 3.94 (+0.38).
- Content +0.28: sectors 0.14, craft/bosses/ground 0.07, hazards 0.03, visuals 0.02, audio 0.01,
  achievements + Steam 0.01.
- Polyglot +0.10: Go pack formations + Rust wolf callsigns 0.06, adoption + panel 0.02,
  audit + brag 0.01, upstream polyitch doctor fix 0.01.

- **Levels:** 14 new sectors 79-92 (`CattierEncoreIV.js`), 92 total, from the Howling Rim to The Wolf
  Moon. Each has its own terrain on a polyasset base. The kernel (JS twin and C) gains `pack_size` and
  runs to 92. Parity holds.
- **Wolf packs:** from sector 79, 60% of waves fly a true pack formation (vee, wedge, crescent, pincer,
  ring or echelon) whose slot offsets come from **Go** (TinyGo -> Wasm). Each pack leader carries a
  callsign from **Rust** (`wolf_callsign`).
- **New enemies:** 10 wolf craft (Moonpup Scout ... Greymane Phantom).
  - **5 named bosses** (Moonfang Prowler, Den Mother with homing pups, Alpha Howler, Chain Breaker,
    Fenrir, the Wolf Moon).
  - **6 ground targets**, from the den up to the observatory.
- **Hazards 10-12:**
  - Howl waves: a sine front with one gap to fly through.
  - Lunar eclipse: darkness with a spotlight around the pilot, plus falling shards.
  - Pack charges: a warned lane, then shootable runners worth +120.
- **Visuals:** a moon that grows sector by sector, drifting mist, and a sector card with a 14-phase
  moon strip and a live pack-formation preview.
- **Audio:**
  - SFX: howl, growl, eclipse, stampede, moonchime, chain.
  - A new "lunar" ambience bed.
  - Music untouched.
- **Achievements:** 48 -> 60.
- **Polyglot:**
  - Go joins C, Zig and Rust. Four languages now answer real jobs in the itch zip.
  - `graft_audit` covers the probes: C 3,208, Zig 300, Rust 2,000, Go 8,640.
  - The panel in Pause -> HOW THIS WAS MADE gains a WOLF PACKS row.
- **Steam refresh:**
  - 18 screenshots, 4 of them Wolf Moon.
  - Capsules now include wolf craft.
  - 60 icon pairs.
  - Copy updated for 92 sectors and 60 achievements.
  - `valve_check` OK.
- **Upstream polyitch fix:** `doctor` no longer reports a wasm-bindgen `_bg.wasm` as "never fetched"
  when the glue imports the pkg `.js` that fetches it. A unit test covers this.

## v4.32 - "Encore V: The Pound Singularity" (shipped)

**Arithmetic:** 3.94 -> 4.32 (+0.38).
- Content +0.28: sectors 0.14, craft/bosses/ground 0.07, hazards 0.03, visuals 0.02, audio 0.01,
  achievements + Steam 0.01.
- Polyglot +0.10: hand-written WAT + C `well_pull_x100` 0.06, arbitration + panel 0.02,
  audit + brag 0.01, upstream polyitch WAT fix + polyasset bank verdict fix 0.01.

- **Levels:** 14 new sectors 93-106 (`CattierEncoreV.js`), 106 total, from the Event Kennel Horizon
  to The Pound Singularity, a black-hole dog pound. Each has its own terrain on a polyasset base.
  The kernel (JS twin and C) gains `well_pull_x100` and runs to 106. Parity holds.
- **Infall spirals:** from sector 93, about 45% of later waves fall in along a spiral whose slots
  come from **hand-written WebAssembly text** (`wat/singularity.wat`, assembled by wat2wasm, never
  optimised).
- **New enemies:** 10 void craft (Pound Pup Probe ... Event Horizon Husky).
  - **5 named bosses:** The Dogcatcher (nets), Accretion Bowl (disk), Spaghetti Dachshund (noodles),
    Quasar Barker (jets), and The Pound Singularity, which orbits and collapses and drops gravity wells.
  - **6 ground targets**, from the kennel pod up to the collider.
- **Hazards 13-15:**
  - Gravity wells: they pull the pilot with WAT-computed infall, and touching the core hurts.
  - Event horizons: a shrinking ring with one rotating gap.
  - Spaghetti streams: debris on Bezier paths that you can shoot.
- **Visuals:** a black hole with an additive accretion disk and lensing streaks in the sky. The
  sector card adds redshift dots, a live spiral preview and the well pull.
- **Audio:**
  - SFX: rumble, horizon, spaghetti, hawking, redshift, slurp.
  - A new "void" accretion bed.
  - Music untouched.
- **Achievements:** 60 -> 72.
- **Polyglot:**
  - WAT joins C, Zig, Rust and Go. Five languages now answer real jobs in the itch zip.
  - The well pull is three-way arbitrated: WAT, the JS twin and the C kernel must agree.
  - `graft_audit` probes: C 3,609, Zig 300, Rust 2,000, Go 8,640, WAT 107,501.
  - `polyitch brag`: every language is "minimal". WAT enters at 105 lines with 4 TECHNIQUE citations.
  - The panel in Pause -> HOW THIS WAS MADE gains a SINGULARITY GRAVITY row.
- **Steam refresh:**
  - 23 screenshots, 5 of them Encore V.
  - Capsules export the cg5 craft and the black hole.
  - 72 icon pairs.
  - Copy updated for 106 sectors and 72 achievements (short description 284/300).
  - `valve_check` OK.
- **Upstream fixes:**
  - polyitch `backend/wat.rs`: `build()` now reads the same directory `detect()` claimed.
  - polyasset `bank`: "no family earned a group" is now reported as a "the shelf won" verdict, not a traceback.

## Next beats (planned, small and close together)

- **v2.8x Sound beat:** per-biome synth stingers on sector clear; boss-warning siren;
  treat-collect arpeggio pitch rising with streak.
- **v2.8x Art beat:** parallax cloud layer per biome; animated title card borders;
  damage-state cracks on interim bosses.
- ~~v2.9x Levels beat: sectors 51-60~~ - delivered as 51-64 in v3.18.
- **v3.6x Feel beat:** remappable keys; high-score table (top 10, local). (Gamepad delivered in v3.18.)
- ~~Consider a Go module~~ - delivered as the Wolf Moon pack formations in v3.94.
- **v3.6x Polyglot beat:** move bonus-run treat layout to Zig and the combo-banner text to Rust,
  with JS twins as before. Consider a Go or C++ module only if it answers a real job.
- **v3.6x Steam bridge:** once a real AppID exists, add steamworks.js and forward
  `CATTIER_ACH.unlock` to Steam; make the gameplay trailer (a human task).

## Deferred / honest notes

- Polyasset was used in v3.18 and v3.56 as an asset assist (terrain stills only). No house formats ship,
  so there is no polyasset brag-board block (the inventory is empty). v4.32 ran two need runs (`bank`, `convert --why need --best`) on the 53 bases: the shelf won both.
- The game was first polyglotted in v3.56 (C, Zig, Rust as Wasm); Go joined in v3.94 and hand-written WAT in v4.32. The C# and C++ rows in the brag come
  from the existing UE5 port source, not the web build.
- UE5 port: `ue5/` carries the module source; UBT was not run for web beats.
- The shared root `POLYGLOT_ITCH_PLAYBOOK.md` in `D:\dps phaser projects\` has
  field-note sections newer than the Castle of Fortune copy carried in `_playbooks/`;
  reconcile when the author chooses.
