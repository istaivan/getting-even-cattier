# How this was made - the polyglot layer (v3.56, extended in v3.94 and v4.32)

Getting Even Cattier! is a JavaScript Phaser game. Starting with v3.56, three of its
jobs were answered (four since v3.94, when Go joined; five since v4.32, when hand-written WAT joined) by other languages compiled to WebAssembly. The JavaScript twin of
each one stays in the game, so the game still plays if every Wasm module goes missing.

| Job | Language | Source | Wasm (built by polyitch) | JS twin |
|---|---|---|---|---|
| Sector rules: count, index, hazard, hazard interval, legion mix, miniboss variant, bonus-run cadence, pack size (v3.94), well pull (v4.32) | **C** (freestanding, no libc) | `tools/wasm/cattier_kernel.c` | `live/polyitch/pkg-clang/cattier_kernel.wasm` | `live/cattier-kernel.js` |
| Dog Star route chart on the Encore III sector card | **Zig** (wasm32-freestanding) | `zig/main.zig` | `live/polyitch/pkg-zig/zig_module.wasm` | `CATTIER_POLY.twins.chartTwin` |
| Ace pilot callsigns + K9 tags on boss WARNING banners; wolf pack-leader callsigns (v3.94) | **Rust** (wasm-bindgen) | `rust/src/lib.rs`, `Cargo.toml` | `live/polyitch/pkg-rust/` | `CATTIER_POLY.twins.callsignTwin`, `kennelTagTwin`, `wolfCallsignTwin` |
| Wolf Moon pack formations: slot offsets for vee, wedge, crescent, pincer, ring, echelon (v3.94) | **Go** (TinyGo, `-target wasm`) | `go/main.go`, `go/go.mod` | `live/polyitch/pkg-go/go_module.wasm` + `wasm_exec.js` | `CATTIER_POLY.twins.packTwin` |
| Pound Singularity gravity: well infall pull, infall-spiral slot offsets, sector well strength (v4.32) | **WAT** (hand-written WebAssembly text, wat2wasm `--enable-all`, no optimiser) | `wat/singularity.wat` | `live/polyitch/pkg-wat/singularity.wasm` (656 bytes) | `CATTIER_POLY.twins.wellTwin` |

## Boot sequence
1. `index.html` loads the classic scripts. Then `./polyitch/polyitch_glue.js` (a module) instantiates
   the Wasm modules and sets `window.polyitch`.
2. `live/CattierPolyglot.js` polls for up to 12 s and then **probes before adopting**:
   - C: 8 functions x sectors 0-160 = 1,288 comparisons (7 / 1,127 before v3.94); then `CATTIER_KERNEL` methods route to Wasm.
   - Zig: 5 seeds, full chart (stars + edges) compared.
   - Rust: 64 seeds of callsign + kennel tag (+ wolf callsign since v3.94).
   - Go: 6 kinds x pack sizes 1-12 x 4 seeds = 288 formations, compared slot by slot.
   - WAT (v4.32): `well_pull_x100` for sectors 0-160 arbitrated three ways (WAT == JS twin == C kernel),
     then 240 `infall` cases and 390 spiral slots. 791 probes.
   A single disagreement keeps that job on its JS twin, and the reason is recorded in `CATTIER_POLY.state`.
3. Pause -> **HOW THIS WAS MADE** shows which backend answered each job on this boot,
   plus live call tallies.

## Gates
- `node tools/kernel_parity.mjs`: the JS twin == the C kernel compiled natively (2,025 lines in v3.94; 2,451 in v4.32).
- `node tools/graft_audit.mjs`: every shipped `.wasm` compiled in Node and compared with its twin
  (v3.94: C 3,208, Zig 300, Rust 2,000, Go 8,640 probes; v4.32: C 3,609, Zig 300, Rust 2,000, Go 8,640, WAT 107,501). This runs in `tools/release.py`.
- `tools/smoke.mjs`: asserts `CATTIER_POLY.state` is `wasm` for all five jobs in the real page.
- `polyitch brag --path .`: exit 0, with TECHNIQUE citations in each source header.

## Rebuild
```
$g = (Get-Location).Path
& "D:\DPS Polyglot UE5 Tool\tools\polyitch.ps1" build --path $g --graft --graft-html "$g\live\index.html"
node tools/graft_audit.mjs
```
Keep `wasm-bindgen` in `Cargo.toml` pinned to the installed `wasm-bindgen` CLI version
(`=0.2.127` at the time of writing). A mismatch fails the Rust backend with a schema error.
The cargo cache `target/` is never packaged.
Go needs TinyGo on PATH (`D:\toolchains\tinygo`); polyitch copies TinyGo's `wasm_exec.js` next to
`go_module.wasm`, and the glue starts it with `new Go()` + `go.run`. In Node, load that `wasm_exec.js`
with `require` (it is CommonJS), as `tools/graft_audit.mjs` does.
WAT needs `wat2wasm` (wabt) on PATH. polyitch assembles `wat/*.wat` with `--enable-all` and never runs an
optimiser: the point of writing it by hand is that nothing may reassociate the i32 arithmetic the twins match.
