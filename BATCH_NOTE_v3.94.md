# Cat Blaster II / Getting Even Cattier! - v3.94 "Encore IV: The Wolf Moon"

**Prior:** 3.56 -> **3.94** (+0.38: +0.28 content, +0.10 polyglot - Go joins the graft)

## Levels
- **14 new sectors 79-92**, for 92 in total: Howling Rim, Moonfang Crater, Pack Den Nebula,
  Silver Collar Belt, Lunar Kennel, Wolfsbane Fields, Eclipse Gate, Den Mother Station,
  Full Moon Approach, Lupus Constellation, Fenrir Chains, Twilight Pack Run, Moonhowl Citadel
  and The Wolf Moon.
  - Each sector has its own painted terrain on a polyasset base.
- **Hazards 10-12:**
  - Howl waves: a sine front with one gap.
  - Lunar eclipse: everything goes dark except a spotlight on the pilot, and moon shards fall.
  - Pack charges: a warned lane, then shootable runners worth +120 each.
- The dog-ship finale moves to sector 92.

## Wolf packs (Go + Rust)
- From sector 79, most waves arrive as a **pack** in one of six formations: vee, wedge, crescent,
  pincer, ring or echelon.
  - The slot offsets are computed by **Go** (TinyGo -> Wasm).
  - The pack size comes from the kernel's new `pack_size`.
- Each pack leader flies under a **wolf callsign** computed in **Rust**, for example
  "ALPHA SHADOW-2" or "HOWLER LUPA-9".

## Enemies
- 10 wolf craft: Moonpup Scout, Howler Drone, Silver Paw Skiff, Fang Gunship, Crescent Cutter
  (it spins), Wolfsbane Bomber, Eclipse Interceptor, Direwolf Dreadnought, Lunar Alpha and
  Greymane Phantom.
- 5 named bosses: Moonfang Prowler, Den Mother (who launches homing pups), Alpha Howler,
  Chain Breaker, and Fenrir, the Wolf Moon.
- 6 ground targets: den, totem, moonwell, trap, kennel fort and observatory.

## Look and sound
- A moon rises and grows sector by sector over drifting mist.
- The Encore IV sector card shows a 14-phase moon strip with a paw cursor, plus a live preview of
  the pack formation and the language that flew it.
- New SFX: howl, growl, eclipse, stampede, moonchime and chain.
- New "lunar" ambience bed. Music untouched.
- The panel in Pause -> HOW THIS WAS MADE gains a **WOLF PACKS: Go** row.

## Achievements
- 48 -> **60**:
  - Sectors 79, 85 and 92.
  - The Encore IV legion and bosses, and Fenrir himself.
  - A named pack wolf, and 50 pack wolves.
  - The three new hazards.
  - A no-hit Encore IV sector.

## Polyglot (see docs/POLYGLOT.md)
- **Go** pack formations -> TinyGo Wasm (101 KB with `wasm_exec.js`). Its twin is `packTwin` in
  `CattierPolyglot.js`.
  - Boot adoption runs 6 kinds x 12 sizes x 4 seeds = 288 probes.
- **Rust** gains `wolf_callsign`, and `callsign_version` is now 394.
- **C** kernel gains `pack_size`. 8 functions x sectors 0-160 = 1,288 boot probes.
- `tools/graft_audit.mjs` probes: C 3,208 + Zig 300 + Rust 2,000 + **Go 8,640**, all agreeing.
- `polyitch brag`: exit 0. C, Go, Rust and Zig each carry 3 TECHNIQUE citations.

## Steam
- 18 gameplay screenshots. 4 are new Wolf Moon shots: Howling Rim, a pack charge, a named Alpha
  Howler and Fenrir.
- Capsules now include wolf craft and the Kennel Fort.
- 60 icon pairs.
- Store copy updated for 92 sectors and 60 achievements. Content survey covers the Go module.
- `valve_check` OK.

## Build
- Smoke OK in dev and from the extracted itch zip (fps 61, zero network requests). Wasm is adopted
  for all four jobs.
- Kernel parity holds, and the graft audit is OK.
- Four zips + portable EXE via `python tools/release.py`.
- Polyasset `.tld` for the Fenrir Chains base (`pa_ledger_89.tld`) was dropped; PNG only ships.
  The polyasset brag-board stays absent because no house formats ship.

## Tooling fixed upstream (polyitch)
- `doctor` honesty notes flagged `pkg-rust/cattier_callsigns_bg.wasm` as "never fetched". That was
  a false positive: wasm-bindgen's pkg `.js` fetches it, and the glue imports that `.js`.
  - `check.rs` now counts a wasm as fetched when a glue-imported pkg `.js` names it.
  - Covered by the test `bindgen_bg_wasm_fetched_via_pkg_js_is_not_flagged`.
