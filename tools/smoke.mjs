// smoke.mjs — run the muted Electron smoke for Getting Even Cattier!
//   node tools/smoke.mjs                 default 1280x960 on live/
//   CAT_LIVE=_stage/itch node tools/smoke.mjs   (boot an extracted itch zip)
// Electron comes from this project's devDependencies (npm install); falls back
// to a sibling DPS project; override with CAT_ELECTRON=<path to electron.exe>.
// Exit 0 = SMOKE OK. Screenshots land in docs/shots/.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function findElectron() {
  if (process.env.CAT_ELECTRON) return process.env.CAT_ELECTRON;
  const cands = [path.join(ROOT, 'package.json'), path.join(ROOT, '..', 'Castle of Fortune SlapJam AI 09-2026', 'package.json')];
  for (const c of cands) { try { if (fs.existsSync(c)) return createRequire(c)('electron'); } catch { } }
  throw new Error('electron not found; set CAT_ELECTRON');
}
const electron = findElectron();
const views = process.argv[2] ? [process.argv[2]] : ['1280x960'];
let allOk = true;
for (const view of views) {
  const res = await new Promise(resolve => {
    const child = spawn(electron, [path.join(ROOT, 'tools', 'smoke_electron.cjs')], { cwd: ROOT, env: { ...process.env, CAT_VIEW: view }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', d => { out += d; });
    const timer = setTimeout(() => { child.kill(); resolve({ view, fatal: 'SMOKE TIMEOUT 360s' }); }, 360000);   // v4.32: tour grew to 106 sectors + Encore V block
    child.on('exit', () => {
      clearTimeout(timer);
      const m = /SMOKE (\{.*\})/.exec(out);
      resolve(m ? JSON.parse(m[1]) : { view, fatal: 'no SMOKE line', tail: out.slice(-400) });
    });
  });
  if (res.fatal) { console.log(`SMOKE ${view} FATAL ${res.fatal}`); allOk = false; continue; }
  for (const s of res.steps) console.log(`  ${s.ok ? 'ok  ' : 'FAIL'} ${view} ${s.name}${s.seen ? ' ' + s.seen.join(' | ') : ''}${s.fx0 !== undefined ? ` (${s.fx0}->${s.fx1})` : ''}`);
  if (res.dbg) console.log('  dbg ' + res.dbg + ' kd=' + res.kd); console.log('  fps ' + res.fps + ' afterEsc ' + res.afterEsc);
  if (res.e2) console.log('  e2 ' + JSON.stringify(res.e2));
  if (res.errors.length) console.log(`  errors: ${res.errors.join(' | ')}`);
  allOk = allOk && res.ok;
}
console.log(allOk ? 'SMOKE OK' : 'SMOKE FAIL');
process.exit(allOk ? 0 : 1);
