// kernel_parity.mjs - prove live/cattier-kernel.js and tools/wasm/cattier_kernel.c agree.
// Compiles a native harness (clang) that #includes the C kernel, runs the same
// input grid through the JS twin, and diffs the output line by line.
//   node tools/kernel_parity.mjs        -> "PARITY OK (N lines)" or exits 1
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const C_SRC = path.join(ROOT, 'tools', 'wasm', 'cattier_kernel.c');
const JS_SRC = path.join(ROOT, 'live', 'cattier-kernel.js');

const WAVES = [0, 1, 2, 3, 7, 12, 20, 32, 33, 34, 35, 36, 45, 49, 50, 51, 52, 53, 54, 56, 57, 60, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 75, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 88, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 101, 104, 105, 106, 107, 170, 184, 142, 156, 100, 128, 250];
const SCORES = [0, 59999, 60000, 100000, 250000, 500000, 5000000];
const lines = [];
const grid = [];
grid.push(['start_lives', []]);
for (const w of WAVES) {
  for (const f of ['wave_score_bonus', 'biome_index', 'air_tier_code', 'intboss_hp', 'intboss_score',
    'sector_index', 'hazard_code', 'hazard_interval_ms', 'bonus_run_due', 'legion_mix_x100', 'miniboss_variant', 'pack_size', 'well_pull_x100']) grid.push([f, [w]]);
  for (const g of [0, 1]) grid.push(['treat_score', [w, g]]);
  for (const c of [0, 2, 3, 4, 10, 20, 21, 40]) grid.push(['combo_bonus', [c, w]]);
  for (const s of SCORES) for (const v of [0, 1]) grid.push(['mastery_stars', [s, w, 3, v]]);
}
for (const o of [0, 1, 3, 4, 7, 8, 12]) grid.push(['option_damage_mult_x100', [o]]);
grid.push(['sector_count', []]);

const sandbox = { window: {}, Math };
vm.runInNewContext(fs.readFileSync(JS_SRC, 'utf8'), sandbox);
const K = sandbox.window.CATTIER_KERNEL;
for (const [f, a] of grid) lines.push(`${f}(${a.join(',')})=${K[f](...a)}`);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cattier-parity-'));
const cfile = path.join(tmp, 'parity.c');
const body = grid.map(([f, a]) =>
  `  printf("${f}(${a.join(',')})=%u\\n", cattier_${f}(${a.map(x => x + 'u').join(', ') || ''}));`).join('\n');
fs.writeFileSync(cfile, `#include <stdio.h>\n#include "${C_SRC.replace(/\\/g, '/')}"\nint main(void){\n${body}\n  return 0;\n}\n`);
const exe = path.join(tmp, 'parity.exe');
execFileSync('clang', ['-O1', '-w', cfile, '-o', exe], { stdio: 'pipe' });
const cOut = execFileSync(exe, { encoding: 'utf8' }).trim().split(/\r?\n/);
fs.rmSync(tmp, { recursive: true, force: true });

let bad = 0;
lines.forEach((l, i) => { if (l !== cOut[i]) { if (bad++ < 10) console.log(`  DIFF js ${l}  c ${cOut[i]}`); } });
if (bad || cOut.length !== lines.length) { console.log(`PARITY FAIL (${bad} diffs, js ${lines.length} c ${cOut.length})`); process.exit(1); }
console.log(`PARITY OK (${lines.length} lines, JS twin == C kernel)`);
