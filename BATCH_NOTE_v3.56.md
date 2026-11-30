# Cat Blaster II / Getting Even Cattier! - v3.56 "Encore III: The Dog Star"

**Prior:** 3.18 -> **3.56** (+0.38 = +0.28 content + 0.10 first polyglot graft)

## Levels
- **14 new sectors 65-78**, 78 total: Fire Hydrant Belt, Squeaky Toy Nebula, Tennis Ball Moon,
  Leash Line Orbit, Fetch Comet Trail, Bone Asteroid Field, Doggy Door Gate, Bark Pulsar,
  Slobber Sea, Chew Toy Foundry, Dog Park Ringworld, Collar Constellation, Sirius Kennelworks,
  The Dog Star. Each has its own kaleidoscope terrain on a polyasset base.
- **Hazards 7-9:** fetch balls (shoot them for +150), bark rings (find the gap), Dog Star flares
  (warned beam columns).
- The dog-ship finale moves to sector 78.

## Enemies
- 10 space-dog craft (Squeaky Toy Saucer ... Corgi Comet). The Frisbee Fighter spins.
  Aces fly with a **callsign** computed in Rust (at most two shown at once, briefly).
- 5 named bosses: Fire Hydrant Fortress, Squeaky King, Ball Launcher Behemoth,
  Great Dane Destroyer, Sirius, the Dog Star. Each one is announced with a WARNING banner,
  its pilot's callsign and a K9 tag.
- 6 ground targets: hydrant, ball pit, frisbee pad, boneyard, ball launcher, Sirius Kennelworks.

## Look and sound
- Two parallax star fields plus a Dog Star that grows as you close in on sector 78. Warp streak
  on sector entry.
- Encore III sector card: a **route chart** of the 14 stars, drawn by Zig, with paw-print chase lights.
- SFX: squeak, bark, ricochet, flare, ring, warp. New "pulsar" ambience bed (sectors 72, 78).
  Music untouched.
- Pause menu gains **HOW THIS WAS MADE**: which language answered which job on this boot.

## Achievements
- 36 -> **48**: sectors 65/70/78, the Encore III legion and bosses, Sirius, a named ace,
  10 fetch balls, the three new hazards, and a no-hit Encore III sector.

## Polyglot (first graft - see docs/POLYGLOT.md)
- **C** sector kernel -> Wasm (1.6 KB). **Zig** route chart -> Wasm (0.9 KB).
  **Rust** callsigns + K9 tags -> Wasm via wasm-bindgen (14.7 KB). All three are built by polyitch
  into `live/polyitch/`.
- Every export has a JS twin. The game adopts a Wasm module only after boot-time probes agree,
  and otherwise plays on the twin.
- `tools/graft_audit.mjs`: C 2,807 + Zig 300 + Rust 2,000 probes agree. It is now a release gate.
- `polyitch brag`: exit 0. C, Zig and Rust each carry 3 TECHNIQUE citations.

## Steam
- 14 gameplay screenshots (5 new Encore III), refreshed capsules (Dog Star craft, no words),
  48 icon pairs, store copy for 78 sectors / 48 achievements. `valve_check` OK.

## Build
- Smoke OK in dev and from the extracted itch zip, fps 61, zero network requests; Wasm adopted for all three jobs; kernel parity 1,479 lines; graft audit OK; packaged-EXE probe.
- Four zips + portable EXE via `python tools/release.py`.
- Dropped as brag: polyasset `.tld`/`.qoi` copies of the Encore III bases (PNG only ships). The
  polyasset brag-board stays absent because no house formats ship.

## Tooling fixed upstream (polyitch)
- Summary no longer reports a failed backend as shipped.
- Graft no longer drops `polyitch/` from the script src when path case differs, and repairs a stale tag.
- Launcher survives native stderr under PowerShell 5.
- `POLYITCH-BRAG: remix` opt-in for shipped code under `tools/`.
