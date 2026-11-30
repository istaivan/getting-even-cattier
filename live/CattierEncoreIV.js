// CattierEncoreIV.js — Getting Even Cattier! v3.94 "Encore IV: The Wolf Moon" (wrapped again by Encore V in v4.32).
// Fourteen new sectors (79-92) under a rising full moon: 10 new wolf craft,
// 5 named bosses with their own fire patterns, 6 new ground targets, 3 new
// hazards (howl waves, lunar eclipse, pack charges), wolf PACK FORMATIONS whose
// geometry is flown by a TinyGo Wasm module (go/main.go, JS twin in
// CattierPolyglot.js), named pack leaders (Rust wolf_callsign), a moon that
// swells sector by sector, drifting moon-mist, and a moon-phase sector card.
// All sprites are painted at runtime on canvases; terrains sit on polyasset bases.
// Additive only: this file wraps window.CATTIER_ENCORE_II in place (already
// wrapped by Encore III), handles sector 79+ and its own cg4_* keys, and defers
// everything else down the chain.
(function (g) {
  const VERSION = '4.32';
  const E2 = g.CATTIER_ENCORE_II;
  if (!E2) return;
  const ENC = () => g.CATTIER_ENCORE;
  const STG = () => g.CATTIER_ENCORE_STAGES;
  const K = () => g.CATTIER_KERNEL || {};
  const POLY = () => g.CATTIER_POLY;
  const FONT = "'Press Start 2P'";
  const FIRST = 79, LAST = 92;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dims = (s) => [s.sys.game.config.width, s.sys.game.config.height];
  const sfx = (n, s, a) => { const E = ENC(); if (E && E.sfx) E.sfx(n, s, a); };
  const alive = (s) => !!(s && s.sys && s.sys.isActive() && !s.gameOver && s.player && s.player.active);
  const fxLevel = () => { const E = ENC(); return E && E.prefs ? E.prefs.fx : 2; };
  const sectorOf = (scene) => { const b = scene && scene.currentBiome; return b ? b.index : 0; };
  const angTo = (x1, y1, x2, y2) => Math.atan2(y2 - y1, x2 - x1);

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function canvasTex(scene, key, w, h, paint) {
    if (!scene || !scene.textures || scene.textures.exists(key)) return;
    const ct = scene.textures.createCanvas(key, w, h);
    if (!ct) return;
    const c = ct.getContext();
    c.save(); paint(c, w, h); c.restore();
    ct.refresh();
  }

  // ------------------------------------------------------------ paint kit (Encore II/III kit + wolf, crescent, moon)
  const P = {
    ell(c, x, y, rx, ry, fill, stroke, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    poly(c, pts, fill, stroke, lw) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    rect(c, x, y, w, h, fill, stroke, lw, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r || 0); else c.rect(x, y, w, h); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    glow(c, x, y, r, col) { const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); },
    shade(c, x, y, rx, ry, a, b) { const gr = c.createLinearGradient(x - rx, y - ry, x + rx, y + ry); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; },
    eye(c, x, y, r, iris) { P.ell(c, x, y, r, r, '#fff', '#111', 2); P.ell(c, x, y + r * 0.25, r * 0.55, r * 0.55, iris || '#111'); P.ell(c, x - r * 0.25, y - r * 0.1, r * 0.2, r * 0.2, '#fff'); },
    mirror(c, w, fn) { fn(); c.save(); c.translate(w, 0); c.scale(-1, 1); fn(); c.restore(); },
    star(c, x, y, ro, ri, n, fill, stroke, lw, rot) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = (rot || -Math.PI / 2) + i * Math.PI / n, r = i % 2 ? ri : ro; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } P.poly(c, pts, fill, stroke, lw); },
    paw(c, x, y, s, col) { P.ell(c, x, y + s * 0.35, s * 0.55, s * 0.45, col); [[-0.55, -0.2], [-0.2, -0.55], [0.2, -0.55], [0.55, -0.2]].forEach(([dx, dy]) => P.ell(c, x + dx * s, y + dy * s, s * 0.2, s * 0.25, col)); },
    // Wolf head, nose DOWN (toward the player): ears up/back, long muzzle, glowing eyes.
    wolf(c, x, y, s, fur, dark, muzzle, iris) {
      [-1, 1].forEach((d) => {
        P.poly(c, [[x + d * 0.62 * s, y - 0.25 * s], [x + d * 0.78 * s, y - 1.08 * s], [x + d * 0.14 * s, y - 0.6 * s]], fur, dark, Math.max(2, s * 0.05));
        P.poly(c, [[x + d * 0.56 * s, y - 0.36 * s], [x + d * 0.68 * s, y - 0.86 * s], [x + d * 0.3 * s, y - 0.58 * s]], 'rgba(255,170,190,0.55)');
        P.poly(c, [[x + d * 0.66 * s, y - 0.1 * s], [x + d * 0.98 * s, y + 0.18 * s], [x + d * 0.6 * s, y + 0.3 * s]], fur, dark, Math.max(2, s * 0.04));
      });
      P.ell(c, x, y - 0.1 * s, 0.7 * s, 0.6 * s, fur, dark, Math.max(2, s * 0.05));
      P.ell(c, x, y + 0.42 * s, 0.34 * s, 0.46 * s, muzzle, dark, Math.max(2, s * 0.04));
      P.ell(c, x, y + 0.8 * s, 0.13 * s, 0.1 * s, '#0a0a10');
      c.strokeStyle = dark; c.lineWidth = Math.max(1.5, s * 0.03); c.beginPath(); c.moveTo(x, y + 0.88 * s); c.lineTo(x, y + 0.96 * s); c.stroke();
      [-1, 1].forEach((d) => { P.poly(c, [[x + d * 0.42 * s, y - 0.16 * s], [x + d * 0.14 * s, y - 0.02 * s], [x + d * 0.38 * s, y + 0.02 * s]], '#fff8c0', dark, Math.max(1.5, s * 0.025)); P.ell(c, x + d * 0.3 * s, y - 0.05 * s, 0.05 * s, 0.05 * s, iris || '#ffb000'); });
      P.glow(c, x - 0.3 * s, y - 0.05 * s, 0.22 * s, 'rgba(255,220,90,0.55)'); P.glow(c, x + 0.3 * s, y - 0.05 * s, 0.22 * s, 'rgba(255,220,90,0.55)');
    },
    crescent(c, x, y, r, fill, stroke, lw, off) { c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.arc(x + (off || r * 0.45), y - r * 0.12, r * 0.86, 0, Math.PI * 2, true); c.closePath(); c.fillStyle = fill; c.fill('evenodd'); if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } c.restore(); },
    moon(c, x, y, r, seed) {
      P.glow(c, x, y, r * 1.5, 'rgba(210,225,255,0.55)');
      const gr = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.7, '#dfe6f2'); gr.addColorStop(1, '#a8b4cc');
      P.ell(c, x, y, r, r, gr);
      const q = rng(seed || 3); for (let i = 0; i < 16; i++) { const a = q() * 6.283, d = q() * r * 0.8, cr = r * (0.05 + q() * 0.14); P.ell(c, x + Math.cos(a) * d, y + Math.sin(a) * d, cr, cr, 'rgba(120,135,165,0.35)', 'rgba(255,255,255,0.25)', 1.2); }
      [[-0.25, -0.1, 0.32, 0.22], [0.2, 0.25, 0.26, 0.18], [0.3, -0.35, 0.16, 0.12]].forEach(([dx, dy, rx, ry]) => P.ell(c, x + dx * r, y + dy * r, rx * r, ry * r, 'rgba(110,125,160,0.28)'));
    },
    chain(c, x1, y1, x2, y2, w, col, dark) { const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.floor(L / (w * 1.5))), a = Math.atan2(y2 - y1, x2 - x1); for (let i = 0; i <= n; i++) { const t = i / n; c.save(); c.translate(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t); c.rotate(a + (i % 2 ? Math.PI / 2 : 0)); P.ell(c, 0, 0, w, w * 0.55, null, dark, w * 0.5); P.ell(c, 0, 0, w, w * 0.55, null, col, w * 0.3); c.restore(); } },
  };

  // ------------------------------------------------------------ air craft (256px, nose DOWN)
  const AIR = [
    { name: 'MOONPUP SCOUT', tier: 'low', paint(c) {
      P.ell(c, 128, 150, 108, 40, P.shade(c, 128, 150, 108, 40, '#d8e0f0', '#5a6680'), '#141a2a', 5);
      for (let i = 0; i < 7; i++) P.ell(c, 40 + i * 29, 156, 6, 4, i % 2 ? '#9ad0ff' : '#fff0a0');
      P.wolf(c, 128, 118, 54, '#9aa4b8', '#1a2030', '#e8ecf4', '#ffb000');
      P.glow(c, 128, 196, 34, 'rgba(160,200,255,0.8)'); } },
    { name: 'HOWLER DRONE', tier: 'low', paint(c) {
      [0, 1, 2].forEach((i) => { c.strokeStyle = `rgba(190,210,255,${0.6 - i * 0.17})`; c.lineWidth = 6; c.beginPath(); c.arc(128, 128, 70 + i * 22, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); });
      P.ell(c, 128, 110, 76, 76, P.shade(c, 128, 110, 76, 76, '#4a5470', '#141828'), '#05070e', 5);
      P.ell(c, 128, 118, 50, 50, '#0a0c16', '#8a96b8', 4); P.ell(c, 128, 118, 30, 30, P.shade(c, 128, 118, 30, 30, '#5a6488', '#1a1e30')); P.ell(c, 128, 118, 10, 10, '#c0c8e8');
      P.mirror(c, 256, () => P.poly(c, [[70, 60], [62, 4], [104, 44]], '#3a4260', '#05070e', 4));
      P.glow(c, 128, 200, 30, 'rgba(255,220,120,0.8)'); } },
    { name: 'SILVER PAW SKIFF', tier: 'low', paint(c) {
      P.ell(c, 128, 160, 70, 58, P.shade(c, 128, 160, 70, 58, '#f4f6ff', '#8890a8'), '#202434', 5);
      [[-64, -40], [-24, -86], [24, -86], [64, -40]].forEach(([dx, dy]) => P.ell(c, 128 + dx, 150 + dy, 24, 30, P.shade(c, 128 + dx, 150 + dy, 24, 30, '#ffffff', '#9aa0b8'), '#202434', 4));
      P.ell(c, 128, 166, 30, 22, P.shade(c, 128, 166, 30, 22, '#9adfff', '#2a6aa0'), '#0a2030', 3);
      P.glow(c, 128, 226, 30, 'rgba(170,210,255,0.85)'); } },
    { name: 'FANG GUNSHIP', tier: 'mid', paint(c) {
      P.poly(c, [[128, 8], [196, 60], [210, 170], [128, 214], [46, 170], [60, 60]], P.shade(c, 128, 110, 80, 100, '#5a5e72', '#1e2030'), '#05060c', 5);
      P.mirror(c, 256, () => { P.poly(c, [[84, 160], [100, 250], [114, 166]], '#fffbe8', '#3a3020', 4); P.glow(c, 100, 236, 18, 'rgba(255,90,60,0.7)'); });
      P.wolf(c, 128, 96, 40, '#7a8098', '#0a0c14', '#c8ccd8', '#ff4020');
      [130, 150].forEach((y) => P.rect(c, 70, y, 116, 6, 'rgba(255,255,255,0.18)', null, 0, 3)); } },
    { name: 'CRESCENT CUTTER', tier: 'mid', spin: true, paint(c) {
      P.glow(c, 128, 128, 120, 'rgba(200,220,255,0.35)');
      P.crescent(c, 128, 128, 108, P.shade(c, 128, 128, 108, 108, '#ffffff', '#9ab0d8'), '#1a2a4a', 5, 56);
      P.ell(c, 70, 128, 24, 24, P.shade(c, 70, 128, 24, 24, '#ffe890', '#b08000'), '#402a00', 4); P.ell(c, 70, 128, 9, 9, '#402a00');
      for (let i = 0; i < 5; i++) { const a = Math.PI * 0.6 + i * 0.2; P.ell(c, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92, 5, 5, '#7af0ff'); } } },
    { name: 'WOLFSBANE BOMBER', tier: 'mid', paint(c) {
      for (let i = 0; i < 5; i++) { c.save(); c.translate(128, 120); c.rotate(i * Math.PI * 2 / 5 + Math.PI / 2); P.ell(c, 0, -62, 34, 60, P.shade(c, 0, -62, 34, 60, '#c070ff', '#4a108a'), '#1a0430', 4); P.ell(c, 0, -52, 8, 34, 'rgba(255,230,255,0.35)'); c.restore(); }
      P.ell(c, 128, 120, 36, 36, P.shade(c, 128, 120, 36, 36, '#ffe060', '#c08000'), '#402a00', 4);
      P.rect(c, 110, 150, 36, 70, '#3a3048', '#100818', 4, 10); P.ell(c, 128, 226, 18, 14, '#6a3a9a', '#100818', 3); P.glow(c, 128, 232, 26, 'rgba(210,140,255,0.85)'); } },
    { name: 'ECLIPSE INTERCEPTOR', tier: 'elite', paint(c) {
      P.glow(c, 128, 120, 124, 'rgba(255,200,120,0.6)');
      for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, l = i % 2 ? 108 : 124; c.strokeStyle = 'rgba(255,230,170,0.85)'; c.lineWidth = i % 2 ? 2 : 4; c.beginPath(); c.moveTo(128 + Math.cos(a) * 84, 120 + Math.sin(a) * 84); c.lineTo(128 + Math.cos(a) * l, 120 + Math.sin(a) * l); c.stroke(); }
      P.ell(c, 128, 120, 84, 84, '#06070c', '#ffe0a0', 4);
      P.wolf(c, 128, 116, 44, '#141824', '#000', '#22283a', '#ff3030');
      P.mirror(c, 256, () => { P.rect(c, 56, 196, 24, 50, '#20222e', '#000', 3, 6); P.glow(c, 68, 244, 18, 'rgba(255,90,60,0.9)'); }); } },
    { name: 'DIREWOLF DREADNOUGHT', tier: 'elite', paint(c) {
      P.rect(c, 70, 4, 116, 170, P.shade(c, 128, 90, 58, 85, '#4a5064', '#161a24'), '#04050a', 5, 22);
      P.mirror(c, 256, () => { P.poly(c, [[70, 30], [10, 70], [14, 150], [70, 130]], P.shade(c, 40, 90, 30, 60, '#3a4054', '#121620'), '#04050a', 4); [70, 110].forEach((y) => { P.rect(c, 18, y, 30, 12, '#22262f', '#000', 2, 4); P.glow(c, 22, y + 6, 12, 'rgba(255,170,60,0.8)'); }); });
      for (let i = 0; i < 4; i++) P.rect(c, 80, 24 + i * 34, 96, 8, 'rgba(200,210,240,0.2)', null, 0, 4);
      P.wolf(c, 128, 172, 62, '#6a7088', '#06080e', '#b8bcc8', '#ff2a10'); } },
    { name: 'LUNAR ALPHA', tier: 'ace', paint(c) {
      P.glow(c, 128, 128, 126, 'rgba(220,235,255,0.6)');
      P.crescent(c, 128, 56, 44, '#fff8d0', '#806010', 3, 26);
      P.wolf(c, 128, 136, 84, '#f2f4fa', '#2a3048', '#ffffff', '#30a0ff');
      P.ell(c, 128, 60, 9, 9, '#7af0ff', '#003', 2); } },
    { name: 'GREYMANE PHANTOM', tier: 'ace', paint(c) {
      for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8; P.ell(c, 128 + Math.cos(a) * 96, 110 + Math.sin(a) * 60, 26, 40, `rgba(140,${180 + i * 6},255,${0.18 + (i % 3) * 0.08})`); }
      P.glow(c, 128, 130, 110, 'rgba(120,200,255,0.5)');
      c.globalAlpha = 0.85; P.wolf(c, 128, 132, 80, '#a8c0e8', '#10203a', '#dce8ff', '#80ffe0'); c.globalAlpha = 1;
      for (let i = 0; i < 6; i++) P.ell(c, 70 + i * 23, 236 - (i % 2) * 8, 6, 12, 'rgba(160,220,255,0.5)'); } },
  ];
  const AIR_BY_TIER = { low: [], mid: [], elite: [], ace: [] };
  AIR.forEach((a, i) => { a.key = 'cg4_air' + String(i + 1).padStart(2, '0'); AIR_BY_TIER[a.tier].push(a.key); });

  // ------------------------------------------------------------ bosses (320px), kernel variants 12-16
  const BOSSES = [
    { name: 'MOONFANG PROWLER', pattern: 'fang', tint: 0xc8d4ff, paint(c) {
      P.poly(c, [[160, 316], [300, 200], [286, 40], [34, 40], [20, 200]], P.shade(c, 160, 170, 140, 140, '#5a6078', '#1a1e2c'), '#04050a', 6);
      P.mirror(c, 320, () => { P.poly(c, [[70, 210], [96, 316], [120, 220]], '#fffbe8', '#3a3020', 5); P.poly(c, [[30, 120], [6, 40], [70, 70]], '#2a2e3e', '#04050a', 4); P.glow(c, 96, 300, 26, 'rgba(255,80,60,0.7)'); });
      P.wolf(c, 160, 150, 100, '#8a90a8', '#06080e', '#d0d4e0', '#ff3010');
      for (let i = 0; i < 5; i++) P.rect(c, 90, 52 + i * 14, 140, 5, 'rgba(255,255,255,0.12)', null, 0, 3); } },
    { name: 'DEN MOTHER', pattern: 'litter', tint: 0xffc890, paint(c) {
      P.ell(c, 160, 170, 146, 120, P.shade(c, 160, 170, 146, 120, '#8a6a4a', '#3a2614'), '#140a04', 6);
      for (let i = 0; i < 5; i++) { const x = 70 + i * 45; P.ell(c, x, 262, 20, 16, '#1a0e06', '#d8a060', 3); P.glow(c, x, 262, 18, 'rgba(255,200,120,0.6)'); }
      P.wolf(c, 160, 140, 92, '#a88664', '#1a0e06', '#e8d4b8', '#ffb000');
      P.mirror(c, 320, () => P.wolf(c, 48, 230, 26, '#c8a888', '#1a0e06', '#f4e8d8', '#ffd000')); } },
    { name: 'ALPHA HOWLER', pattern: 'howl', tint: 0x90b8ff, paint(c) {
      [0, 1, 2, 3].forEach((i) => { c.strokeStyle = `rgba(150,190,255,${0.7 - i * 0.15})`; c.lineWidth = 8; c.beginPath(); c.arc(160, 160, 100 + i * 18, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); });
      P.ell(c, 160, 150, 120, 110, P.shade(c, 160, 150, 120, 110, '#3a4a70', '#0e1426'), '#020410', 6);
      P.wolf(c, 160, 150, 96, '#c0cce8', '#0a1020', '#ffffff', '#40c0ff');
      P.ell(c, 160, 252, 30, 18, '#020410', '#90b8ff', 4); P.glow(c, 160, 256, 40, 'rgba(140,190,255,0.8)'); } },
    { name: 'CHAIN BREAKER', pattern: 'chain', tint: 0xd0d0e0, paint(c) {
      P.rect(c, 40, 40, 240, 230, P.shade(c, 160, 155, 120, 115, '#6a6e7a', '#22242c'), '#06070a', 6, 30);
      P.mirror(c, 320, () => { P.chain(c, 40, 80, 0, 10, 14, '#c8ccd8', '#202228'); P.chain(c, 40, 240, 0, 316, 14, '#c8ccd8', '#202228'); P.rect(c, 26, 60, 34, 40, '#8a8e9a', '#06070a', 4, 6); P.rect(c, 26, 220, 34, 40, '#8a8e9a', '#06070a', 4, 6); });
      P.wolf(c, 160, 150, 86, '#4a4e5e', '#000', '#8a8e9e', '#ff5020');
      P.rect(c, 96, 226, 128, 26, '#a8acb8', '#06070a', 4, 8); for (let i = 0; i < 6; i++) P.ell(c, 108 + i * 21, 239, 5, 5, '#3a3c44'); } },
    { name: 'FENRIR, THE WOLF MOON', pattern: 'moon', tint: 0xeef2ff, paint(c) {
      P.moon(c, 160, 160, 150, 92);
      c.globalAlpha = 0.9; P.wolf(c, 160, 170, 104, '#2a3048', '#000', '#4a5270', '#ff2a10'); c.globalAlpha = 1;
      P.mirror(c, 320, () => P.chain(c, 30, 300, 100, 230, 10, '#d8dcea', '#1a1c24'));
      P.glow(c, 160, 160, 56, 'rgba(255,255,255,0.35)'); } },
  ];
  BOSSES.forEach((b, i) => { b.key = 'cg4_boss' + (i + 1); });

  // ------------------------------------------------------------ ground targets (no lettering anywhere)
  const GROUND = {
    low: [
      { key: 'cg4_g_den', w: 112, h: 112, paint(c) { P.ell(c, 56, 60, 50, 42, '#4a4038', '#1a140e', 4); P.ell(c, 56, 66, 26, 22, '#0a0604'); P.mirror(c, 112, () => { P.ell(c, 46, 62, 4, 3, '#ffd040'); P.glow(c, 46, 62, 9, 'rgba(255,210,60,0.8)'); }); const r = rng(81); for (let i = 0; i < 9; i++) P.ell(c, 14 + r() * 84, 18 + r() * 20, 6, 4, '#6a5e52', '#1a140e', 1.5); } },
      { key: 'cg4_g_totem', w: 112, h: 112, paint(c) { P.ell(c, 56, 56, 48, 48, 'rgba(150,180,255,0.18)', 'rgba(190,210,255,0.5)', 2); P.rect(c, 38, 14, 36, 84, P.shade(c, 56, 56, 18, 42, '#8a6a4a', '#3a2614'), '#140a04', 3, 6); P.wolf(c, 56, 40, 18, '#c8ccd8', '#141824', '#ffffff', '#40c0ff'); P.crescent(c, 56, 82, 10, '#fff4c0', '#806010', 2, 6); } },
    ],
    mid: [
      { key: 'cg4_g_moonwell', w: 112, h: 128, paint(c) { P.rect(c, 6, 10, 100, 110, '#3a4050', '#10141e', 4, 14); P.ell(c, 56, 64, 40, 40, '#141a2a', '#a0acc8', 4); P.glow(c, 56, 64, 38, 'rgba(200,220,255,0.75)'); P.moon(c, 56, 64, 18, 5); for (let i = 0; i < 4; i++) P.ell(c, 18 + i * 25, 112, 4, 4, i % 2 ? '#80ffe0' : '#ffd040'); } },
      { key: 'cg4_g_trap', w: 112, h: 128, paint(c) { P.rect(c, 6, 8, 100, 112, '#4a3a2a', '#1a1006', 4, 8); P.ell(c, 56, 64, 42, 42, null, '#a8acb8', 6); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; P.poly(c, [[56 + Math.cos(a) * 38, 64 + Math.sin(a) * 38], [56 + Math.cos(a + 0.18) * 22, 64 + Math.sin(a + 0.18) * 22], [56 + Math.cos(a - 0.18) * 22, 64 + Math.sin(a - 0.18) * 22]], '#d8dce8', '#202228', 1.5); } P.ell(c, 56, 64, 10, 10, '#806010', '#201000', 2); P.chain(c, 56, 108, 100, 120, 5, '#a8acb8', '#202228'); } },
    ],
    high: [
      { key: 'cg4_g_kennelfort', w: 256, h: 160, paint(c) { P.rect(c, 8, 40, 240, 112, P.shade(c, 128, 96, 120, 56, '#5a5e6e', '#22242e'), '#06070a', 5, 4); for (let i = 0; i < 12; i++) P.rect(c, 10 + i * 20, 28, 14, 16, '#5a5e6e', '#06070a', 3, 2); P.poly(c, [[96, 152], [96, 96], [128, 70], [160, 96], [160, 152]], '#1a1c24', '#a8acb8', 3); P.wolf(c, 128, 112, 18, '#a8acb8', '#06070a', '#d8dce8', '#ff3010'); P.mirror(c, 256, () => { P.rect(c, 20, 0, 26, 50, '#4a4e5e', '#06070a', 3, 4); P.glow(c, 33, 8, 18, 'rgba(200,220,255,0.7)'); }); } },
      { key: 'cg4_g_observatory', w: 256, h: 160, paint(c) { P.rect(c, 12, 70, 232, 82, '#3a4050', '#0a0c14', 5, 8); P.ell(c, 128, 74, 84, 66, P.shade(c, 128, 74, 84, 66, '#c8d0e0', '#5a6478'), '#0a0c14', 5); P.rect(c, 120, 10, 16, 70, '#0a0c14'); P.glow(c, 128, 18, 30, 'rgba(220,230,255,0.85)'); P.mirror(c, 256, () => { for (let i = 0; i < 3; i++) P.ell(c, 36 + i * 22, 118, 7, 7, '#80ffe0', '#0a0c14', 2); }); P.rect(c, 12, 146, 232, 8, '#ffd040', '#402a00', 2, 2); } },
    ],
  };

  // ------------------------------------------------------------ fx + sky textures
  function ensureFx(scene) {
    canvasTex(scene, 'cg4_fang', 18, 34, (c) => { P.poly(c, [[2, 2], [16, 2], [9, 32]], '#fffbe8', '#5a4020', 2); P.glow(c, 9, 10, 9, 'rgba(255,90,60,0.5)'); });
    canvasTex(scene, 'cg4_shard', 26, 26, (c) => { P.glow(c, 13, 13, 13, 'rgba(210,225,255,0.9)'); P.crescent(c, 13, 13, 9, '#ffffff', '#7a90c0', 1.5, 5); });
    canvasTex(scene, 'cg4_pup', 40, 40, (c) => { P.glow(c, 20, 22, 20, 'rgba(255,190,110,0.6)'); P.wolf(c, 20, 22, 13, '#c8a888', '#1a0e06', '#f4e8d8', '#ff8000'); });
    canvasTex(scene, 'cg4_link', 22, 22, (c) => { P.ell(c, 11, 11, 9, 6, null, '#202228', 5); P.ell(c, 11, 11, 9, 6, null, '#e0e4f0', 3); });
    canvasTex(scene, 'cg4_paw', 32, 32, (c) => P.paw(c, 16, 16, 13, '#cfe0ff'));
    canvasTex(scene, 'cg4_moon', 256, 256, (c) => P.moon(c, 128, 128, 84, 79));
    canvasTex(scene, 'cg4_runner', 180, 84, (c) => {
      P.glow(c, 140, 30, 40, 'rgba(160,190,255,0.45)');
      P.poly(c, [[10, 40], [40, 30], [70, 26], [110, 24], [134, 14], [146, 2], [150, 16], [166, 24], [178, 36], [160, 42], [146, 44], [130, 50], [146, 76], [134, 80], [114, 54], [80, 54], [56, 76], [44, 72], [56, 50], [34, 48], [6, 50]], '#0a0c16', '#7a8ab8', 2.5);
      P.ell(c, 156, 28, 4, 3, '#ffe060'); P.glow(c, 156, 28, 10, 'rgba(255,220,80,0.9)');
    });
    canvasTex(scene, 'cg4_mist', 512, 512, (c) => { const r = rng(4242); for (let i = 0; i < 40; i++) { const x = r() * 512, y = r() * 512, R = 40 + r() * 110; [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]].forEach(([dx, dy]) => P.glow(c, x + dx, y + dy, R, `rgba(180,195,235,${0.05 + r() * 0.08})`)); } });
    canvasTex(scene, 'cg4_dark', 1024, 1024, (c) => {
      c.fillStyle = 'rgba(2,3,10,1)'; c.fillRect(0, 0, 1024, 1024);
      c.globalCompositeOperation = 'destination-out';
      const gr = c.createRadialGradient(512, 512, 52, 512, 512, 100); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 1024, 1024); c.globalCompositeOperation = 'source-over';
      c.strokeStyle = 'rgba(200,215,255,0.25)'; c.lineWidth = 2; c.beginPath(); c.arc(512, 512, 92, 0, 6.283); c.stroke();
    });
  }
  let texturesReady = false;
  function ensureOwn(scene) {
    if (!scene || !scene.textures) return;
    AIR.forEach((a) => canvasTex(scene, a.key, 256, 256, a.paint));
    BOSSES.forEach((b) => canvasTex(scene, b.key, 320, 320, b.paint));
    Object.values(GROUND).forEach((list) => list.forEach((gt) => canvasTex(scene, gt.key, gt.w, gt.h, gt.paint)));
    ensureFx(scene);
    texturesReady = true;
  }

  // ------------------------------------------------------------ terrains 79-92 (polyasset bases, kaleidoscoped to tile)
  const S = 512;
  const BASES = { 79: 'pa_julia_79', 80: 'pa_crust_80', 81: 'pa_plasma_81', 82: 'pa_automata_82', 83: 'pa_ulam_83', 84: 'pa_voronoi_84', 85: 'pa_clifford_85',
    86: 'pa_crt_86', 87: 'pa_harmonic_87', 88: 'pa_starfield_88', 89: 'pa_ledger_89', 90: 'pa_silk_90', 91: 'pa_dither_91', 92: 'pa_quat_92' };
  function kaleido(scene, c, stem, smooth) {
    if (!stem || !scene.textures.exists(stem)) return false;
    const img = scene.textures.get(stem).getSourceImage();
    if (!img || !img.width) return false;
    c.imageSmoothingEnabled = smooth !== false;
    const h = S / 2;
    for (let qx = 0; qx < 2; qx++) for (let qy = 0; qy < 2; qy++) {
      c.save(); c.translate(qx * S, qy * S); c.scale(qx ? -1 : 1, qy ? -1 : 1);
      c.drawImage(img, 0, 0, img.width, img.height, 0, 0, h, h); c.restore();
    }
    c.imageSmoothingEnabled = true;
    return true;
  }
  function wash(c, col, a) { c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, S, S); c.globalAlpha = 1; }
  function scatter(c, r, n, fn) { for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S; [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]].forEach(([dx, dy]) => { if (x + dx > -90 && x + dx < S + 90 && y + dy > -90 && y + dy < S + 90) { c.save(); c.translate(x + dx, y + dy); fn(c, r, i); c.restore(); } }); } }
  const base = (c, s, i, fall, smooth) => { if (!kaleido(s, c, BASES[i], smooth)) wash(c, fall, 1); };
  const tinyStars = (c, r, n, a) => { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(255,255,255,${(a || 0.6) * (0.4 + r() * 0.6)})`; c.fillRect(r() * S, r() * S, 1 + (r() < 0.15), 1 + (r() < 0.15)); } };
  const pine = (k, r) => { const s = 0.6 + r() * 0.7; k.scale(s, s); P.ell(k, 4, 30, 22, 7, 'rgba(0,0,0,0.3)'); for (let i = 0; i < 3; i++) P.poly(k, [[0, -36 + i * 16], [-20 + i * 2, -6 + i * 16], [20 - i * 2, -6 + i * 16]], i % 2 ? '#14261e' : '#1a3226', '#060e0a', 2); P.rect(k, -3, 26, 6, 8, '#2a1a0e'); P.poly(k, [[0, -36], [-6, -24], [6, -24]], 'rgba(220,235,255,0.6)'); };
  const crater = (k, r) => { const R = 10 + r() * 26; P.ell(k, 0, 0, R, R * 0.85, 'rgba(60,70,95,0.45)', 'rgba(220,230,255,0.45)', 2); P.ell(k, R * 0.15, R * 0.15, R * 0.7, R * 0.55, 'rgba(20,24,40,0.35)'); };
  const pawTrail = (c, r, n, col) => { for (let t = 0; t < n; t++) { let x = r() * S, y = r() * S; const a = r() * 6.283; for (let i = 0; i < 9; i++) { c.save(); c.translate(((x % S) + S) % S, ((y % S) + S) % S); c.rotate(a + Math.PI / 2); P.paw(c, (i % 2 ? 7 : -7), 0, 6, col); c.restore(); x += Math.cos(a) * 26; y += Math.sin(a) * 26; } } };
  const flower = (k, r) => { const s = 0.6 + r() * 0.6; k.scale(s, s); for (let i = 0; i < 5; i++) { k.save(); k.rotate(i * 1.2566); P.ell(k, 0, -9, 5, 9, '#a050e8', '#2a0a4a', 1.5); k.restore(); } P.ell(k, 0, 0, 4, 4, '#ffe060'); };
  const TERRAIN = {
    79(c, r, s) { base(c, s, 79, '#0a0e1e'); wash(c, '#060a18', 0.5); tinyStars(c, r, 220); c.fillStyle = '#05070e'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(0, S * (0.3 + i * 0.33)); for (let x = 0; x <= S; x += 32) c.lineTo(x, S * (0.3 + i * 0.33) - Math.abs(Math.sin(x / 70 + i)) * 40); c.lineTo(S, S * (0.3 + i * 0.33) + 18); c.lineTo(0, S * (0.3 + i * 0.33) + 18); c.fill(); } scatter(c, r, 14, pine); },
    80(c, r, s) { base(c, s, 80, '#3a4258'); wash(c, '#2a3248', 0.5); scatter(c, r, 26, crater); scatter(c, r, 8, (k, r) => { k.rotate(r() * 6.3); P.poly(k, [[0, -14], [5, 10], [-5, 10]], '#fffbe8', '#3a3020', 2); }); },
    81(c, r, s) { base(c, s, 81, '#200a30'); wash(c, '#14082a', 0.45); scatter(c, r, 16, (k, r) => P.glow(k, 0, 0, 40 + r() * 60, `rgba(${r() < 0.5 ? '170,110,255' : '110,170,255'},0.32)`)); tinyStars(c, r, 160); scatter(c, r, 5, (k) => { P.ell(k, 0, 0, 16, 10, '#0a0612'); P.ell(k, -5, 0, 2.5, 2, '#ffd040'); P.ell(k, 5, 0, 2.5, 2, '#ffd040'); }); },
    82(c, r, s) { base(c, s, 82, '#1a1e2a', false); wash(c, '#10141e', 0.4); for (let i = 0; i < 3; i++) { const y = S * (0.17 + i * 0.33); c.fillStyle = 'rgba(200,210,235,0.18)'; c.fillRect(0, y - 26, S, 52); for (let x = 0; x < S; x += 32) P.rect(c, x + 4, y - 10, 24, 20, P.shade(c, x + 16, y, 12, 10, '#e8ecf4', '#7a8298'), '#141824', 2, 4); P.ell(c, (i * 173) % S, y, 14, 14, '#ffd040', '#402a00', 3); } },
    83(c, r, s) { base(c, s, 83, '#2a2e3a', false); wash(c, '#1a1e28', 0.4); for (let y = 0; y < S; y += 96) for (let x = 0; x < S; x += 128) { P.poly(c, [[x + 14, y + 44], [x + 64, y + 10], [x + 114, y + 44], [x + 114, y + 88], [x + 14, y + 88]], '#5a6078', '#0a0c14', 3); P.ell(c, x + 64, y + 70, 14, 16, '#06070c'); P.ell(c, x + 58, y + 66, 2.5, 2, '#ffd040'); P.ell(c, x + 70, y + 66, 2.5, 2, '#ffd040'); P.crescent(c, x + 64, y + 30, 8, '#fff4c0', null, 0, 5); } },
    84(c, r, s) { base(c, s, 84, '#1a2a1e'); wash(c, '#0e1a12', 0.45); for (let i = 0; i < 2400; i++) { c.fillStyle = `rgba(${40 + r() * 40},${90 + r() * 60},${50 + r() * 40},0.25)`; c.fillRect(r() * S, r() * S, 1, 3); } scatter(c, r, 40, flower); },
    85(c, r, s) { base(c, s, 85, '#0a0612'); wash(c, '#06040c', 0.4); tinyStars(c, r, 200); const cx = S / 2, cy = S / 2; P.glow(c, cx, cy, 220, 'rgba(255,190,110,0.5)'); P.ell(c, cx, cy, 110, 110, '#030206', 'rgba(255,230,180,0.9)', 5); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; P.rect(c, cx + Math.cos(a) * 150 - 9, cy + Math.sin(a) * 150 - 9, 18, 18, '#3a3448', '#ffd8a0', 2, 4); } },
    86(c, r, s) { base(c, s, 86, '#2a2a34', false); wash(c, '#1e1e28', 0.35); for (let y = 0; y < S; y += 128) for (let x = 0; x < S; x += 128) { P.rect(c, x + 4, y + 4, 120, 120, P.shade(c, x + 64, y + 64, 60, 60, '#5e5a52', '#2e2a26'), '#141210', 3, 6); [[12, 12], [116, 12], [12, 116], [116, 116]].forEach(([dx, dy]) => P.ell(c, x + dx, y + dy, 4, 4, '#a8a094', '#141210', 1)); } scatter(c, r, 9, (k, r) => P.glow(k, 0, 0, 26 + r() * 26, 'rgba(255,190,110,0.5)')); pawTrail(c, r, 3, 'rgba(255,230,200,0.3)'); },
    87(c, r, s) { base(c, s, 87, '#0a1028'); wash(c, '#060a1e', 0.4); tinyStars(c, r, 260, 0.8); P.moon(c, S / 2, S / 2, 150, 87); },
    88(c, r, s) { base(c, s, 88, '#04061a'); wash(c, '#020410', 0.35); tinyStars(c, r, 300); const L = [[0.2, 0.2], [0.3, 0.32], [0.42, 0.3], [0.55, 0.42], [0.5, 0.58], [0.62, 0.7], [0.75, 0.66], [0.82, 0.8], [0.38, 0.62], [0.26, 0.74]].map(([x, y]) => [x * S, y * S]); c.strokeStyle = 'rgba(170,200,255,0.5)'; c.lineWidth = 1.5; c.beginPath(); [0, 1, 2, 3, 4, 5, 6, 7].forEach((i, k) => (k ? c.lineTo(...L[i]) : c.moveTo(...L[i]))); c.moveTo(...L[4]); c.lineTo(...L[8]); c.lineTo(...L[9]); c.stroke(); L.forEach(([x, y], i) => P.glow(c, x, y, i % 3 ? 7 : 12, 'rgba(230,240,255,0.95)')); },
    89(c, r, s) { base(c, s, 89, '#1e1e26', false); wash(c, '#14141a', 0.45); for (let i = 0; i < 4; i++) { const y0 = r() * S; P.chain(c, -20, y0, S + 20, y0 + (r() - 0.5) * 160, 11, '#a8acb8', '#1a1c22'); } scatter(c, r, 4, (k) => { P.rect(k, -16, -16, 32, 32, '#6a6e7a', '#06070a', 3, 4); P.ell(k, 0, 0, 7, 7, '#000'); }); },
    90(c, r, s) { base(c, s, 90, '#2a1838'); const gr = c.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(255,120,90,0.35)'); gr.addColorStop(0.5, 'rgba(120,70,160,0.35)'); gr.addColorStop(1, 'rgba(255,120,90,0.35)'); c.fillStyle = gr; c.fillRect(0, 0, S, S); tinyStars(c, r, 90); pawTrail(c, r, 6, 'rgba(20,10,30,0.55)'); },
    91(c, r, s) { base(c, s, 91, '#262634', false); wash(c, '#1a1a26', 0.35); for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) { P.rect(c, x + 2, y + 2, 60, 60, ((x + y) / 64) % 2 ? '#3a3a4a' : '#32324a', '#0a0a12', 2, 2); } for (let i = 0; i < 2; i++) { const y = S * (0.25 + i * 0.5); for (let x = 0; x < S; x += 32) P.rect(c, x, y - 12, 22, 24, '#5a5a6e', '#0a0a12', 2, 2); } scatter(c, r, 6, (k, r) => P.glow(k, 0, 0, 30 + r() * 20, 'rgba(180,200,255,0.4)')); },
    92(c, r, s) { base(c, s, 92, '#04061a'); wash(c, '#020410', 0.4); tinyStars(c, r, 200, 0.9); P.moon(c, S / 2, S / 2, 210, 92); c.globalAlpha = 0.5; P.wolf(c, S / 2, S / 2 + 10, 120, '#1a2034', null, '#2a3048', '#ff2a10'); c.globalAlpha = 1; },
  };
  function ensureTerrain4(scene, biome) {
    const key = biome.terrainKey;
    if (scene.textures.exists(key)) return true;
    const painter = TERRAIN[biome.index];
    canvasTex(scene, key, S, S, (c) => { if (painter) painter(c, rng(biome.index * 7919), scene); else wash(c, '#0a0e1e', 1); });
    return true;
  }
  const PROFILES = {
    79: { weather: 'stars', amb: 'lunar', night: true }, 80: { weather: 'motes', amb: 'lunar', night: true }, 81: { weather: 'stars', amb: 'space', night: true },
    82: { weather: 'motes', amb: 'hum', night: true }, 83: { weather: 'snow', amb: 'lunar', night: true }, 84: { weather: 'leaves', amb: 'wind', night: true },
    85: { weather: 'stars', amb: 'pulsar', night: true, lightning: true }, 86: { weather: 'embers', amb: 'hum' }, 87: { weather: 'stars', amb: 'lunar', night: true },
    88: { weather: 'stars', amb: 'space', night: true }, 89: { weather: 'snow', amb: 'lunar', night: true, lightning: true }, 90: { weather: 'leaves', amb: 'wind' },
    91: { weather: 'snow', amb: 'lunar', night: true }, 92: { weather: 'stars', amb: 'lunar', night: true, lightning: true },
  };

  // ------------------------------------------------------------ wolf packs (Go formations) + names (Rust)
  let curScene = null, packPending = 0, packLeader = false, packCount = 0, wolfCount = 0;
  const PACK_KINDS = ['VEE', 'WEDGE', 'CRESCENT', 'PINCER', 'RING', 'ECHELON'];
  const runSeed = (scene) => { const st = scene && scene._enc4; return st ? st.seed : 1; };
  const packSeed = (scene, n) => (runSeed(scene) + Math.imul(n + 1, 0x85EBCA6B)) >>> 0;
  function packSizeFor(sector) { const k = K(); return k.pack_size ? k.pack_size(sector) : Math.min(7, 3 + Math.floor((sector - FIRST) / 3)); }
  function packOffsets(kindIdx, sector) {
    const PL = POLY(), n = Math.max(3, packSizeFor(sector)), seed = packSeed(curScene, packCount++);
    const pts = PL && PL.pack ? PL.pack(kindIdx, n, seed) : [{ x: 0, y: 0 }];
    packPending = pts.length; packLeader = true;
    if (curScene && curScene._enc4) curScene._enc4.packs++;
    return pts.map((p) => ({ x: p.x * 1.15, y: p.y * 1.1 }));
  }
  function nameWolf(scene, e) {
    const PL = POLY(), st = scene._enc4; if (!PL || !st || !PL.wolfCallsign) return;
    const cs = PL.wolfCallsign((st.seed ^ Math.imul(++wolfCount, 0x27D4EB2D)) >>> 0);
    e.setData('cg4Callsign', cs);
    if (st.tags.length >= 2) return;
    const t = scene.add.text(e.x, e.y - 60, cs, { fontFamily: FONT, fontSize: '8px', fill: '#d8e4ff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(60).setAlpha(0.95);
    st.tags.push({ e, t, born: scene.time.now });
  }

  // ------------------------------------------------------------ fire patterns
  function shoot(scene, x, y, ang, speed, key, scale, tint) {
    const b = scene.enemyBullets.create(x, y, key || 'enemyBullet');
    if (!b) return null;
    scene.physics.velocityFromRotation(ang, speed, b.body.velocity);
    b.setScale(scale || 1.3).setDepth(3);
    if (tint) b.setTint(tint).setBlendMode(1);
    if (key && key !== 'enemyBullet') b.setRotation(ang - Math.PI / 2);
    return b;
  }
  const PATTERNS = {
    fang: { delay: 720, fire(s, ib, st) {
      st.n = (st.n || 0) + 1; sfx('growl', s);
      const aim = angTo(ib.x, ib.y, s.player.x, s.player.y);
      [-1, 1].forEach((side) => { for (let i = 0; i < 4; i++) shoot(s, ib.x + side * 64, ib.y + 120, aim - side * (0.05 + i * 0.07), 230 + i * 26, 'cg4_fang', 1.3); });
      if (st.n % 4 === 0) { for (let i = -6; i <= 6; i++) shoot(s, ib.x + i * 30, ib.y + 90, Math.PI / 2, 200, 'cg4_fang', 1.2); }
    } },
    litter: { delay: 1550, fire(s, ib, st) {
      sfx('howl', s, false);
      for (let i = 0; i < 3; i++) { const b = shoot(s, ib.x + (i - 1) * 90, ib.y + 110, Math.PI / 2 + (i - 1) * 0.5, 150, 'cg4_pup', 1.0); if (b && s._enc4) s._enc4.homers.push({ b, life: 1.3 }); }
      if (((st.n = (st.n || 0) + 1) % 3) === 0) for (let k = 0; k < 14; k++) shoot(s, ib.x, ib.y + 60, k * Math.PI / 7, 160, null, 1.3, 0xffc890);
    } },
    howl: { delay: 1500, fire(s, ib, st) {
      sfx('howl', s, true);
      const n = 30, aim = angTo(ib.x, ib.y, s.player.x, s.player.y);
      for (let ring = 0; ring < 2; ring++) s.time.delayedCall(ring * 260, () => {
        if (!ib.active || !alive(s)) return;
        for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n + ring * Math.PI / n; let d = Math.atan2(Math.sin(a - aim - (ring ? 0.5 : -0.5)), Math.cos(a - aim - (ring ? 0.5 : -0.5))); if (Math.abs(d) < 0.32) continue; shoot(s, ib.x, ib.y + 40, a, 150 + s.wave * 0.7, null, 1.35, 0x90b8ff); }
      });
    } },
    chain: { delay: 105, fire(s, ib, st) {
      st.t = (st.t || 0) + 0.105; st.n = (st.n || 0) + 1;
      const sw = Math.sin(st.t * 0.9) * 1.05;
      [-1, 1].forEach((side) => shoot(s, ib.x + side * 110, ib.y + 60, Math.PI / 2 + side * sw, 260, 'cg4_link', 1.2));
      if (st.n % 9 === 0) sfx('chain', s);
      if (st.n % 30 === 0) { const aim = angTo(ib.x, ib.y, s.player.x, s.player.y); for (let k = -3; k <= 3; k++) shoot(s, ib.x, ib.y + 90, aim + k * 0.1, 300, 'cg4_link', 1.4); }
    } },
    moon: { delay: 900, fire(s, ib, st) {
      st.n = (st.n || 0) + 1;
      const aim = angTo(ib.x, ib.y, s.player.x, s.player.y), sp = st.n % 2 ? 0 : 0.09;
      for (let i = 0; i < 11; i++) shoot(s, ib.x, ib.y + 40, aim - 1.05 + i * 0.21 + sp, 200, 'cg4_shard', 1.25);
      if (st.n % 6 === 0) { sfx('howl', s, true); s.time.delayedCall(600, () => { if (!ib.active || !alive(s)) return; for (let k = 0; k < 28; k++) shoot(s, ib.x, ib.y + 30, k * Math.PI * 2 / 28, 165, 'cg4_shard', 1.3); }); }
      if (st.n % 9 === 0) { sfx('stampede', s); const [W] = dims(s); for (let k = 0; k < 5; k++) s.time.delayedCall(k * 140, () => { if (!ib.active || !alive(s)) return; shoot(s, rand(40, W - 40), -10, Math.PI / 2, 300, 'cg4_fang', 1.4); }); }
    } },
  };

  function warning(scene, def, cs) {
    const [W, H] = dims(scene), y = H * 0.33;
    const c = scene.add.container(0, y).setDepth(225).setAlpha(0);
    const band = scene.add.graphics();
    const drawBand = (ph) => { band.clear(); band.fillStyle(0x000000, 0.74).fillRect(0, -54, W, 108); for (let x = -60; x < W + 60; x += 46) { band.fillStyle(0xcfdcff, 0.95); band.fillCircle(x + ph, -46, 6); band.fillCircle(x - ph + 23, 46, 6); } };
    const t1 = scene.add.text(W / 2, -16, 'WARNING', { fontFamily: FONT, fontSize: '26px', fill: '#ff3030', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    const t2 = scene.add.text(W / 2, 14, def.name, { fontFamily: FONT, fontSize: '12px', fill: '#' + def.tint.toString(16).padStart(6, '0'), stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    const t3 = scene.add.text(W / 2, 32, cs ? 'PACK LEADER ' + cs : '', { fontFamily: FONT, fontSize: '8px', fill: '#d8e4ff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    c.add([band, t1, t2, t3]);
    const o = { ph: 0 };
    scene.tweens.add({ targets: o, ph: 46, duration: 500, repeat: 5, onUpdate: () => drawBand(o.ph) });
    scene.tweens.add({ targets: t1, alpha: 0.25, duration: 180, yoyo: true, repeat: 7 });
    scene.tweens.add({ targets: c, alpha: 1, duration: 200, yoyo: true, hold: 2300, onComplete: () => c.destroy() });
    sfx('klaxon', scene);
  }
  function onIntBossSpawn4(scene, ib) {
    const def = BOSSES[parseInt(String(ib.texture.key).slice(8), 10) - 1]; if (!def) return;
    ib.setBlendMode(0).setScale(ib.scaleX * 2.8).setData('cg4Boss', def.name).setData('cgxName', def.name);
    if (ib.body && ib.setImmovable) ib.setImmovable(true);
    scene.time.delayedCall(1850, () => { if (ib.active) scene.tweens.add({ targets: ib, y: 104, duration: 1100, ease: 'Sine.easeOut' }); });
    const old = ib.getData('shootTimer'); if (old) old.remove();
    const pat = PATTERNS[def.pattern], pst = {};
    const t = scene.time.addEvent({ delay: Math.max(95, pat.delay - Math.max(0, sectorOf(scene) - FIRST) * 8), loop: true, callback: () => { if (ib.active && ib.y > 40 && alive(scene)) pat.fire(scene, ib, pst); } });
    ib.setData('shootTimer', t);
    const PL = POLY(), st = scene._enc4;
    const cs = PL && PL.wolfCallsign && st ? PL.wolfCallsign((st.seed ^ 0xB055 ^ Math.imul(++wolfCount, 0x27D4EB2D)) >>> 0) : '';
    if (cs) ib.setData('cg4Callsign', cs);
    warning(scene, def, cs);
    sfx('howl', scene, true);
    if (fxLevel() >= 2 && ib.preFX) { try { ib.preFX.addGlow(def.tint, 3, 0, false, 0.1, 10); } catch (e) {} }
    const st2 = scene._enc2; if (st2) st2.bosses.push(ib);
  }

  // ------------------------------------------------------------ hazards 10-12
  const HAZARD_NAMES = { 10: 'HOWL WAVES', 11: 'LUNAR ECLIPSE', 12: 'PACK CHARGES' };
  const hit = (scene) => { const S2 = STG(); if (S2) S2.hazardHit(scene); };
  // 10: a sine-shaped sound front sweeps down the screen; the only safe passage is its gap.
  function howlWaves(scene, sector) {
    const [W] = dims(scene), st = scene._enc4;
    const n = sector >= 86 ? 2 : 1;
    sfx('howl', scene, true);
    for (let k = 0; k < n; k++) scene.time.delayedCall(k * 1500, () => {
      if (!scene._enc4 || !alive(scene)) return;
      const gx = clamp(k === 0 ? rand(W * 0.2, W * 0.8) : W - scene.player.x, 90, W - 90);
      st.waves.push({ y: -30, gx, gw: 120 - Math.min(30, (sector - FIRST) * 2), ph: rand(0, 6), amp: 18 + (sector - FIRST), speed: 150 + (sector - FIRST) * 5, gfx: scene.add.graphics().setDepth(57).setBlendMode(1) });
    });
  }
  // 11: the moon goes dark - only a spotlight around the player; moon shards rain through the dark.
  function eclipse(scene, sector) {
    const [W, H] = dims(scene), st = scene._enc4;
    if (st.dark) return;
    sfx('eclipse', scene);
    const sc = (2.2 * Math.max(W, H)) / 1024;
    const img = scene.add.image(scene.player.x, scene.player.y, 'cg4_dark').setDepth(55).setScale(sc).setAlpha(0);
    st.dark = { img, life: 6.5 + Math.min(2, (sector - FIRST) * 0.15) };
    scene.tweens.add({ targets: img, alpha: 0.86, duration: 900 });
    const shards = 6 + Math.min(8, sector - FIRST);
    for (let i = 0; i < shards; i++) scene.time.delayedCall(1100 + i * 380, () => {
      if (!scene._enc4 || !alive(scene)) return;
      const b = shoot(scene, rand(30, W - 30), -12, Math.PI / 2 + rand(-0.2, 0.2), 170 + rand(0, 60), 'cg4_shard', 1.4);
      if (b) b.setDepth(58).setBlendMode(1);
    });
  }
  // 12: a lane is flagged, paws drum, then a pack of wolf silhouettes charges across it. Shootable.
  function packCharge(scene, sector) {
    const [W, H] = dims(scene), st = scene._enc4;
    const y = clamp(scene.player.y + rand(-50, 50), H * 0.45, H - 60), dir = Math.random() < 0.5 ? 1 : -1;
    const lane = scene.add.rectangle(W / 2, y, W, 64, 0xb0c4ff, 0.12).setDepth(56).setStrokeStyle(2, 0xd8e4ff, 0.6);
    const arrow = scene.add.text(dir > 0 ? 30 : W - 30, y, dir > 0 ? '>>>' : '<<<', { fontFamily: FONT, fontSize: '16px', fill: '#d8e4ff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(56);
    scene.tweens.add({ targets: [lane, arrow], alpha: { from: 1, to: 0.25 }, duration: 130, yoyo: true, repeat: 4 });
    sfx('stampede', scene);
    scene.time.delayedCall(1100, () => {
      lane.destroy(); arrow.destroy();
      if (!scene._enc4 || !alive(scene)) return;
      const n = 4 + Math.min(4, ((sector - FIRST) / 3) | 0);
      for (let i = 0; i < n; i++) scene.time.delayedCall(i * 170, () => {
        if (!scene._enc4) return;
        const img = scene.add.image(dir > 0 ? -90 : W + 90, y + rand(-18, 18), 'cg4_runner').setDepth(57).setFlipX(dir < 0).setScale(0.9);
        st.runners.push({ img, vx: dir * (520 + (sector - FIRST) * 12), bob: rand(0, 6) });
        if (i === 0) sfx('growl', scene);
      });
    });
  }
  function hazard4(scene, b) {
    if (!scene || !scene._enc4 || !b || !alive(scene)) return;
    if (b.hazard === 10) howlWaves(scene, b.index); else if (b.hazard === 11) eclipse(scene, b.index); else if (b.hazard === 12) packCharge(scene, b.index);
  }
  function tickHazards(scene, dt) {
    const st = scene._enc4, p = scene.player, [W, H] = dims(scene), live = alive(scene);
    st.waves = st.waves.filter((o) => {
      o.y += o.speed * dt; o.ph += dt * 3;
      const yAt = (x) => o.y + Math.sin(x / 70 + o.ph) * o.amp;
      o.gfx.clear();
      [[12, 0x90b8ff, 0.3], [3, 0xffffff, 0.9]].forEach(([lw, col, al]) => {
        o.gfx.lineStyle(lw, col, al);
        let pen = false;
        for (let x = 0; x <= W; x += 12) { const inGap = Math.abs(x - o.gx) < o.gw / 2; if (inGap) { if (pen) o.gfx.strokePath(); pen = false; continue; } if (!pen) { o.gfx.beginPath(); o.gfx.moveTo(x, yAt(x)); pen = true; } else o.gfx.lineTo(x, yAt(x)); }
        if (pen) o.gfx.strokePath();
      });
      if (live && Math.abs(p.y - yAt(p.x)) < 12 && Math.abs(p.x - o.gx) > o.gw / 2 - 8) hit(scene);
      if (o.y > H + 60) { o.gfx.destroy(); return false; }
      return true;
    });
    if (st.dark) {
      const d = st.dark; d.life -= dt;
      if (live) d.img.setPosition(p.x, p.y);
      if (d.life <= 0 && !d.fading) { d.fading = true; scene.tweens.add({ targets: d.img, alpha: 0, duration: 900, onComplete: () => d.img.destroy() }); }
      if (d.life <= -1) st.dark = null;
    }
    const shots = [].concat(scene.bullets ? scene.bullets.getChildren() : [], scene.optionBullets ? scene.optionBullets.getChildren() : []);
    st.runners = st.runners.filter((o) => {
      const im = o.img; im.x += o.vx * dt; o.bob += dt * 18; im.y += Math.sin(o.bob) * 1.2;
      let dead = false;
      for (const sh of shots) if (sh.active && Math.abs(sh.x - im.x) < 60 && Math.abs(sh.y - im.y) < 30) { sh.destroy(); dead = true; break; }
      if (dead) {
        scene.score += 120; if (scene.updateHighScoreText) scene.updateHighScoreText();
        if (scene.displayScore) { try { scene.displayScore(im.x, im.y, 120, { fontSize: '16px' }); } catch (e) {} }
        ENC() && ENC().burst(scene, im.x, im.y, 0.35); sfx('growl', scene);
        im.destroy(); return false;
      }
      if (live && Math.abs(p.x - im.x) < 62 && Math.abs(p.y - im.y) < 26) hit(scene);
      if ((o.vx > 0 && im.x > W + 120) || (o.vx < 0 && im.x < -120)) { im.destroy(); return false; }
      return true;
    });
    st.homers = st.homers.filter((o) => {
      const b = o.b; if (!b.active || !b.body) return false;
      o.life -= dt; if (o.life <= 0 || !live) return false;
      const a = angTo(b.x, b.y, p.x, p.y), sp = Math.hypot(b.body.velocity.x, b.body.velocity.y) || 150;
      const cur = Math.atan2(b.body.velocity.y, b.body.velocity.x); let d = Math.atan2(Math.sin(a - cur), Math.cos(a - cur));
      const na = cur + clamp(d, -2.4 * dt, 2.4 * dt);
      b.body.velocity.x = Math.cos(na) * sp; b.body.velocity.y = Math.sin(na) * sp; b.setRotation(na - Math.PI / 2);
      return true;
    });
  }

  // ------------------------------------------------------------ sky, moon-phase sector card
  function applySky(scene) {
    const st = scene._enc4; if (!st) return;
    const s = sectorOf(scene), on = s >= FIRST, fx = fxLevel();
    st.on = on;
    st.moon.setVisible(on && fx >= 1); st.mist.setVisible(on && fx >= 1);
    if (on) {
      st.moonTarget = 0.45 + 1.35 * clamp((s - FIRST) / (LAST - FIRST), 0, 1);
      const s3 = scene._enc3;
      if (s3) { s3.on = true; s3.stars1.setVisible(fx >= 1); s3.stars2.setVisible(fx >= 1); s3.dogstar.setVisible(false); }
    }
  }
  function onSector4(scene, b) {
    const st = scene._enc4; if (!st) return;
    applySky(scene);
    const [W] = dims(scene);
    sfx('stinger', scene, b.index);
    scene.time.delayedCall(350, () => { sfx('howl', scene, b.index === LAST); sfx('moonchime', scene); });
    const idx = b.index - FIRST, PL = POLY();
    const kind = (st.seed + b.index) % 6, n = Math.max(3, packSizeFor(b.index));
    const preview = PL && PL.pack ? PL.pack(kind, n, (st.seed ^ b.index) >>> 0) : [];
    const flown = PL && PL.state && PL.state.pack === 'wasm' ? 'GO WASM' : 'JS TWIN';
    const w = 600, h = 156;
    const c = scene.add.container(W / 2, 214 + h / 2 - 22).setDepth(181).setAlpha(0);
    const bg = scene.add.rectangle(0, 0, w, h, 0x000814, 0.7).setStrokeStyle(2, 0xb8c8ff, 0.85);
    const txt = scene.add.text(0, -h / 2 + 18, 'ENCORE IV  -  THE WOLF MOON  -  SECTOR ' + b.index + ' / ' + LAST, { fontFamily: FONT, fontSize: '10px', fill: '#e4ecff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    const gfx = scene.add.graphics();
    c.add([bg, gfx, txt]);
    const sp = (w - 80) / 13, y0 = -h / 2 + 56, r = 13;
    for (let i = 0; i < 14; i++) {
      const x = -w / 2 + 40 + i * sp, ph = (i + 1) / 14;
      gfx.fillStyle(0xeef2ff, i <= idx ? 1 : 0.3).fillCircle(x, y0, r);
      if (ph < 1) gfx.fillStyle(0x000814, 0.94).fillCircle(x + 2 * r * ph + 1, y0, r + 0.5);
      if (i === idx) gfx.lineStyle(2, 0xffd27a, 1).strokeCircle(x, y0, r + 5);
    }
    const cur = scene.add.image(-w / 2 + 40 + idx * sp, y0 - 26, 'cg4_paw').setScale(0.6).setTint(0xffd27a); c.add(cur);
    scene.tweens.add({ targets: cur, y: y0 - 32, duration: 360, yoyo: true, repeat: 6 });
    const px = -w / 2 + 120, py = h / 2 - 34;
    gfx.lineStyle(1, 0x3a4a7a, 0.8).strokeRect(px - 90, py - 26, 180, 50);
    preview.forEach((pt, i) => gfx.fillStyle(i === 0 ? 0xffd27a : 0xcfdcff, 1).fillCircle(px + pt.x * 0.55, py + 12 + pt.y * 0.22, i === 0 ? 4 : 3));
    c.add(scene.add.text(px + 110, py - 12, 'PACK FORMATION  ' + PACK_KINDS[kind] + '  x' + preview.length, { fontFamily: FONT, fontSize: '8px', fill: '#cfdcff' }).setOrigin(0, 0.5));
    c.add(scene.add.text(px + 110, py + 6, 'FLOWN BY ' + flown + '  (go/main.go)', { fontFamily: FONT, fontSize: '7px', fill: '#8aa0d8' }).setOrigin(0, 0.5));
    scene.tweens.add({ targets: c, alpha: 1, duration: 350, yoyo: true, hold: 2900, delay: 500, onComplete: () => c.destroy() });
  }

  // ------------------------------------------------------------ attach / tick
  function attach4(scene) {
    if (!scene || !scene.add) return;
    ensureOwn(scene); wrapFronts();
    curScene = scene; packPending = 0; packCount = 0; wolfCount = 0;
    const [W, H] = dims(scene);
    const st = scene._enc4 = { seed: ((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0) || 1, waves: [], runners: [], homers: [], tags: [], dark: null, packs: 0, on: false, moonTarget: 0.45, moonScale: 0.45, lastT: scene.time.now };
    st.mist = scene.add.tileSprite(W / 2, H / 2, W, H, 'cg4_mist').setDepth(-1.45).setAlpha(0.7).setVisible(false);
    st.moon = scene.add.image(W * 0.78, H * 0.17, 'cg4_moon').setDepth(-1.52).setScale(0.45).setVisible(false);
    scene.events.once('shutdown', () => { if (st.dark && st.dark.img) st.dark.img.destroy(); scene._enc4 = null; if (curScene === scene) curScene = null; });
  }
  function tick4(scene, t) {
    const st = scene._enc4; if (!st) return;
    const dt = Math.min(0.05, Math.max(0, (t - st.lastT) / 1000)); st.lastT = t;
    if (st.on) {
      if (fxLevel() >= 1) { st.mist.tilePositionY -= 0.35; st.mist.tilePositionX += 0.12; }
      st.moonScale += (st.moonTarget - st.moonScale) * Math.min(1, dt * 0.7);
      st.moon.setScale(st.moonScale * (1 + Math.sin(t / 900) * 0.015)).setAlpha(st.dark ? 0.25 : 0.95);
    }
    st.tags = st.tags.filter((o) => { const age = scene.time.now - (o.born || 0); if (!o.e.active || age > 4200) { o.t.destroy(); return false; } if (age > 3400) o.t.setAlpha(0.95 * (4200 - age) / 800); o.t.setPosition(o.e.x, o.e.y - o.e.displayHeight * 0.55 - 10); return true; });
    tickHazards(scene, dt);
  }

  // ------------------------------------------------------------ wrap Fronts formations for wolf packs
  let frontsWrapped = false;
  function wrapFronts() {
    const F = g.CATTIER_FRONTS;
    if (frontsWrapped || !F || !F.formationForWave || !F.formationOffsets) return;
    frontsWrapped = true;
    const oFor = F.formationForWave, oOff = F.formationOffsets;
    F.formationForWave = function (wave) {
      const sec = curScene ? sectorOf(curScene) : wave;
      if (sec >= FIRST && wave >= 2 && Math.random() < 0.6) return 'pack_' + ((Math.random() * 6) | 0);
      return oFor.call(F, wave);
    };
    F.formationOffsets = function (kind) {
      if (typeof kind === 'string' && kind.indexOf('pack_') === 0) return packOffsets(parseInt(kind.slice(5), 10) || 0, curScene ? sectorOf(curScene) : FIRST);
      packPending = 0;
      return oOff.call(F, kind);
    };
  }
  wrapFronts();

  // ------------------------------------------------------------ wrap Encore II (and so Encore III) in place
  const O = Object.assign({}, E2);
  const isOwn = (key, pre) => typeof key === 'string' && key.indexOf(pre) === 0;
  Object.assign(E2, {
    preload(scene) {
      O.preload(scene);
      if (!scene || !scene.load) return;
      Object.values(BASES).forEach((k) => { if (!scene.textures.exists(k)) scene.load.image(k, 'assets/polyasset/' + k + '.png'); });
    },
    ensureTextures(scene) { O.ensureTextures(scene); ensureOwn(scene); },
    ensureTerrain(scene, biome) {
      if (scene && scene.textures && biome && biome.index >= FIRST) return ensureTerrain4(scene, biome);
      return O.ensureTerrain(scene, biome);
    },
    profileFor(biome) {
      const p = biome && PROFILES[biome.index];
      return p ? Object.assign({ weather: 'none', amb: 'lunar', lightning: false, night: false }, p) : O.profileFor(biome);
    },
    airKeyFor(scene, tier, wave, sector) {
      if (sector >= FIRST && scene && scene.textures) {
        if (!texturesReady) ensureOwn(scene);
        if (packPending > 0) { const list = tier === 'low' ? AIR_BY_TIER.low : AIR_BY_TIER.mid; return list[(Math.random() * list.length) | 0]; }
        if (Math.random() < 0.74) { const list = AIR_BY_TIER[tier] || AIR_BY_TIER.low; return list[(Math.random() * list.length) | 0]; }
      }
      return O.airKeyFor(scene, tier, wave, sector);
    },
    intBossKeyFor(wave, sector) {
      if (sector >= FIRST) {
        const kern = K();
        const v = kern.miniboss_variant ? kern.miniboss_variant(sector) : ((sector - FIRST) % 5) + 12;
        const d = BOSSES[v - 12]; return d ? d.key : BOSSES[0].key;
      }
      return O.intBossKeyFor(wave, sector);
    },
    groundKeyFor(scene, tier) {
      if (sectorOf(scene) >= FIRST) {
        if (!texturesReady) ensureOwn(scene);
        if (Math.random() < 0.75) { const list = GROUND[tier] || GROUND.low; return list[(Math.random() * list.length) | 0].key; }
      }
      return O.groundKeyFor(scene, tier);
    },
    onAirSpawn(scene, e) {
      const inPack = packPending > 0;
      if (inPack) packPending--;
      if (!e || !e.texture || !isOwn(e.texture.key, 'cg4_air')) return O.onAirSpawn(scene, e);
      const i = parseInt(e.texture.key.slice(7), 10), a = AIR[i - 1]; if (!a) return;
      e.setScale(e.scaleX * 3.05).setBlendMode(0).setData('cg4Type', i).setData('cgxName', a.name);
      if (a.tier === 'ace') e.setTint(0xf0f4ff); else if (a.tier === 'elite') e.setTint(0xe8ecff); else e.clearTint();
      if (inPack) { e.setData('cg4Pack', 1); if (packLeader) { packLeader = false; e.setTint(0xfff0c0); nameWolf(scene, e); if (Math.random() < 0.5) sfx('howl', scene, false); } }
      else if (a.tier === 'ace') nameWolf(scene, e);
      if (a.spin) scene.tweens.add({ targets: e, angle: e.angle + 360, duration: 1100, repeat: -1 });
    },
    onGroundSpawn(scene, gt) {
      if (!gt || !gt.texture || !isOwn(String(gt.texture.key), 'cg4_g_')) return O.onGroundSpawn(scene, gt);
      const hi = gt.width > 200;
      gt.setBlendMode(0).setScale(hi ? 1.5 : 0.8).setData('cgx', true).setData('cg4', true);
      try { const r = 40; gt.body.setCircle(r, gt.width / 2 - r, gt.height / 2 - r); } catch (e) {}
    },
    onIntBossSpawn(scene, ib) {
      if (!ib || !ib.texture || !isOwn(String(ib.texture.key), 'cg4_boss')) return O.onIntBossSpawn(scene, ib);
      onIntBossSpawn4(scene, ib);
    },
    onSector(scene, b) {
      if (b && b.index >= FIRST) return onSector4(scene, b);
      applySky(scene);
      return O.onSector(scene, b);
    },
    hazard(scene, b) {
      if (b && b.hazard >= 10) return hazard4(scene, b);
      return O.hazard(scene, b);
    },
    attach(scene) { O.attach(scene); attach4(scene); },
    tick(scene, t) { O.tick(scene, t); tick4(scene, t); },
  });

  g.CATTIER_ENCORE_IV = {
    VERSION, FIRST, LAST, AIR, BOSSES, GROUND, HAZARD_NAMES, PATTERNS, TERRAIN, BASES, PROFILES, PACK_KINDS,
    ensureTextures: ensureOwn, onSector: onSector4, hazard: hazard4, packOffsets, original: O,
  };
})(typeof window !== 'undefined' ? window : globalThis);
