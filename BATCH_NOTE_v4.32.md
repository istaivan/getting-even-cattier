# Cat Blaster II / Getting Even Cattier! - v4.32 "Encore V: The Pound Singularity"

**Prior:** 3.94 -> **4.32** (+0.38: +0.28 content, +0.10 polyglot - hand-written WAT joins the graft)

## Levels
- **14 new sectors 93-106**, for 106 in total: Event Kennel Horizon, Redshift Run, Spaghetti Leash Belt,
  Accretion Dog Bowl, Hawking Kibble Drift, Tidal Tail Reach, Wormhole Doggy Door, Photon Fetch Ring,
  Dark Pound Nebula, Ergosphere Kennels, Gravity Leash Lattice, Quasar Bark Jet, Last Stable Orbit
  and The Pound Singularity.
  - Each sector has its own painted terrain on a polyasset base.
- **Hazards 13-15:**
  - Gravity wells: they pull the pilot with WAT-computed infall, and the core hurts.
  - Event horizons: a shrinking ring with one rotating gap.
  - Spaghetti streams: debris on Bezier paths that you can shoot.
- The finale is now at sector 106.

## Infall spirals (WAT)
- From sector 93, about 45% of later waves fall in along a **spiral**. Its slot offsets come from
  **hand-written WebAssembly text** (`wat/singularity.wat`, assembled by wat2wasm, never optimised).
- The same module answers the gravity-well pull (`infall`) and the per-sector well strength
  (`well_pull_x100`), which is arbitrated three ways: WAT, the JS twin and the C kernel.

## Enemies
- 10 void craft: Pound Pup Probe, Kibble Comet, Tag Drone (it spins), Collapsar Corgi, Redshift Racer,
  Tidal Terrier, Ergosphere Bulldog, Lensing Lurcher, Hawking Hound and Event Horizon Husky.
- 5 named bosses:
  - The Dogcatcher (nets)
  - Accretion Bowl (disk volleys)
  - Spaghetti Dachshund (noodles)
  - Quasar Barker (jets)
  - The Pound Singularity, which orbits and then collapses, dropping gravity wells
- 6 ground targets: kennel pod, beacon, lens, bowl, pound and collider.

## Look and sound
- A black hole with an additive accretion disk and lensing streaks in the sky.
- The Encore V sector card shows redshift dots, a live spiral preview, the well pull in px/s, and
  "FLOWN BY WAT WASM".
- New SFX: rumble, horizon, spaghetti, hawking, redshift and slurp.
- New "void" accretion ambience bed. Music untouched.
- The panel in Pause -> HOW THIS WAS MADE gains a **SINGULARITY GRAVITY: WAT** row.

## Achievements
- 60 -> **72**:
  - Sectors 93, 99 and 106.
  - The Encore V legion and bosses, and the Singularity itself.
  - 50 spiral strays and 25 debris shots.
  - The three new hazards.
  - A no-hit Encore V sector.

## Polyglot (see docs/POLYGLOT.md)
- **WAT** -> `live/polyitch/pkg-wat/singularity.wasm` (656 bytes). Its twin is `wellTwin` in
  `CattierPolyglot.js`.
  - Boot adoption runs 791 probes (161 three-way, 240 infall, 390 spiral slots).
- **C** kernel gains `well_pull_x100`. Kernel parity: 2,451 lines.
- `tools/graft_audit.mjs` probes: C 3,609 + Zig 300 + Rust 2,000 + Go 8,640 + **WAT 107,501**, all agreeing.
- `polyitch brag`: every language is "minimal". WAT enters at 105 lines with 4 TECHNIQUE citations.
- Upstream polyitch fix: `backend/wat.rs` `build()` now reads the same directory that `detect()` claimed.

## Polyasset need runs (two, both honest)
- Run 1, `bank` (SLD sprite ledger): no family earned a group, because the bases are full-colour. **The shelf won.**
  Upstream fix: `bank` now prints that verdict instead of a traceback.
- Run 2, `convert --why need --best` on the 53 bases: 13 house files were smaller than their PNG, saving
  6.9 KB in total. But the PNG twin and a decoder would ship too, so the net is a loss. **The shelf won.**
  - The receipt is in `build/polyasset_need_v432/`. Nothing entered `live/`.

## Steam
- 23 gameplay screenshots. 5 are new Encore V shots: a gravity well, a named Accretion Bowl, spaghetti
  streams, an event horizon, and The Pound Singularity.
- Capsules export the cg5 craft and the black hole.
- 72 icon pairs.
- Store copy updated for 106 sectors and 72 achievements. Content survey covers the WAT module.
- `valve_check` OK.

## Build
- Smoke OK in dev (the watchdog was raised to 360 s for the longer tour). WAT gravity is adopted as Wasm.
- Kernel parity holds, and the graft audit is OK.
- Four zips + portable EXE via `python tools/release.py`.
