// probe_wrap.mjs - boot the desktop wrap muted/offscreen/offline and read its PROBE line.
//   node tools/probe_wrap.mjs                 dev wrap (electron .)
//   node tools/probe_wrap.mjs <path-to-exe>   a built EXE / win-unpacked exe
// Exit 0 only if the wrap reached the splash with the export-metadata version everywhere
// (v4.32: 106 sectors, Encore II + III + IV + V, polyglot layer, 72 achievements, save bridge) and made zero network requests.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const WANT = process.env.CAT_WANT || require(path.join(ROOT, 'live', 'export-metadata.json')).version;
const target = process.argv[2];
const cmd = target ? path.resolve(target) : require('electron');
const args = target ? [] : ['.'];

const child = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, CAT_PROBE: '1' }, windowsHide: true });
let buf = '';
const kill = setTimeout(() => { console.log('PROBE FAIL timeout'); child.kill(); process.exit(1); }, 90000);
child.stdout.on('data', d => { buf += d; });
child.stderr.on('data', () => {});
child.on('exit', () => {
  clearTimeout(kill);
  const line = buf.split(/\r?\n/).find(l => l.startsWith('PROBE '));
  if (!line) { console.log('PROBE FAIL no report'); process.exit(1); }
  const r = JSON.parse(line.slice(6));
  const ok = !r.error && r.game === WANT && r.kernel === WANT && r.encore === WANT && r.sectors === 106 && r.encore2 === WANT && r.encore3 === WANT && r.encore4 === WANT && r.encore5 === WANT && r.poly === WANT && r.ach === 72 && r.saves === true && r.online === 0 && String(r.title).includes(WANT);
  console.log(JSON.stringify(r));
  console.log(ok ? `PROBE OK v${WANT}` : 'PROBE FAIL');
  process.exit(ok ? 0 : 1);
});
