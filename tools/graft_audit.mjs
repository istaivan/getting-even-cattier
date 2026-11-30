// graft_audit.mjs - Getting Even Cattier! v4.32 polyglot graft audit (Node, no browser).
//   node tools/graft_audit.mjs [liveDir]
// For every Wasm module polyitch shipped into live/polyitch/: compile it, list its exports,
// check the glue references it, and prove it answers EXACTLY like its JS twin in
// CattierPolyglot.js / cattier-kernel.js. Exit 0 only if every language agrees.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE = path.resolve(ROOT, process.argv[2] || 'live');
const PI = path.join(LIVE, 'polyitch');
const problems = [];
const ok = (c, m) => { if (!c) problems.push(m); };

const ctx = { console: { log() {} } };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['cattier-kernel.js', 'CattierPolyglot.js']) vm.runInContext(fs.readFileSync(path.join(LIVE, f), 'utf8'), ctx, { filename: f });
const K = ctx.CATTIER_KERNEL, T = ctx.CATTIER_POLY.twins;
ok(K && T, 'twins not loaded');

const glue = fs.readFileSync(path.join(PI, 'polyitch_glue.js'), 'utf8');
const html = fs.readFileSync(path.join(LIVE, 'index.html'), 'utf8');
ok(/polyitch\/polyitch_glue\.js/.test(html), 'index.html does not load polyitch_glue.js');
const report = {};

async function raw(rel) {
  ok(glue.includes(rel), `glue does not reference ${rel}`);
  const buf = fs.readFileSync(path.join(PI, rel));
  const mod = await WebAssembly.compile(buf);
  const imports = {};
  for (const i of WebAssembly.Module.imports(mod)) (imports[i.module] ||= {})[i.name] = i.kind === 'function' ? () => 0 : new WebAssembly.Memory({ initial: 1 });
  const inst = await WebAssembly.instantiate(mod, imports);
  report[rel] = { bytes: buf.length, exports: WebAssembly.Module.exports(mod).map(e => e.name).filter(n => !n.startsWith('__')).length };
  return inst.exports;
}

// C (clang) - sector kernel, 9 functions x sectors 0..400
const KFN = ['sector_count', 'sector_index', 'hazard_code', 'hazard_interval_ms', 'legion_mix_x100', 'miniboss_variant', 'bonus_run_due', 'pack_size', 'well_pull_x100'];
const c = await raw('pkg-clang/cattier_kernel.wasm');
let cProbes = 0;
for (let s = 0; s <= 400; s++) for (const f of KFN) {
  cProbes++;
  const a = c['cattier_' + f](s) >>> 0, b = K[f](s) >>> 0;
  if (a !== b) { problems.push(`C ${f}(${s}) wasm=${a} twin=${b}`); break; }
}
report.c = { probes: cProbes, sectors: c.cattier_sector_count() };

// Zig - Dog Star route chart, 300 seeds
const z = await raw('pkg-zig/zig_module.wasm');
let zProbes = 0;
for (let i = 0; i < 300; i++) {
  const seed = (i * 2654435761) >>> 0;
  const ne = z.chart_build(seed) >>> 0, n = z.chart_count() >>> 0, stars = [], edges = [];
  for (let k = 0; k < n; k++) stars.push({ x: z.chart_x(k) | 0, y: z.chart_y(k) | 0, mag: z.chart_mag(k) >>> 0 });
  for (let k = 0; k < ne; k++) edges.push([z.chart_edge_a(k) >>> 0, z.chart_edge_b(k) >>> 0]);
  zProbes++;
  if (JSON.stringify({ stars, edges }) !== JSON.stringify(T.chartTwin(seed))) { problems.push(`Zig chart(${seed}) disagrees with twin`); break; }
}
report.zig = { probes: zProbes };

// Rust (wasm-bindgen) - callsigns + kennel tags, 2000 seeds
const rel = 'pkg-rust/cattier_callsigns.js';
ok(glue.includes('./' + rel), `glue does not reference ${rel}`);
const rs = await import(pathToFileURL(path.join(PI, rel)).href);
await rs.default({ module_or_path: fs.readFileSync(path.join(PI, 'pkg-rust', 'cattier_callsigns_bg.wasm')) });
report['pkg-rust/cattier_callsigns_bg.wasm'] = { bytes: fs.statSync(path.join(PI, 'pkg-rust', 'cattier_callsigns_bg.wasm')).size };
let rProbes = 0;
ok(rs.callsign_version() === 394, `rust callsign_version ${rs.callsign_version()} != 394`);
for (let i = 0; i < 2000; i++) {
  const seed = (i * 2654435761) >>> 0;
  rProbes++;
  if (rs.callsign(seed) !== T.callsignTwin(seed)) { problems.push(`Rust callsign(${seed}) "${rs.callsign(seed)}" != twin "${T.callsignTwin(seed)}"`); break; }
  if (rs.wolf_callsign(seed) !== T.wolfCallsignTwin(seed)) { problems.push(`Rust wolf_callsign(${seed}) "${rs.wolf_callsign(seed)}" != twin "${T.wolfCallsignTwin(seed)}"`); break; }
  if (rs.kennel_tag(i) !== T.kennelTagTwin(i)) { problems.push(`Rust kennel_tag(${i}) "${rs.kennel_tag(i)}" != twin "${T.kennelTagTwin(i)}"`); break; }
}
report.rust = { probes: rProbes, sample: [rs.callsign(65), rs.kennel_tag(78), rs.wolf_callsign(92)] };

