// smoke_electron.cjs - driven by tools/smoke.mjs. Boots live/ over a cat://
// origin, hidden and MUTED, drives splash -> game -> encore sectors -> hazards ->
// Catnip Bonus Run -> pause menu -> (v3.18) Encore II sectors 51-64, new craft,
// minibosses, ground targets, hazards 4-6, achievements, gamepad layer; (v3.56) Encore III sectors 65-78,
// Dog Star craft/bosses/ground, hazards 7-9, C/Zig/Rust Wasm adopted in-browser; screenshots into docs/shots/, prints SMOKE {json}.
const { app, BrowserWindow, net, protocol, session } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

process.on('uncaughtException', e => { process.stdout.write('SMOKE ' + JSON.stringify({ fatal: String(e && e.stack || e) }) + '\n'); app.exit(1); });
const ROOT = path.join(__dirname, '..');
const LIVE = path.resolve(ROOT, process.env.CAT_LIVE || 'live');
const SHOTS = path.join(ROOT, 'docs', 'shots');
const [W, H] = (process.env.CAT_VIEW || '1280x960').split('x').map(Number);
const TAG = process.env.CAT_TAG || `${W}x${H}`;
app.commandLine.appendSwitch('mute-audio');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force-device-scale-factor', '1');
const tmp = path.join(os.tmpdir(), 'cattier-smoke-profile');
fs.mkdirSync(path.join(tmp, 'appdata'), { recursive: true });
app.setPath('appData', path.join(tmp, 'appdata'));
app.setPath('userData', path.join(tmp, 'userdata-' + TAG));
protocol.registerSchemesAsPrivileged([{ scheme: 'cat', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.wasm': 'application/wasm' };
const online = [];

app.whenReady().then(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const ses = session.fromPartition('cattier-smoke-' + TAG);
  // Offline tripwire: the shipped build must never touch the network.
  ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => {
    online.push(d.url.slice(0, 160));
    cb({ cancel: !process.env.CAT_ALLOW_NET });
  });
  ses.protocol.handle('cat', async req => {
    const u = new URL(req.url);
    const p = path.join(LIVE, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!fs.existsSync(p)) return new Response('', { status: 404 });
    const r = await net.fetch(pathToFileURL(p).toString());
    const t = MIME[path.extname(p).toLowerCase()];
    if (!t) return r;
    const h = new Headers(r.headers); h.set('Content-Type', t);
    return new Response(r.body, { status: r.status, headers: h });
  });
  const win = new BrowserWindow({ width: W, height: H, show: false, useContentSize: true, webPreferences: { session: ses, backgroundThrottling: false, offscreen: true } });
  win.webContents.setFrameRate(60);
  const errors = [];
  win.webContents.on('console-message', (ev, lvl, legacy) => {
    const msg = ev && typeof ev.message === 'string' ? ev.message : legacy;
    const level = ev && ev.level !== undefined ? ev.level : lvl;
    if (level === 'error' || level === 3) errors.push(String(msg).slice(0, 300));
  });
  win.webContents.on('render-process-gone', (e, d) => errors.push('RENDERER GONE ' + JSON.stringify(d)));
  const js = (code) => win.webContents.executeJavaScript(code, true);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const shot = async name => { const img = await win.webContents.capturePage(); fs.writeFileSync(path.join(SHOTS, `${TAG}-${name}.png`), img.toPNG()); };
  const key = async (k, hold = 90) => { win.webContents.focus(); win.webContents.sendInputEvent({ type: 'keyDown', keyCode: k }); await sleep(hold); win.webContents.sendInputEvent({ type: 'keyUp', keyCode: k }); await sleep(120); };
  const waitFor = async (expr, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await js(expr).catch(() => false)) return true; await sleep(100); } return false; };
  const out = { view: TAG, steps: [] };
  const step = (name, ok, extra) => out.steps.push({ name, ok: !!ok, ...(extra || {}) });
  const G = `window.phaserGame.scene.getScene('GameScene')`;

  await win.loadURL('cat://app/');
  const t0 = Date.now();
  while (!(await js(`!!(window.phaserGame && window.phaserGame.scene.isActive('SplashScreen'))`).catch(() => false)) && Date.now() - t0 < 60000) await sleep(200);
  step('boot to splash', await js(`window.phaserGame.scene.isActive('SplashScreen')`), { ms: Date.now() - t0 });
  step('encore modules loaded', await js(`!!(window.CATTIER_ENCORE && window.CATTIER_ENCORE_AUDIO && window.CATTIER_ENCORE_ART && window.CATTIER_ENCORE_STAGES && window.CATTIER_FRONTS && window.CATTIER_ENCORE_II && window.CATTIER_ENCORE_III && window.CATTIER_ENCORE_IV && window.CATTIER_ENCORE_V && window.CATTIER_POLY && window.CATTIER_ACH && window.CATTIER_PAD)`));
  const V = require(path.join(LIVE, 'export-metadata.json')).version;
  step(`version ${V} everywhere`, await js(`[CATTIER_ENCORE.VERSION, CATTIER_FRONTS.VERSION, CATTIER_KERNEL.VERSION, CATTIER_ENCORE_II.VERSION, CATTIER_ENCORE_III.VERSION, CATTIER_ENCORE_IV.VERSION, CATTIER_ENCORE_V.VERSION, CATTIER_POLY.VERSION].every(v => v === '${V}') && document.title.includes('${V}')`));
  step('106 sectors', await js(`CATTIER_FRONTS.SECTOR_COUNT === 106 && CATTIER_KERNEL.sector_count() === 106`));
  step('72 achievements', await js(`CATTIER_ACH.total() === 72`));
  // polyitch glue is a module script: wait for adoption, then prove every language answered
  await waitFor(`CATTIER_POLY.state.callsign !== 'waiting' && CATTIER_POLY.state.chart !== 'waiting' && CATTIER_POLY.state.kernel !== 'waiting' && CATTIER_POLY.state.pack !== 'waiting' && CATTIER_POLY.state.well !== 'waiting'`, 15000);
  out.poly = await js(`JSON.parse(JSON.stringify({ state: CATTIER_POLY.state, ace: CATTIER_POLY.callsign(65), tag: CATTIER_POLY.kennelTag(78), stars: CATTIER_POLY.chart(78).stars.length, wolf: CATTIER_POLY.wolfCallsign(92), pack: CATTIER_POLY.pack(2, 7, 85).length, spiral: CATTIER_POLY.spiral(9, 106).length, pull: CATTIER_POLY.infall(0, 0, CATTIER_KERNEL.well_pull_x100(106)), s92: CATTIER_KERNEL.sector_count() }))`);
  step('polyglot: C kernel + Zig chart + Rust callsigns + Go packs + WAT gravity run as Wasm', out.poly.state.kernel === 'wasm' && out.poly.state.chart === 'wasm' && out.poly.state.callsign === 'wasm' && out.poly.state.pack === 'wasm' && out.poly.state.well === 'wasm' && out.poly.pack === 7 && out.poly.spiral === 9 && out.poly.pull === 16000 && out.poly.s92 === 106, { poly: out.poly.state });
  await sleep(1500);
  await shot('01-splash');
  await key('Enter');
  const t1 = Date.now();
  while (!(await js(`window.phaserGame.scene.isActive('GameScene')`)) && Date.now() - t1 < 20000) await sleep(200);
  await sleep(2500);
  step('game running', await js(`window.phaserGame.scene.isActive('GameScene')`));
  step('encore attached', await js(`!!${G}._enc`));
  await shot('02-sector01');
  out.dbg = await js(`JSON.stringify((() => { const s = ${G}; return { go: s.gameOver, crs: !!s.commandReferenceScreen, crsType: typeof s.commandReferenceScreen, enc: !!s._enc, lives: s.lives, bg: s.background1 ? (s.background1.texture ? s.background1.texture.key : 'notex') : 'nobg', ini: s.isEnteringInitials, wave: s.wave }; })())`);
  // invulnerable for the tour
  await js(`${G}.invulnerable = true; ${G}.isInvulnerable = true;`);
  const tour = [33, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106];
  const seen = [];
  for (const n of tour) {
    await js(`(() => { const s = ${G}; s.wave = ${n}; s._intBossSpawnedThisWave = false; s.updateWaveText(); s.updateTargetScores();
      CATTIER_FRONTS.applyBiomeVisuals(s, s.wave); const tk = s.getTerrainForWave(s.wave); if (s.textures.exists(tk)) s.background1.setTexture(tk); })()`);
    await sleep(2200);
    const info = JSON.parse(await js(`JSON.stringify({ tex: ${G}.textures.exists(${G}.getTerrainForWave(${n})) ? ${G}.getTerrainForWave(${n}) : null, b: CATTIER_FRONTS.biomeForWave(${n}).name, hz: CATTIER_FRONTS.biomeForWave(${n}).hazard })`));
    seen.push(info);
    await shot(`03-sector${n}`);
  }
  step('encore terrain textures', seen.every((s, i) => s.tex === `cattierterrain${tour[i]}`), { seen: seen.map(s => `${s.b}:${s.tex}:hz${s.hz}`) });
  // hazards: force each and give them time
  for (const h of ['laser', 'meteor', 'mines']) await js(`CATTIER_ENCORE_STAGES.${h}(${G})`);
  await sleep(1400);
  await shot('04-hazards');
  await sleep(2000);
  for (const hz of [4, 5, 6]) await js(`CATTIER_ENCORE_II.hazard(${G}, { hazard: ${hz}, index: 64 })`);
  await sleep(1600);
  await shot('04b-hazards-encore2');
  await sleep(2500);
  step('hazards ran without error', errors.length === 0);
  // Encore II: new craft, ground targets, miniboss textures + live spawns
  step('Encore II textures', await js(`(() => { const s = ${G}; const E = CATTIER_ENCORE_II; E.ensureTextures(s);
    return E.AIR.length === 12 && E.BOSSES.length === 6 && E.AIR.every(a => s.textures.exists(a.key)) && E.BOSSES.every(b => s.textures.exists(b.key)) && Object.values(E.GROUND).flat().length === 9 && Object.values(E.GROUND).flat().every(g => s.textures.exists(g.key)); })()`));
  out.e2 = await js(`(() => { const s = ${G}; const E = CATTIER_ENCORE_II; const keys = new Set();
    for (const t of ['low', 'mid', 'elite', 'ace']) for (let i = 0; i < 200; i++) { const k = E.airKeyFor(s, t, 64, 64); if (k) keys.add(typeof k === 'string' ? k : k.key); }
    return { airKinds: keys.size, boss51: E.intBossKeyFor(51, 51), boss56: E.intBossKeyFor(56, 56) }; })()`).catch(e => ({ err: String(e) }));
  await js(`(() => { const s = ${G}; s.wave = 56; s.updateWaveText(); CATTIER_FRONTS.applyBiomeVisuals(s, 56); const tk = s.getTerrainForWave(56); if (s.textures.exists(tk)) s.background1.setTexture(tk);
    const E = CATTIER_ENCORE_II; let x = 120;
    E.AIR.slice(0, 6).forEach(a => { const e = s.add.image(x, 260, a.key).setScale(0.36).setDepth(20); x += 150; s.time.delayedCall(4000, () => e.destroy()); });
    x = 160; Object.values(E.GROUND).flat().filter((_, i) => i % 2 === 0).forEach(k => { const key = typeof k === 'string' ? k : k.key; if (s.textures.exists(key)) { const g = s.add.image(x, 640, key).setDepth(19); x += 190; s.time.delayedCall(4000, () => g.destroy()); } });
    const b = s.add.image(${W} / 2, 440, E.BOSSES[5].key).setScale(0.7).setDepth(21); s.time.delayedCall(4000, () => b.destroy()); })()`).catch(e => errors.push('e2 gallery ' + e));
  await sleep(700);
  await shot('04c-encore2-gallery');
  await sleep(3600);
  // Encore III "The Dog Star": sector card, hazards 7-9, craft/boss/ground textures, routing
  const E3n = [65, 72, 78];
  for (const n of E3n) {
    await js(`(() => { const s = ${G}; s.wave = ${n}; s.updateWaveText(); CATTIER_FRONTS.applyBiomeVisuals(s, ${n}); const tk = s.getTerrainForWave(${n}); if (s.textures.exists(tk)) s.background1.setTexture(tk);
      CATTIER_ENCORE_II.onSector(s, { index: ${n}, name: CATTIER_FRONTS.biomeForWave(${n}).name, hazard: CATTIER_FRONTS.biomeForWave(${n}).hazard }); })()`).catch(e => errors.push('e3 sector ' + e));
    await sleep(1500);
    await shot(`04e-encore3-card${n}`);
  }
  for (const hz of [7, 8, 9]) { await js(`CATTIER_ENCORE_II.hazard(${G}, { hazard: ${hz}, index: 72 })`).catch(e => errors.push('e3 hazard ' + e)); await sleep(900); }
  await sleep(700);
  await shot('04f-hazards-encore3');
  await sleep(2600);
  step('Encore III textures', await js(`(() => { const s = ${G}; const E = CATTIER_ENCORE_III; E.ensureTextures(s);
    return E.AIR.length === 10 && E.BOSSES.length === 5 && E.AIR.every(a => s.textures.exists(a.key)) && E.BOSSES.every(b => s.textures.exists(b.key)) && Object.values(E.GROUND).flat().length === 6 && Object.values(E.GROUND).flat().every(g => s.textures.exists(g.key)); })()`));
  out.e3 = await js(`(() => { const s = ${G}; const E = CATTIER_ENCORE_II; const keys = new Set();
    for (const t of ['low', 'mid', 'elite', 'ace']) for (let i = 0; i < 200; i++) { const k = E.airKeyFor(s, t, 72, 72); if (k) keys.add(typeof k === 'string' ? k : k.key); }
    const gk = new Set(); for (const t of ['low', 'mid', 'high']) for (let i = 0; i < 100; i++) { const k = E.groundKeyFor(s, t); if (k) gk.add(k); }
    return { airKinds: keys.size, e3air: [...keys].filter(k => k.startsWith('cg3_')).length, e3ground: [...gk].filter(k => String(k).startsWith('cg3_')).length, boss65: E.intBossKeyFor(65, 65), boss78: E.intBossKeyFor(78, 78) }; })()`).catch(e => ({ err: String(e) }));
  step('Encore III routing (craft, ground, bosses)', out.e3 && out.e3.e3air > 0 && out.e3.e3ground > 0 && String(out.e3.boss65).startsWith('cg3_boss'), { e3: out.e3 });
  await js(`(() => { const s = ${G}; const E = CATTIER_ENCORE_III; let x = 110;
    E.AIR.slice(0, 7).forEach(a => { const e = s.add.image(x, 250, a.key).setScale(0.34).setDepth(20); x += 160; s.time.delayedCall(4000, () => e.destroy()); });
    x = 170; Object.values(E.GROUND).flat().forEach(k => { const g = s.add.image(x, 650, k.key).setDepth(19); x += 170; s.time.delayedCall(4000, () => g.destroy()); });
    const b = s.add.image(${W} / 2, 450, E.BOSSES[4].key).setScale(0.7).setDepth(21); s.time.delayedCall(4000, () => b.destroy()); })()`).catch(e => errors.push('e3 gallery ' + e));
  await sleep(700);
  await shot('04g-encore3-gallery');
  await sleep(3600);
  // Encore IV "The Wolf Moon": sector card, hazards 10-12, craft/boss/ground textures, Go pack routing
  for (const n of [79, 85, 92]) {
    await js(`(() => { const s = ${G}; s.wave = ${n}; s.updateWaveText(); CATTIER_FRONTS.applyBiomeVisuals(s, ${n}); const tk = s.getTerrainForWave(${n}); if (s.textures.exists(tk)) s.background1.setTexture(tk);
      CATTIER_ENCORE_II.onSector(s, { index: ${n}, name: CATTIER_FRONTS.biomeForWave(${n}).name, hazard: CATTIER_FRONTS.biomeForWave(${n}).hazard }); })()`).catch(e => errors.push('e4 sector ' + e));
    await sleep(1500);
    await shot(`04h-encore4-card${n}`);
  }
  for (const hz of [10, 12]) { await js(`CATTIER_ENCORE_II.hazard(${G}, { hazard: ${hz}, index: 86 })`).catch(e => errors.push('e4 hazard ' + e)); await sleep(900); }
  await sleep(700);
  await shot('04i-hazards-encore4');
  await js(`CATTIER_ENCORE_II.hazard(${G}, { hazard: 11, index: 86 })`).catch(e => errors.push('e4 eclipse ' + e));
  await sleep(1200);
  await shot('04j-eclipse-encore4');
  await sleep(4000);
  step('Encore IV textures', await js(`(() => { const s = ${G}; const E = CATTIER_ENCORE_IV; E.ensureTextures(s);
    return E.AIR.length === 10 && E.BOSSES.length === 5 && E.AIR.every(a => s.textures.exists(a.key)) && E.BOSSES.every(b => s.textures.exists(b.key)) && Object.values(E.GROUND).flat().length === 6 && Object.values(E.GROUND).flat().every(g => s.textures.exists(g.key)); })()`));
  out.e4 = await js(`(() => { const s = ${G}; s.wave = 86; const E = CATTIER_ENCORE_II; const keys = new Set();
    for (const t of ['low', 'mid', 'elite', 'ace']) for (let i = 0; i < 200; i++) { const k = E.airKeyFor(s, t, 86, 86); if (k) keys.add(typeof k === 'string' ? k : k.key); }
    const gk = new Set(); for (const t of ['low', 'mid', 'high']) for (let i = 0; i < 100; i++) { const k = E.groundKeyFor(s, t); if (k) gk.add(k); }
    const forms = new Set(); for (let w = 0; w < 60; w++) forms.add(String(CATTIER_FRONTS.formationForWave(86, w)).split('_')[0]);
    return { e4air: [...keys].filter(k => k.startsWith('cg4_')).length, e4ground: [...gk].filter(k => String(k).startsWith('cg4_')).length, boss79: E.intBossKeyFor(79, 79), boss92: E.intBossKeyFor(92, 92), forms: [...forms] }; })()`).catch(e => ({ err: String(e) }));
  step('Encore IV routing (craft, ground, bosses, packs)', out.e4 && out.e4.e4air > 0 && out.e4.e4ground > 0 && String(out.e4.boss79).startsWith('cg4_boss') && out.e4.forms.includes('pack'), { e4: out.e4 });
  await js(`(() => { const s = ${G}; const E = CATTIER_ENCORE_IV; let x = 110;
    E.AIR.slice(0, 7).forEach(a => { const e = s.add.image(x, 250, a.key).setScale(0.34).setDepth(60); x += 160; s.time.delayedCall(4000, () => e.destroy()); });
    x = 170; Object.values(E.GROUND).flat().forEach(k => { const g = s.add.image(x, 650, k.key).setDepth(59); x += 170; s.time.delayedCall(4000, () => g.destroy()); });
    const b = s.add.image(${W} / 2, 450, E.BOSSES[4].key).setScale(0.7).setDepth(61); s.time.delayedCall(4000, () => b.destroy()); })()`).catch(e => errors.push('e4 gallery ' + e));
  await sleep(700);
  await shot('04k-encore4-gallery');
  await sleep(3600);
  // Encore V "The Pound Singularity": sector card, hazards 13-15, craft/boss/ground textures, WAT spiral routing
  for (const n of [93, 99, 106]) {
    await js(`(() => { const s = ${G}; s.wave = ${n}; s.updateWaveText(); CATTIER_FRONTS.applyBiomeVisuals(s, ${n}); const tk = s.getTerrainForWave(${n}); if (s.textures.exists(tk)) s.background1.setTexture(tk);
      CATTIER_ENCORE_II.onSector(s, { index: ${n}, name: CATTIER_FRONTS.biomeForWave(${n}).name, hazard: CATTIER_FRONTS.biomeForWave(${n}).hazard }); })()`).catch(e => errors.push('e5 sector ' + e));
    await sleep(1500);
    await shot(`04l-encore5-card${n}`);
  }
  for (const hz of [13, 15]) { await js(`CATTIER_ENCORE_II.hazard(${G}, { hazard: ${hz}, index: 101 })`).catch(e => errors.push('e5 hazard ' + e)); await sleep(900); }
  await sleep(1100);
  await shot('04m-hazards-encore5');
  await js(`CATTIER_ENCORE_II.hazard(${G}, { hazard: 14, index: 101 })`).catch(e => errors.push('e5 horizon ' + e));
  await sleep(1000);
  await shot('04n-horizon-encore5');
  await sleep(3800);
  out.e5h = await js(`(() => { const st = ${G}._enc5; return st ? { wells: st.wells.length, rings: st.rings.length, debris: st.debris.length, horizons: st.horizonsSurvived, tally: CATTIER_POLY.tally.well } : null; })()`).catch(e => ({ err: String(e) }));
  step('Encore V textures', await js(`(() => { const s = ${G}; const E = CATTIER_ENCORE_V; E.ensureTextures(s);
    return E.AIR.length === 10 && E.BOSSES.length === 5 && E.AIR.every(a => s.textures.exists(a.key)) && E.BOSSES.every(b => s.textures.exists(b.key)) && Object.values(E.GROUND).flat().length === 6 && Object.values(E.GROUND).flat().every(g => s.textures.exists(g.key)); })()`));
  out.e5 = await js(`(() => { const s = ${G}; s.wave = 101; const E = CATTIER_ENCORE_II; const keys = new Set();
    for (const t of ['low', 'mid', 'elite', 'ace']) for (let i = 0; i < 200; i++) { const k = E.airKeyFor(s, t, 101, 101); if (k) keys.add(typeof k === 'string' ? k : k.key); }
    const gk = new Set(); for (const t of ['low', 'mid', 'high']) for (let i = 0; i < 100; i++) { const k = E.groundKeyFor(s, t); if (k) gk.add(k); }
    const forms = new Set(); for (let w = 0; w < 60; w++) forms.add(String(CATTIER_FRONTS.formationForWave(101, w)).split('_')[0]);
    const sp = CATTIER_FRONTS.formationOffsets('spiral'); CATTIER_FRONTS.formationOffsets('vee');
    return { e5air: [...keys].filter(k => k.startsWith('cg5_')).length, e5ground: [...gk].filter(k => String(k).startsWith('cg5_')).length, boss93: E.intBossKeyFor(93, 93), boss106: E.intBossKeyFor(106, 106), forms: [...forms], spiral: sp.length }; })()`).catch(e => ({ err: String(e) }));
  step('Encore V routing (craft, ground, bosses, spirals) + hazards live', out.e5 && out.e5.e5air > 0 && out.e5.e5ground > 0 && String(out.e5.boss93).startsWith('cg5_boss') && out.e5.boss106 === 'cg5_boss5' && out.e5.forms.includes('spiral') && out.e5.spiral >= 5 && out.e5h && out.e5h.tally && out.e5h.tally.wasm > 0, { e5: out.e5, e5h: out.e5h });
  await js(`(() => { const s = ${G}; const E = CATTIER_ENCORE_V; let x = 110;
    E.AIR.slice(0, 7).forEach(a => { const e = s.add.image(x, 250, a.key).setScale(0.34).setDepth(60); x += 160; s.time.delayedCall(4000, () => e.destroy()); });
    x = 170; Object.values(E.GROUND).flat().forEach(k => { const g = s.add.image(x, 650, k.key).setDepth(59); x += 170; s.time.delayedCall(4000, () => g.destroy()); });
    const b = s.add.image(${W} / 2, 450, E.BOSSES[4].key).setScale(0.7).setDepth(61); s.time.delayedCall(4000, () => b.destroy()); })()`).catch(e => errors.push('e5 gallery ' + e));
  await sleep(700);
  await shot('04o-encore5-gallery');
  await sleep(3600);
  // achievements: unlock fires toast + persists
  await js(`CATTIER_ACH.unlock('ACH_FIRST_BLOOD')`);
  await sleep(500);
  await shot('04d-achievement');
  step('achievement unlock persists', await js(`CATTIER_ACH.has('ACH_FIRST_BLOOD') && JSON.parse(localStorage.getItem('cattierAchievements')||'{}').unlocked !== undefined`));
  step('gamepad layer bound', await js(`typeof CATTIER_PAD.lastInput() === 'string'`));
  await js(`window.__kd = 0; window.addEventListener('keydown', () => window.__kd++, true);`);
  // pause menu
  out.fps = await js('Math.round(window.phaserGame.loop.actualFps)');
  await key('P');
  step('pause menu opens', await waitFor(`window.phaserGame.scene.isActive('EncorePause') && window.phaserGame.scene.isPaused('GameScene')`));
  await shot('05-pause');
  await sleep(300);
  await key('Escape');
  step('pause resumes', await waitFor(`!window.phaserGame.scene.isActive('EncorePause') && !window.phaserGame.scene.isPaused('GameScene')`));
  out.afterEsc = await js(`window.phaserGame.scene.scenes.map(x => x.sys.settings.key + ':' + x.sys.settings.status).join(',')`);
  out.kd = await js('window.__kd');
  // FX cycle
  const fx0 = await js(`CATTIER_ENCORE.prefs.fx`);
  await key('G');
  await waitFor(`CATTIER_ENCORE.prefs.fx !== ${fx0}`, 3000);
  const fx1 = await js(`CATTIER_ENCORE.prefs.fx`);
  await key('G'); await waitFor(`CATTIER_ENCORE.prefs.fx !== ${fx1}`, 3000);
  await key('G'); await waitFor(`CATTIER_ENCORE.prefs.fx === ${fx0}`, 3000);
  step('FX level cycles', fx0 !== fx1 && (await js(`CATTIER_ENCORE.prefs.fx`)) === fx0, { fx0, fx1 });
  // combo + kill feedback
  await js(`(() => { const s = ${G}; for (let i = 0; i < 5; i++) CATTIER_ENCORE.onKill(s, { x: 300 + i * 40, y: 300 }, 100); })()`);
  await sleep(300);
  await shot('06-combo');
  // Catnip Bonus Run
  await js(`CATTIER_ENCORE.onSectorClear(${G}, 35)`);
  step('bonus run starts after sector 35 clear', await waitFor(`!!${G}.encoreBonusActive`, 8000));
  await sleep(2500);
  await shot('07-bonus');
  await js(`CATTIER_ENCORE_STAGES.endBonus(${G})`);
  await sleep(1200);
  await shot('08-bonus-tally');
  step('bonus run ends', await js(`!${G}.encoreBonusActive`));
  await sleep(1500);
  // boss visuals
  await js(`(() => { const s = ${G}; if (s.spawnBoss) s.spawnBoss(); })()`);
  await sleep(2500);
  await shot('09-boss');
  step('no console errors', errors.length === 0);
  step('offline (zero network requests)', online.length === 0, online.length ? { online: online.slice(0, 8) } : undefined);
  out.errors = errors; console.error(out.dbg);
  out.ok = out.steps.every(s => s.ok);
  process.stdout.write('SMOKE ' + JSON.stringify(out) + '\n');
  app.exit(0);
});
