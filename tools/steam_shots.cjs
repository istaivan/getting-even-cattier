// steam_shots.cjs - Steam store screenshots + capsule art sources (v4.32).
//   npx electron tools/steam_shots.cjs        (or: npm run steam:shots)
// Boots live/ hidden and MUTED at 1920x1080 (the real fullscreen view of the
// 800x600 FIT canvas), plays real sectors with autofire and an invulnerable
// pilot, and writes:
//   steam/assets/shots_raw/shot_NN_<label>.png   gameplay, HUD on (Valve: gameplay only)
//   steam/assets/source/tex/<key>.png            generated sprites/terrain for capsules
// tools/steam_capsules.py turns these into the uploadable set.
const { app, BrowserWindow, net, protocol, session } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

process.on('uncaughtException', e => { console.log('SHOTS FATAL ' + (e && e.stack || e)); app.exit(1); });
const ROOT = path.join(__dirname, '..');
const LIVE = path.join(ROOT, 'live');
const RAW = path.join(ROOT, 'steam', 'assets', 'shots_raw');
const TEX = path.join(ROOT, 'steam', 'assets', 'source', 'tex');
const W = 1920, H = 1080;
app.commandLine.appendSwitch('mute-audio');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force-device-scale-factor', '1');
const tmp = path.join(os.tmpdir(), 'cattier-steamshots-profile');
fs.mkdirSync(tmp, { recursive: true });
app.setPath('userData', tmp);
protocol.registerSchemesAsPrivileged([{ scheme: 'cat', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.wasm': 'application/wasm' };

app.whenReady().then(async () => {
  fs.mkdirSync(RAW, { recursive: true });
for (const f of fs.readdirSync(RAW)) if (/^shot_\d+_.*\.png$/.test(f)) fs.unlinkSync(path.join(RAW, f));   // v3.94: renumbered plan must not leave stale shots
  fs.mkdirSync(TEX, { recursive: true });
  const ses = session.fromPartition('cattier-steamshots');
  ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (_d, cb) => cb({ cancel: true }));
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
  const js = (code) => win.webContents.executeJavaScript(code, true);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const down = k => win.webContents.sendInputEvent({ type: 'keyDown', keyCode: k });
  const up = k => win.webContents.sendInputEvent({ type: 'keyUp', keyCode: k });
  const key = async (k, hold = 90) => { win.webContents.focus(); down(k); await sleep(hold); up(k); await sleep(120); };
  const G = `window.phaserGame.scene.getScene('GameScene')`;
  const shots = [];
  const shot = async label => {
    const img = await win.webContents.capturePage();
    const n = String(shots.length + 1).padStart(2, '0');
    const f = path.join(RAW, `shot_${n}_${label}.png`);
    fs.writeFileSync(f, img.toPNG()); shots.push(path.basename(f));
  };
  // Autofire + weave: the pilot plays, the shot is real gameplay.
  let firing = true, hold = false, t = 0;
  (async function fire() { while (firing) { if (hold) { await sleep(100); continue; } win.webContents.focus(); down('Space'); await sleep(140); up('Space'); await sleep(40); } })();
  (async function weave() { while (firing) { const k = (t++ % 4 < 2) ? 'Left' : 'Right'; down(k); await sleep(420); up(k); await sleep(80); } })();

  await win.loadURL('cat://app/');
  const t0 = Date.now();
  while (!(await js(`!!(window.phaserGame && window.phaserGame.scene.isActive('SplashScreen'))`).catch(() => false)) && Date.now() - t0 < 60000) await sleep(200);
  await sleep(1200);
  await key('Enter');
  while (!(await js(`window.phaserGame.scene.isActive('GameScene')`).catch(() => false)) && Date.now() - t0 < 80000) await sleep(200);
  await sleep(1500);
  const setup = `(() => { const s = ${G}; s.invulnerable = true; s.isInvulnerable = true; s.lives = 9;
    s.wideShotLevel = Math.max(s.wideShotLevel || 0, 3); s.homingMissileLevel = Math.max(s.homingMissileLevel || 0, 3);
    (s.children.list || []).forEach(o => { if (o.type === 'Text' && /arrow keys/i.test(o.text || '')) o.setVisible(false); }); })()`;
  await js(setup);
  const goto = n => js(`(() => { const s = ${G}; s.intBossGroup.getChildren().slice().forEach(b => { const t = b.getData('shootTimer'); if (t) t.remove(); b.destroy(); }); s.wave = ${n}; s._intBossSpawnedThisWave = false; s.updateWaveText(); s.updateTargetScores();
      CATTIER_FRONTS.applyBiomeVisuals(s, s.wave); const tk = s.getTerrainForWave(s.wave); if (s.textures.exists(tk)) s.background1.setTexture(tk);
      if (window.CATTIER_ENCORE && CATTIER_ENCORE.onSector) CATTIER_ENCORE.onSector(s, s.wave); })()`).catch(() => {});

  const plan = [
    { n: 4, label: 'classic_front', wait: 6500 },
    { n: 22, label: 'cattier_fronts', wait: 6500 },
    { n: 37, label: 'encore_hazard', wait: 6000, hz: `CATTIER_ENCORE_STAGES.laser(${G})` },
    { n: 51, label: 'encore2_sunflower', wait: 7000 },
    { n: 56, label: 'miniboss_hound_zeppelin', wait: 3500, after: `${G}.spawnIntermediateBoss()`, wait2: 2600, hold: true },
    { n: 58, label: 'stained_glass_vortex', wait: 5500, hz: `CATTIER_ENCORE_II.hazard(${G}, { hazard: 5, index: 58 })` },
    { n: 61, label: 'cucumber_patch', wait: 5000, hz: `CATTIER_ENCORE_II.hazard(${G}, { hazard: 6, index: 61 })` },
    { n: 64, label: 'kennel_capital_boss', wait: 3000, after: `${G}.spawnBoss()`, wait2: 4200 },
    { n: 66, label: 'encore3_squeaky_nebula', wait: 6000, hz: `CATTIER_ENCORE_II.hazard(${G}, { hazard: 8, index: 66 })` },
    { n: 69, label: 'fetch_comet_balls', wait: 5000, hz: `CATTIER_ENCORE_II.hazard(${G}, { hazard: 7, index: 69 })` },
    { n: 72, label: 'bark_pulsar_named_boss', wait: 3500, after: `${G}.spawnIntermediateBoss()`, wait2: 2600, hold: true },
    { n: 77, label: 'sirius_flares', wait: 5000, hz: `CATTIER_ENCORE_II.hazard(${G}, { hazard: 9, index: 77 })` },
    { n: 78, label: 'the_dog_star', wait: 3000, after: `${G}.spawnBoss()`, wait2: 4200 },
    { n: 79, label: 'encore4_howling_rim', wait: 6000, hz: `CATTIER_ENCORE_II.hazard(${G}, { hazard: 10, index: 79 })` },
    { n: 84, label: 'wolfsbane_pack_charge', wait: 5000, hz: `CATTIER_ENCORE_II.hazard(${G}, { hazard: 12, index: 84 })` },
    { n: 86, label: 'alpha_howler_named_boss', wait: 3500, after: `${G}.spawnIntermediateBoss()`, wait2: 2600, hold: true },
    { n: 88, label: 'fenrir_the_wolf_moon', wait: 3500, after: `${G}.spawnIntermediateBoss()`, wait2: 2600, hold: true },
    { n: 93, label: 'encore5_gravity_well', wait: 5000, hz: `CATTIER_ENCORE_II.hazard(${G}, { hazard: 13, index: 93 })` },
    { n: 94, label: 'pound_named_boss', wait: 3500, after: `${G}.spawnIntermediateBoss()`, wait2: 2600, hold: true },
    { n: 95, label: 'spaghetti_streams', wait: 5000, hz: `CATTIER_ENCORE_II.hazard(${G}, { hazard: 15, index: 95 })` },
    { n: 100, label: 'event_horizon', wait: 5000, hz: `CATTIER_ENCORE_II.hazard(${G}, { hazard: 14, index: 100 })` },
    { n: 106, label: 'the_pound_singularity', wait: 3500, after: `${G}.spawnIntermediateBoss()`, wait2: 3200, hold: true },
  ];
  for (const p of plan) {
    await goto(p.n); await js(setup);
    await sleep(p.wait);
    if (p.hz) { await js(p.hz).catch(() => {}); await sleep(1700); }
    if (p.after) { hold = !!p.hold; await js(p.after).catch(e => console.log('after fail', e)); await sleep(p.wait2 || 3000);
      if (p.hold) console.log('IB ' + await js(`JSON.stringify(${G}.intBossGroup.getChildren().map(b => [b.texture.key, Math.round(b.x), Math.round(b.y), b.scaleX.toFixed(2), b.health]))`)); }
    await shot(`s${p.n}_${p.label}`); hold = false;
  }
  // Catnip Bonus Run
  await js(`CATTIER_ENCORE.onSectorClear(${G}, 35)`).catch(() => {});
  await sleep(4200);
  await shot('bonus_run');
  firing = false;

  // Capsule sources: export generated textures at native size.
  const keys = await js(`(() => { const E = CATTIER_ENCORE_II, s = ${G}; E.ensureTextures(s);
    const E3 = CATTIER_ENCORE_III; E3.ensureTextures(s);
    for (let i = 51; i <= 78; i++) CATTIER_ENCORE_ART.ensureTerrain(s, CATTIER_FRONTS.biomeForWave(i));
    const E4 = CATTIER_ENCORE_IV; E4.ensureTextures(s); for (let i = 79; i <= 92; i++) E.ensureTerrain(s, CATTIER_FRONTS.biomeForWave(i));
    const E5 = CATTIER_ENCORE_V; E5.ensureTextures(s); for (let i = 93; i <= 106; i++) E.ensureTerrain(s, CATTIER_FRONTS.biomeForWave(i));
    return [...E.AIR.map(a => a.key), ...E.BOSSES.map(b => b.key), ...Object.values(E.GROUND).flat().map(g => g.key),
      ...E3.AIR.map(a => a.key), ...E3.BOSSES.map(b => b.key), ...Object.values(E3.GROUND).flat().map(g => g.key), 'cg3_dogstar',
      ...E4.AIR.map(a => a.key), ...E4.BOSSES.map(b => b.key), ...Object.values(E4.GROUND).flat().map(g => g.key), 'cg4_moon',
      ...E5.AIR.map(a => a.key), ...E5.BOSSES.map(b => b.key), ...Object.values(E5.GROUND).flat().map(g => g.key), 'cg5_hole',
      'hero-ship1', ...Array.from({ length: 56 }, (_, i) => 'cattierterrain' + (51 + i)), 'cattierterrain33', 'cattierterrain45'].filter(k => s.textures.exists(k)); })()`);
  for (const k of keys) {
    const url = await js(`(() => { const src = ${G}.textures.get('${k}').getSourceImage(); const c = document.createElement('canvas');
      c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c.toDataURL('image/png'); })()`).catch(() => null);
    if (url) fs.writeFileSync(path.join(TEX, k + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('SHOTS ' + JSON.stringify({ shots, textures: keys.length }));
  app.exit(0);
});