// Go (TinyGo) - Wolf Moon pack formations, 6 kinds x n 1..12 x 120 seeds
ok(glue.includes('pkg-go/go_module.wasm'), 'glue does not reference pkg-go/go_module.wasm');
// wasm_exec.js expects a real global with require/crypto; run it in this Node realm.
createRequire(import.meta.url)(path.join(PI, 'pkg-go', 'wasm_exec.js'));
const go = new globalThis.Go();
const gbuf = fs.readFileSync(path.join(PI, 'pkg-go', 'go_module.wasm'));
const ginst = (await WebAssembly.instantiate(gbuf, go.importObject)).instance;
go.run(ginst);
const gx = ginst.exports;
report['pkg-go/go_module.wasm'] = { bytes: gbuf.length, exports: Object.keys(gx).filter(n => n.startsWith('pack_')).length };
ok((gx.pack_version() | 0) === 394, `go pack_version ${gx.pack_version()} != 394`);
let gProbes = 0;
outer: for (let kind = 0; kind < 6; kind++) for (let n = 1; n <= 12; n++) for (let i = 0; i < 120; i++) {
  const seed = (i * 2654435761 + kind) >>> 0;
  const c2 = gx.pack_build(kind, n, seed) | 0, got = [];
  for (let k = 0; k < c2; k++) got.push({ x: gx.pack_x(k) | 0, y: gx.pack_y(k) | 0 });
  gProbes++;
  if (JSON.stringify(got) !== JSON.stringify(T.packTwin(kind, n, seed))) { problems.push(`Go pack(${kind},${n},${seed}) disagrees with twin`); break outer; }
}
report.go = { probes: gProbes, kinds: gx.pack_kinds() | 0 };

// WAT (hand-written, wat2wasm) - Pound Singularity gravity; arbitrates the C kernel's well_pull_x100
const w = await raw('pkg-wat/singularity.wasm');
ok((w.singularity_version() | 0) === 432, `wat singularity_version ${w.singularity_version()} != 432`);
let wProbes = 0;
for (let s = 0; s <= 400; s++) {
  wProbes++;
  const a = w.well_pull_x100(s) | 0;
  if (a !== T.wellTwin.well_pull_x100(s) || a !== (c.cattier_well_pull_x100(s) | 0) || a !== (K.well_pull_x100(s) | 0)) { problems.push(`WAT arbitration well_pull_x100(${s}) wat=${a} c=${c.cattier_well_pull_x100(s)} js=${K.well_pull_x100(s)}`); break; }
}
wat: for (let dx = -2400; dx <= 2400; dx += 97) for (let dy = -2200; dy <= 2200; dy += 131) for (const st of [-3, 0, 1, 6000, 11400, 16000, 17000]) {
  wProbes++;
  if ((w.infall(dx, dy, st) | 0) !== T.wellTwin.infall(dx, dy, st)) { problems.push(`WAT infall(${dx},${dy},${st}) disagrees with twin`); break wat; }
}
spi: for (let i = 0; i < 400; i++) for (let n = 0; n <= 13; n++) for (let k = -1; k <= n; k++) {
  const seed = (i * 2654435761) | 0;
  wProbes += 2;
  if ((w.spiral_x(k, n, seed) | 0) !== T.wellTwin.spiral_x(k, n, seed) || (w.spiral_y(k, n, seed) | 0) !== T.wellTwin.spiral_y(k, n, seed)) { problems.push(`WAT spiral(${k},${n},${seed}) disagrees with twin`); break spi; }
}
report.wat = { probes: wProbes, pull_at_106: w.well_pull_x100(106), infall_100px: w.infall(0, 100, 12000) };

console.log(JSON.stringify(report, null, 1));
if (problems.length) { console.log('GRAFT FAIL\n - ' + problems.join('\n - ')); process.exit(1); }
console.log(`GRAFT OK  C ${cProbes} + Zig ${zProbes} + Rust ${rProbes} + Go ${gProbes} + WAT ${wProbes} probes agree with their JS twins`);
