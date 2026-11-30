// ============================================================================
// desktop/main.js - Electron wrap of live/. Getting Even Cattier! (Cat Blaster II)
//
// Photograph of live/: no second art path, no second index.html, no game code
// here. The host adds a window that never paints black, a single instance,
// F11 fullscreen, and an ORIGIN (Riders of the Nine Planes wrap, pared down).
//
// THE ORIGIN: loadFile() is file://, and Chromium refuses ES-module imports
// and fetch() from file://. A privileged custom scheme with supportFetchAPI
// gives the page a real origin, so the vendored Phaser module and assets load.
//
// Saves: the game keeps its high scores, prefs and achievements in localStorage;
// v3.18 mirrors them to atomic JSON files under %APPDATA% (Steam Auto-Cloud
// syncs files). Offline: live/ is fully vendored (tools/vendor_offline.py),
// so the wrap never needs the network.
// ============================================================================
const { app, BrowserWindow, Menu, shell, net, protocol, session, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const LIVE = path.join(__dirname, '..', 'live');
const SCHEME = 'cat';
const ORIGIN = `${SCHEME}://app`;
const PARTITION = 'persist:cattier';
const PROBE = process.env.CAT_PROBE === '1';
if (PROBE) app.commandLine.appendSwitch('mute-audio');

// ---------------------------------------------------------------------------
// Saves as FILES (v3.18, Valve playbook): Steam Auto-Cloud syncs files, not
// Chromium's localStorage. Whitelisted keys are mirrored to
// %APPDATA%\Getting Even Cattier!\saves\<key>.json with an atomic
// tmp + fsync + rename and a .bak of the previous good copy.
// CAT_SAVES_DIR overrides the folder (tests); probe mode never writes.
// ---------------------------------------------------------------------------
const SAVE_KEYS = new Set(['highScores', 'cattierEncorePrefs', 'cattierAchievements']);
const savesDir = () => process.env.CAT_SAVES_DIR || path.join(app.getPath('appData'), 'Getting Even Cattier!', 'saves');
function readSave(key) {
  for (const f of [key + '.json', key + '.json.bak']) {
    try { const s = fs.readFileSync(path.join(savesDir(), f), 'utf8'); JSON.parse(s); return s; } catch { /* next */ }
  }
  return null;
}
function writeSave(key, value) {
  if (PROBE || !SAVE_KEYS.has(key) || typeof value !== 'string' || value.length > 1 << 20) return;
  try {
    JSON.parse(value);
    const dir = savesDir();
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, key + '.json'), tmp = file + '.tmp';
    const fd = fs.openSync(tmp, 'w');
    try { fs.writeSync(fd, value); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    if (fs.existsSync(file)) { try { fs.copyFileSync(file, file + '.bak'); } catch { /* keep going */ } }
    fs.renameSync(tmp, file);
  } catch (e) { console.error('[saves]', key, e.message); }
}
ipcMain.on('saves:readAll', (e) => {
  const out = {};
  for (const k of SAVE_KEYS) { const v = readSave(k); if (v != null) out[k] = v; }
  e.returnValue = out;
});
ipcMain.on('saves:write', (_e, key, value) => writeSave(key, value));

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
]);

if (!PROBE && !app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

const LISTEN_HOST = /(^|\.)(spotify\.com|soundcloud\.com|tidal\.com|apple\.com|amazon\.com)$/i;

function resolveLive(pathname) {
  const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.join(LIVE, requested);
  const rel = path.relative(LIVE, filePath);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return filePath;
}

async function handleScheme(request) {
  const url = new URL(request.url);
  if (url.host !== 'app') return new Response('', { status: 403 });
  const filePath = resolveLive(decodeURIComponent(url.pathname || '/'));
  if (!filePath) return new Response('', { status: 403 });
  try {
    const stat = fs.statSync(filePath);
    const resolved = stat.isDirectory() ? path.join(filePath, 'index.html') : filePath;
    const res = await net.fetch(pathToFileURL(resolved).toString());
    const type = MIME[path.extname(resolved).toLowerCase()];
    if (!type) return res;
    const headers = new Headers(res.headers);
    headers.set('Content-Type', type);
    return new Response(res.body, { status: res.status, headers });
  } catch (_e) {
    return new Response('', { status: 404 });
  }
}

function createWindow() {
  const ses = session.fromPartition(PROBE ? 'cattier-probe' : PARTITION);
  ses.protocol.handle(SCHEME, handleScheme);
  const icon = path.join(__dirname, 'icon.png');
  const win = new BrowserWindow({
    width: 1280,
    height: 960,
    minWidth: 640,
    minHeight: 480,
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    show: false,
    icon: fs.existsSync(icon) ? icon : undefined,
    title: 'Getting Even Cattier!',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      session: ses,
      backgroundThrottling: false,
      offscreen: PROBE,
    },
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => { if (!PROBE) win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => {
    try { if (LISTEN_HOST.test(new URL(url).hostname)) shell.openExternal(url); } catch { /* ignore */ }
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (ev, url) => {
    if (!String(url).startsWith(ORIGIN)) ev.preventDefault();
  });
  win.webContents.on('before-input-event', (_e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') win.setFullScreen(!win.isFullScreen());
    if (input.key === 'F12' && !app.isPackaged) win.webContents.toggleDevTools();
  });

  if (PROBE) {
    // Probe mode (CAT_PROBE=1): muted, offscreen, network refused; reports and exits.
    const online = [];
    ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => { online.push(d.url); cb({ cancel: true }); });
    win.webContents.setFrameRate(60);
    win.webContents.on('did-finish-load', async () => {
      const report = await win.webContents.executeJavaScript(`
        new Promise((ok) => {
          const t0 = Date.now();
          (function wait() {
            const g = window.phaserGame;
            if (g && g.scene && g.scene.isActive('SplashScreen')) {
              const F = window.CATTIER_FRONTS || {};
              ok({
                game: F.VERSION,
                kernel: window.CATTIER_KERNEL && window.CATTIER_KERNEL.VERSION,
                encore: window.CATTIER_ENCORE && window.CATTIER_ENCORE.VERSION,
                sectors: F.SECTOR_COUNT,
                phaser: window.Phaser && window.Phaser.VERSION,
                origin: location.origin,
                title: document.title,
                desk: !!window.dpsDesktop,
                saves: !!window.cattierSaves,
                encore2: window.CATTIER_ENCORE_II && window.CATTIER_ENCORE_II.VERSION,
                ach: window.CATTIER_ACH && window.CATTIER_ACH.total(),
                encore3: window.CATTIER_ENCORE_III && window.CATTIER_ENCORE_III.VERSION,
                encore4: window.CATTIER_ENCORE_IV && window.CATTIER_ENCORE_IV.VERSION,
                encore5: window.CATTIER_ENCORE_V && window.CATTIER_ENCORE_V.VERSION,
                poly: window.CATTIER_POLY && window.CATTIER_POLY.VERSION,
              });
            } else if (Date.now() - t0 > 30000) ok({ error: 'boot timeout' });
            else setTimeout(wait, 100);
          })();
        })`, true).catch((e) => ({ error: String(e) }));
      report.version = app.getVersion();
      report.packaged = app.isPackaged;
      report.online = online.length;
      process.stdout.write('PROBE ' + JSON.stringify(report) + '\n');
      app.exit(report.error ? 1 : 0);
    });
  }

  win.loadURL(`${ORIGIN}/`);
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
