// CattierEncoreV.js — Getting Even Cattier! v4.32 "Encore V: The Pound Singularity".
// Fourteen new sectors (93-106) falling toward a black-hole dog pound: 10 new void
// craft, 5 named bosses with their own fire patterns, 6 new ground targets, 3 new
// hazards (gravity wells, event-horizon rings, spaghetti streams), INFALL SPIRAL
// formations and a gravity pull whose integer maths is HAND-WRITTEN WEBASSEMBLY
// (wat/singularity.wat, assembled by wat2wasm; JS twin in CattierPolyglot.js),
// a black hole that swells sector by sector with a turning accretion disk, light
// streaks, and a redshift sector card.
// All sprites are painted at runtime on canvases; terrains sit on polyasset bases.
// Additive only: this file wraps window.CATTIER_ENCORE_II in place (already
// wrapped by Encore III and IV), handles sector 93+ and its own cg5_* keys, and
// defers everything else down the chain.
(function (g) {
  const VERSION = '4.32';
  const E2 = g.CATTIER_ENCORE_II;
  if (!E2) return;
  const ENC = () => g.CATTIER_ENCORE;
  const STG = () => g.CATTIER_ENCORE_STAGES;
  const K = () => g.CATTIER_KERNEL || {};
  const POLY = () => g.CATTIER_POLY;
  const ACH = () => g.CATTIER_ACH;
  const FONT = "'Press Start 2P'";
  const FIRST = 93, LAST = 106;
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

  // ------------------------------------------------------------ paint kit (house kit + pound dog, black hole, disk, lens)
  const P = {
    ell(c, x, y, rx, ry, fill, stroke, lw) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    poly(c, pts, fill, stroke, lw) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    rect(c, x, y, w, h, fill, stroke, lw, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r || 0); else c.rect(x, y, w, h); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    glow(c, x, y, r, col) { const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); },
    shade(c, x, y, rx, ry, a, b) { const gr = c.createLinearGradient(x - rx, y - ry, x + rx, y + ry); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; },
    mirror(c, w, fn) { fn(); c.save(); c.translate(w, 0); c.scale(-1, 1); fn(); c.restore(); },
    star(c, x, y, ro, ri, n, fill, stroke, lw, rot) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = (rot || -Math.PI / 2) + i * Math.PI / n, r = i % 2 ? ri : ro; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } P.poly(c, pts, fill, stroke, lw); },
    paw(c, x, y, s, col) { P.ell(c, x, y + s * 0.35, s * 0.55, s * 0.45, col); [[-0.55, -0.2], [-0.2, -0.55], [0.2, -0.55], [0.55, -0.2]].forEach(([dx, dy]) => P.ell(c, x + dx * s, y + dy * s, s * 0.2, s * 0.25, col)); },
    bone(c, x, y, l, w, fill, stroke) { P.rect(c, x - l / 2, y - w / 2, l, w, fill, stroke, 2, w / 2); [-1, 1].forEach((d) => [-1, 1].forEach((e) => P.ell(c, x + d * l / 2, y + e * w * 0.45, w * 0.55, w * 0.55, fill, stroke, 2))); },
    // Pound dog head, nose DOWN: floppy ears (or pricked when ears='prick'), jowls, tag on a collar.
    dog(c, x, y, s, fur, dark, iris, ears, tag) {
      const lw = Math.max(2, s * 0.05);
      if (ears === 'prick') [-1, 1].forEach((d) => P.poly(c, [[x + d * 0.6 * s, y - 0.2 * s], [x + d * 0.74 * s, y - 1.0 * s], [x + d * 0.18 * s, y - 0.62 * s]], fur, dark, lw));
      else [-1, 1].forEach((d) => { c.save(); c.translate(x + d * 0.62 * s, y - 0.32 * s); c.rotate(d * 0.35); P.ell(c, 0, 0.42 * s, 0.24 * s, 0.6 * s, dark, '#000', lw * 0.6); c.restore(); });
      P.ell(c, x, y - 0.06 * s, 0.68 * s, 0.62 * s, fur, dark, lw);
      P.ell(c, x, y + 0.44 * s, 0.4 * s, 0.36 * s, P.shade(c, x, y + 0.44 * s, 0.4 * s, 0.36 * s, '#f4ece0', '#b8a890'), dark, lw * 0.8);
      P.ell(c, x, y + 0.42 * s, 0.15 * s, 0.11 * s, '#0a0a10');
      c.strokeStyle = dark; c.lineWidth = Math.max(1.5, s * 0.03); c.beginPath(); c.moveTo(x - 0.18 * s, y + 0.66 * s); c.quadraticCurveTo(x, y + 0.76 * s, x + 0.18 * s, y + 0.66 * s); c.stroke();
      [-1, 1].forEach((d) => { P.ell(c, x + d * 0.27 * s, y - 0.1 * s, 0.13 * s, 0.13 * s, '#fff', dark, Math.max(1.5, s * 0.025)); P.ell(c, x + d * 0.27 * s, y - 0.06 * s, 0.07 * s, 0.07 * s, iris || '#2a1a10'); P.ell(c, x + d * 0.24 * s, y - 0.12 * s, 0.025 * s, 0.025 * s, '#fff'); });
      if (tag) { c.strokeStyle = '#c02020'; c.lineWidth = Math.max(2, s * 0.08); c.beginPath(); c.arc(x, y - 0.2 * s, 0.66 * s, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); P.ell(c, x, y + 0.5 * s, 0.12 * s, 0.12 * s, tag, '#402a00', Math.max(1, s * 0.02)); }
    },
    // Black hole with a tilted accretion disk and a photon ring. Back half of the disk is drawn first.
    hole(c, x, y, r, tilt, hot, cool) {
      const disk = (front) => {
        for (let k = 0; k < 7; k++) {
          const rr = r * (1.35 + k * 0.24), a = 0.85 - k * 0.1;
          c.save(); c.translate(x, y); c.scale(1, tilt || 0.32);
          c.beginPath(); c.arc(0, 0, rr, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
          c.strokeStyle = k % 2 ? (cool || `rgba(255,140,60,${a})`) : (hot || `rgba(255,236,170,${a})`); c.lineWidth = r * 0.22; c.stroke(); c.restore();
        }
      };
      P.glow(c, x, y, r * 3.2, 'rgba(255,170,90,0.35)');
      disk(false);
      P.ell(c, x, y, r * 1.12, r * 1.12, null, 'rgba(255,240,200,0.95)', Math.max(2, r * 0.08));
      P.ell(c, x, y, r, r, '#000');
      disk(true);
      c.save(); c.translate(x, y); c.beginPath(); c.arc(0, -r * 0.05, r * 1.18, Math.PI * 1.08, Math.PI * 1.92); c.strokeStyle = 'rgba(255,230,180,0.75)'; c.lineWidth = Math.max(2, r * 0.07); c.stroke(); c.restore();
    },
    lens(c, x, y, r, col) { for (let i = 0; i < 4; i++) P.ell(c, x, y, r * (1 + i * 0.18), r * (1 + i * 0.18), null, col || `rgba(170,210,255,${0.5 - i * 0.1})`, 2); },
    swirl(c, x, y, r, arms, col, lw) { c.strokeStyle = col; c.lineWidth = lw || 3; for (let a = 0; a < arms; a++) { c.beginPath(); for (let t = 0; t <= 1.001; t += 0.04) { const ang = a * Math.PI * 2 / arms + t * 4.2, rr = r * (1 - t * 0.85); const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr; t ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); } },
  };

  // ------------------------------------------------------------ air craft (256px, nose DOWN)
  const AIR = [
    { name: 'POUND PUP PROBE', tier: 'low', paint(c) {
      P.ell(c, 128, 150, 104, 42, P.shade(c, 128, 150, 104, 42, '#c8b8e8', '#4a3a70'), '#140a2a', 5);
      for (let i = 0; i < 6; i++) P.ell(c, 48 + i * 32, 156, 6, 4, i % 2 ? '#ff9a50' : '#fff0a0');
      P.dog(c, 128, 114, 52, '#c89a68', '#3a2210', '#2a1a10', 'flop', '#ffd040');
      P.glow(c, 128, 198, 34, 'rgba(255,170,90,0.8)'); } },
    { name: 'KIBBLE COMET', tier: 'low', paint(c) {
      for (let i = 0; i < 8; i++) P.glow(c, 128 + Math.sin(i) * 10, 40 + i * 14, 34 - i * 3, `rgba(255,${150 + i * 10},80,${0.35 - i * 0.03})`);
      P.ell(c, 128, 160, 62, 56, P.shade(c, 128, 160, 62, 56, '#b07040', '#4a2410'), '#1a0a04', 5);
      [[-24, -14], [18, -22], [-6, 18], [28, 14], [-30, 22]].forEach(([dx, dy]) => P.ell(c, 128 + dx, 160 + dy, 9, 7, '#6a3a18', '#1a0a04', 2));
      P.mirror(c, 256, () => { P.ell(c, 104, 150, 9, 9, '#fff', '#1a0a04', 2); P.ell(c, 104, 153, 4.5, 4.5, '#1a0a04'); });
      P.glow(c, 128, 220, 28, 'rgba(255,220,120,0.85)'); } },
    { name: 'TAG DRONE', tier: 'low', spin: true, paint(c) {
      P.glow(c, 128, 128, 116, 'rgba(255,210,90,0.35)');
      P.ell(c, 128, 128, 84, 84, P.shade(c, 128, 128, 84, 84, '#ffe890', '#a07010'), '#402a00', 6);
      P.ell(c, 128, 54, 14, 14, '#05040a', '#402a00', 4);
      P.paw(c, 128, 136, 34, '#6a4800');
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.ell(c, 128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70, 4, 4, '#fff8d0'); } } },
    { name: 'COLLAPSAR CORGI', tier: 'mid', paint(c) {
      P.ell(c, 128, 120, 110, 96, P.shade(c, 128, 120, 110, 96, '#ffb070', '#a04a10'), '#2a1004', 5);
      P.ell(c, 128, 150, 70, 52, '#fff4e4', '#2a1004', 3);
      P.dog(c, 128, 112, 58, '#f0a060', '#3a1a06', '#1a0a04', 'prick', '#80d0ff');
      P.mirror(c, 256, () => { P.rect(c, 40, 196, 26, 48, '#3a2a40', '#0a0410', 3, 6); P.glow(c, 53, 242, 18, 'rgba(160,120,255,0.9)'); }); } },
    { name: 'REDSHIFT RACER', tier: 'mid', paint(c) {
      for (let i = 0; i < 6; i++) { c.strokeStyle = `rgba(255,${60 + i * 25},${40 + i * 10},${0.55 - i * 0.07})`; c.lineWidth = 8 - i; c.beginPath(); c.moveTo(60 + i * 8, 0); c.lineTo(100 + i * 4, 120); c.moveTo(196 - i * 8, 0); c.lineTo(156 - i * 4, 120); c.stroke(); }
      P.poly(c, [[128, 250], [182, 120], [170, 40], [128, 20], [86, 40], [74, 120]], P.shade(c, 128, 130, 60, 110, '#ff5a40', '#5a0a10'), '#1a0204', 5);
      P.dog(c, 128, 130, 34, '#5a3a2a', '#0a0402', '#ff3030', 'prick', null);
      P.ell(c, 128, 200, 16, 22, P.shade(c, 128, 200, 16, 22, '#ffd0a0', '#ff5a20'), '#1a0204', 3); } },
    { name: 'TIDAL TERRIER', tier: 'mid', paint(c) {
      for (let i = 0; i < 4; i++) P.ell(c, 128, 128 + i * 8, 116 - i * 10, 44 - i * 6, null, `rgba(120,220,255,${0.5 - i * 0.1})`, 4);
      P.ell(c, 128, 124, 70, 90, P.shade(c, 128, 124, 70, 90, '#e8e0d0', '#7a6a58'), '#1a140c', 5);
      [[-30, -40, 22], [26, 10, 18], [-12, 40, 14]].forEach(([dx, dy, r]) => P.ell(c, 128 + dx, 124 + dy, r, r * 0.8, '#5a3a20'));
      P.dog(c, 128, 132, 46, '#e8dcc8', '#2a1a10', '#1a0a04', 'prick', '#ffd040'); } },
    { name: 'ERGOSPHERE BULLDOG', tier: 'elite', paint(c) {
      P.glow(c, 128, 128, 124, 'rgba(200,120,255,0.45)');
      P.swirl(c, 128, 128, 120, 3, 'rgba(220,170,255,0.6)', 5);
      P.ell(c, 128, 132, 92, 76, P.shade(c, 128, 132, 92, 76, '#b8a08a', '#4a3a2a'), '#0a0604', 6);
      P.dog(c, 128, 120, 62, '#c8b098', '#1a120a', '#3a1a08', 'flop', '#c02020');
      P.mirror(c, 256, () => { P.poly(c, [[70, 170], [76, 196], [86, 172]], '#fff', '#1a120a', 2); }); } },
    { name: 'LENSING LURCHER', tier: 'elite', paint(c) {
      P.lens(c, 128, 128, 92, 'rgba(160,220,255,0.55)');
      P.poly(c, [[128, 254], [150, 150], [176, 20], [128, 50], [80, 20], [106, 150]], P.shade(c, 128, 130, 50, 120, '#9aa8c8', '#2a3048'), '#05070e', 5);
      P.dog(c, 128, 196, 32, '#b0b8d0', '#10141e', '#2a60ff', 'flop', null);
      [70, 110].forEach((y) => P.rect(c, 108, y, 40, 8, 'rgba(200,230,255,0.45)', null, 0, 4));
      P.mirror(c, 256, () => P.glow(c, 86, 34, 18, 'rgba(160,220,255,0.9)')); } },
    { name: 'HAWKING HOUND', tier: 'ace', paint(c) {
      P.hole(c, 128, 70, 30, 0.34);
      const q = rng(9300); for (let i = 0; i < 14; i++) { const a = q() * 6.28, d = 40 + q() * 70; P.ell(c, 128 + Math.cos(a) * d, 70 + Math.sin(a) * d * 0.6, 2.5, 2.5, 'rgba(255,240,200,0.9)'); }
      P.dog(c, 128, 158, 78, '#2a2a3a', '#000', '#ffb030', 'prick', '#ffd040');
      P.glow(c, 128, 158, 90, 'rgba(255,180,90,0.25)'); } },
    { name: 'EVENT HORIZON HUSKY', tier: 'ace', paint(c) {
      P.glow(c, 128, 128, 126, 'rgba(140,200,255,0.55)');
      P.ell(c, 128, 128, 116, 116, null, 'rgba(255,230,180,0.9)', 6);
      P.ell(c, 128, 128, 104, 104, '#020208');
      P.dog(c, 128, 132, 76, '#e8eef8', '#20283a', '#40c8ff', 'prick', '#80ffe0');
      P.mirror(c, 256, () => P.poly(c, [[80, 108], [104, 96], [104, 120]], '#3a4a60')); } },
  ];
  const AIR_BY_TIER = { low: [], mid: [], elite: [], ace: [] };
  AIR.forEach((a, i) => { a.key = 'cg5_air' + String(i + 1).padStart(2, '0'); AIR_BY_TIER[a.tier].push(a.key); });


  // ------------------------------------------------------------ named bosses (320px)
  const BOSSES = [
    { name: 'THE DOGCATCHER', pattern: 'net', tint: 0xc8e0a0, paint(c) {
      P.glow(c, 160, 170, 150, 'rgba(180,230,140,0.35)');
      P.rect(c, 40, 120, 240, 150, P.shade(c, 160, 195, 120, 75, '#6a7a5a', '#262e1e'), '#080a06', 6, 22);
      for (let i = 0; i < 9; i++) P.rect(c, 58 + i * 24, 140, 10, 110, '#a8b098', '#080a06', 2, 4);
      P.ell(c, 160, 96, 70, 62, P.shade(c, 160, 96, 70, 62, '#e8c8a0', '#8a6a4a'), '#140a04', 5);
      P.rect(c, 86, 40, 148, 34, '#3a4a2a', '#080a06', 4, 12); P.rect(c, 70, 66, 180, 14, '#2a3420', '#080a06', 3, 6);
      [-1, 1].forEach((d) => { P.ell(c, 160 + d * 24, 100, 9, 6, '#fff', '#140a04', 2); P.ell(c, 160 + d * 24, 101, 4, 4, '#203010'); });
      c.strokeStyle = '#140a04'; c.lineWidth = 4; c.beginPath(); c.moveTo(136, 132); c.lineTo(184, 132); c.stroke();
      P.mirror(c, 320, () => { c.strokeStyle = '#d8c8a0'; c.lineWidth = 8; c.beginPath(); c.moveTo(60, 150); c.lineTo(18, 300); c.stroke(); P.ell(c, 24, 290, 34, 26, 'rgba(200,230,170,0.15)', '#d8e8c0', 3); for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(24 + k * 12, 266); c.lineTo(24 + k * 12, 314); c.moveTo(-8, 290 + k * 9); c.lineTo(56, 290 + k * 9); c.lineWidth = 1.5; c.stroke(); } });
      P.ell(c, 160, 296, 18, 12, '#ffd040', '#402a00', 3); P.glow(c, 160, 296, 30, 'rgba(255,210,80,0.7)'); } },
    { name: 'ACCRETION BOWL', pattern: 'disk', tint: 0xffc880, paint(c) {
      P.glow(c, 160, 160, 158, 'rgba(255,170,80,0.45)');
      P.ell(c, 160, 176, 150, 108, P.shade(c, 160, 176, 150, 108, '#d0d8e8', '#4a5068'), '#06070c', 6);
      P.ell(c, 160, 160, 130, 86, '#12141e', '#e8ecf4', 4);
      P.swirl(c, 160, 160, 124, 5, 'rgba(255,200,120,0.85)', 7);
      P.swirl(c, 160, 160, 110, 5, 'rgba(255,240,200,0.6)', 3);
      const r = rng(9601); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 40 + r() * 80; P.ell(c, 160 + Math.cos(a) * d, 160 + Math.sin(a) * d * 0.66, 7, 5, '#8a5a2a', '#2a1406', 1.5); }
      P.ell(c, 160, 160, 34, 34, '#000', 'rgba(255,240,200,0.95)', 4);
      P.mirror(c, 320, () => P.paw(c, 54, 268, 22, '#ffd8a0')); } },
    { name: 'SPAGHETTI DACHSHUND', pattern: 'noodle', tint: 0xffe4a0, paint(c) {
      P.glow(c, 160, 160, 150, 'rgba(255,220,140,0.35)');
      c.lineCap = 'round';
      [[34, '#2a1406'], [26, '#a05a2a'], [10, '#d8905a']].forEach(([lw, col]) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let t = 0; t <= 1.001; t += 0.02) { const a = t * 9.5, rr = 140 - t * 110; const x = 160 + Math.cos(a) * rr, y = 160 + Math.sin(a) * rr * 0.8; t ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); });
      for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.4, rr = 128 - k * 22; P.rect(c, 160 + Math.cos(a) * rr - 6, 160 + Math.sin(a) * rr * 0.8, 12, 24, '#6a3a16', '#1a0a02', 2, 4); }
      c.lineCap = 'butt';
      P.dog(c, 160, 160, 52, '#b06a32', '#2a1406', '#3a1a08', 'flop', '#ffd040');
      P.ell(c, 160, 160, 74, 74, null, 'rgba(255,240,200,0.4)', 2); } },
    { name: 'QUASAR BARKER', pattern: 'jet', tint: 0x90d8ff, paint(c) {
      [[0, -1], [0, 1]].forEach(([, d]) => { const gr = c.createLinearGradient(160, 160, 160, 160 + d * 160); gr.addColorStop(0, 'rgba(200,240,255,0.95)'); gr.addColorStop(1, 'rgba(80,160,255,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(146, 160); c.lineTo(160 - 34, 160 + d * 160); c.lineTo(160 + 34, 160 + d * 160); c.lineTo(174, 160); c.fill(); });
      P.hole(c, 160, 160, 44, 0.3, 'rgba(200,240,255,0.85)', 'rgba(90,160,255,0.75)');
      P.dog(c, 160, 168, 50, '#d8e8ff', '#102040', '#40c8ff', 'prick', '#80ffe0');
      [0, 1, 2].forEach((i) => P.ell(c, 160, 160, 120 + i * 14, 120 + i * 14, null, `rgba(140,210,255,${0.5 - i * 0.14})`, 3)); } },
    { name: 'THE POUND SINGULARITY', pattern: 'singularity', tint: 0xfff0d8, paint(c) {
      P.glow(c, 160, 160, 160, 'rgba(255,200,140,0.5)');
      P.swirl(c, 160, 160, 156, 6, 'rgba(255,220,170,0.55)', 4);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.save(); c.translate(160 + Math.cos(a) * 118, 160 + Math.sin(a) * 118); c.rotate(a + Math.PI / 2); P.rect(c, -5, -26, 10, 52, '#b8bcc8', '#0a0a10', 2, 4); c.restore(); }
      P.hole(c, 160, 160, 62, 0.34);
      const r = rng(10601); for (let i = 0; i < 6; i++) { const a = i * 1.047 + r() * 0.3, d = 96; c.globalAlpha = 0.85; P.dog(c, 160 + Math.cos(a) * d, 160 + Math.sin(a) * d * 0.7, 14, '#e8dcc8', '#1a120a', '#000', i % 2 ? 'prick' : 'flop', null); c.globalAlpha = 1; }
      P.ell(c, 160, 160, 30, 30, '#000'); P.ell(c, 148, 156, 4, 4, '#ff2a10'); P.ell(c, 172, 156, 4, 4, '#ff2a10'); } },
  ];
  BOSSES.forEach((b, i) => { b.key = 'cg5_boss' + (i + 1); });

  // ------------------------------------------------------------ ground targets (no lettering anywhere)
  const GROUND = {
    low: [
      { key: 'cg5_g_kennelpod', w: 112, h: 112, paint(c) { P.glow(c, 56, 60, 54, 'rgba(160,140,255,0.35)'); P.ell(c, 56, 64, 46, 38, P.shade(c, 56, 64, 46, 38, '#b8b0d8', '#3a345a'), '#0a0816', 4); P.poly(c, [[34, 92], [34, 62], [56, 44], [78, 62], [78, 92]], '#0a0816', '#d8d0f8', 2); P.ell(c, 50, 74, 3, 2.5, '#ffd040'); P.ell(c, 62, 74, 3, 2.5, '#ffd040'); P.mirror(c, 112, () => P.ell(c, 14, 64, 5, 5, '#80ffe0', '#0a0816', 2)); } },
      { key: 'cg5_g_beacon', w: 112, h: 112, paint(c) { P.ell(c, 56, 56, 50, 50, 'rgba(255,170,90,0.12)', 'rgba(255,210,150,0.55)', 2); P.rect(c, 44, 30, 24, 64, P.shade(c, 56, 62, 12, 32, '#8a8ea0', '#2a2c38'), '#06070a', 3, 4); P.ell(c, 56, 28, 16, 16, '#ff9a40', '#402000', 3); P.glow(c, 56, 28, 28, 'rgba(255,170,80,0.85)'); P.bone(c, 56, 98, 40, 10, '#f4ece0', '#3a2a1a'); } },
    ],
    mid: [
      { key: 'cg5_g_lens', w: 112, h: 128, paint(c) { P.rect(c, 8, 16, 96, 104, '#2a3048', '#06070e', 4, 14); P.lens(c, 56, 64, 30, 'rgba(170,220,255,0.65)'); P.ell(c, 56, 64, 16, 16, '#000', 'rgba(255,240,210,0.9)', 3); P.glow(c, 56, 64, 44, 'rgba(160,210,255,0.4)'); for (let i = 0; i < 4; i++) P.ell(c, 20 + i * 24, 112, 4, 4, i % 2 ? '#80ffe0' : '#ffd040'); } },
      { key: 'cg5_g_bowl', w: 112, h: 128, paint(c) { P.ell(c, 56, 72, 50, 40, P.shade(c, 56, 72, 50, 40, '#d0d8e8', '#4a5068'), '#06070c', 4); P.ell(c, 56, 64, 40, 28, '#14161e', '#e8ecf4', 3); P.swirl(c, 56, 64, 36, 4, 'rgba(255,200,120,0.85)', 3); P.ell(c, 56, 64, 9, 9, '#000', 'rgba(255,240,200,0.95)', 2); const r = rng(9611); for (let i = 0; i < 8; i++) P.ell(c, 30 + r() * 52, 52 + r() * 24, 4, 3, '#8a5a2a'); } },
    ],
    high: [
      { key: 'cg5_g_pound', w: 256, h: 160, paint(c) { P.rect(c, 8, 44, 240, 108, P.shade(c, 128, 98, 120, 54, '#4a4e60', '#1a1c28'), '#06070a', 5, 6); for (let i = 0; i < 14; i++) P.rect(c, 20 + i * 16, 62, 6, 76, '#a8acb8', '#06070a', 1.5, 3); P.poly(c, [[8, 46], [128, 6], [248, 46]], '#2a2c3a', '#06070a', 4); P.hole(c, 128, 30, 12, 0.3); P.mirror(c, 256, () => { P.ell(c, 34, 100, 6, 5, '#ffd040'); P.glow(c, 34, 100, 14, 'rgba(255,210,60,0.8)'); }); P.rect(c, 8, 146, 240, 8, '#ff9a40', '#402000', 2, 2); } },
      { key: 'cg5_g_collider', w: 256, h: 160, paint(c) { P.rect(c, 10, 18, 236, 132, '#20243a', '#06070e', 4, 10); P.ell(c, 128, 84, 104, 56, null, '#8a90b0', 14); P.ell(c, 128, 84, 104, 56, null, '#d8e0ff', 3); P.glow(c, 128, 84, 46, 'rgba(160,210,255,0.6)'); P.ell(c, 128, 84, 14, 14, '#000', 'rgba(255,240,200,0.95)', 3); [0.4, 2.1, 3.9, 5.2].forEach((a) => P.glow(c, 128 + Math.cos(a) * 104, 84 + Math.sin(a) * 56, 12, 'rgba(255,220,140,0.95)')); P.mirror(c, 256, () => P.rect(c, 18, 26, 22, 22, '#3a3e58', '#06070e', 2, 4)); } },
    ],
  };

  // ------------------------------------------------------------ fx + sky textures
  function ensureFx(scene) {
    canvasTex(scene, 'cg5_kibble', 22, 22, (c) => { P.glow(c, 11, 11, 11, 'rgba(255,190,110,0.7)'); P.ell(c, 11, 11, 6, 5, '#8a5a2a', '#2a1406', 1.5); P.ell(c, 9, 9, 1.5, 1.5, '#d8a060'); });
    canvasTex(scene, 'cg5_noodle', 16, 36, (c) => { P.glow(c, 8, 18, 10, 'rgba(255,230,150,0.6)'); P.ell(c, 8, 18, 4, 16, '#ffe4a0', '#6a3a10', 1.5); });
    canvasTex(scene, 'cg5_net', 48, 48, (c) => { P.ell(c, 24, 24, 20, 20, 'rgba(200,230,170,0.15)', '#e0f0c8', 2.5); c.save(); c.beginPath(); c.arc(24, 24, 20, 0, 6.283); c.clip(); c.strokeStyle = 'rgba(220,240,200,0.8)'; c.lineWidth = 1.2; for (let k = 4; k < 48; k += 8) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, 48); c.moveTo(0, k); c.lineTo(48, k); c.stroke(); } c.restore(); });
    canvasTex(scene, 'cg5_spark', 18, 30, (c) => { P.glow(c, 9, 15, 9, 'rgba(140,210,255,0.9)'); P.ell(c, 9, 15, 3, 12, '#ffffff'); });
    canvasTex(scene, 'cg5_ring', 26, 26, (c) => { P.glow(c, 13, 13, 13, 'rgba(255,220,170,0.6)'); P.ell(c, 13, 13, 8, 8, null, '#fff0d8', 3); });
    canvasTex(scene, 'cg5_debris', 44, 44, (c) => { P.glow(c, 22, 22, 22, 'rgba(255,200,140,0.45)'); P.poly(c, [[6, 14], [26, 4], [40, 18], [34, 38], [12, 36]], '#5a5e70', '#ffe0b0', 2); P.bone(c, 22, 22, 18, 6, '#f4ece0', '#3a2a1a'); });
    canvasTex(scene, 'cg5_well', 160, 160, (c) => { P.glow(c, 80, 80, 80, 'rgba(170,120,255,0.5)'); P.swirl(c, 80, 80, 76, 4, 'rgba(210,180,255,0.75)', 4); P.ell(c, 80, 80, 22, 22, '#000', 'rgba(255,240,220,0.9)', 3); });
    canvasTex(scene, 'cg5_hole', 512, 512, (c) => P.hole(c, 256, 256, 70, 0.3));
    canvasTex(scene, 'cg5_disk', 512, 512, (c) => { P.swirl(c, 256, 256, 250, 7, 'rgba(255,200,130,0.28)', 10); P.swirl(c, 256, 256, 236, 7, 'rgba(255,240,210,0.22)', 3); });
    canvasTex(scene, 'cg5_streaks', 256, 512, (c) => { const r = rng(9393); for (let i = 0; i < 46; i++) { const x = r() * 256, y = r() * 512, l = 30 + r() * 120, a = 0.08 + r() * 0.22; const col = r() < 0.5 ? `rgba(255,170,130,${a})` : `rgba(170,200,255,${a})`; [[0], [512], [-512]].forEach(([dy]) => { const gr = c.createLinearGradient(x, y + dy, x, y + dy + l); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x, y + dy, 1.5, l); }); } });
    canvasTex(scene, 'cg5_paw', 32, 32, (c) => P.paw(c, 16, 16, 13, '#ffe0b0'));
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

  // ------------------------------------------------------------ terrains 93-106 (polyasset bases, kaleidoscoped to tile)
  const S = 512;
  const BASES = { 93: 'pa_starfield_93', 94: 'pa_julia_94', 95: 'pa_silk_95', 96: 'pa_plasma_96', 97: 'pa_harmonic_97', 98: 'pa_clifford_98', 99: 'pa_voronoi_99',
    100: 'pa_phyllotaxis_100', 101: 'pa_dither_101', 102: 'pa_ulam_102', 103: 'pa_automata_103', 104: 'pa_logistic_104', 105: 'pa_quat_105', 106: 'pa_julia_106' };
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
  const kibble = (k, r) => { k.rotate(r() * 6.3); P.ell(k, 0, 0, 6, 4.5, '#8a5a2a', '#2a1406', 1.5); P.glow(k, 0, 0, 12, 'rgba(255,200,140,0.35)'); };
  const kennel = (k, r) => { const s = 0.6 + r() * 0.6; k.scale(s, s); P.poly(k, [[-22, 20], [-22, -4], [0, -24], [22, -4], [22, 20]], '#4a4e66', '#0a0a14', 2.5); P.poly(k, [[-9, 20], [-9, 4], [0, -4], [9, 4], [9, 20]], '#05060c'); P.ell(k, -3, 10, 1.6, 1.4, '#ffd040'); P.ell(k, 3, 10, 1.6, 1.4, '#ffd040'); };
  const wavyLines = (c, r, n, col, lw, amp) => { c.strokeStyle = col; c.lineWidth = lw; for (let i = 0; i < n; i++) { const y0 = (i + 0.5) * S / n, ph = r() * 6.28; c.beginPath(); for (let x = 0; x <= S; x += 8) { const y = y0 + Math.sin(x / S * Math.PI * 4 + ph) * amp; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } };
  const TERRAIN = {
    93(c, r, s) { base(c, s, 93, '#04040e'); wash(c, '#020208', 0.45); tinyStars(c, r, 260); c.strokeStyle = 'rgba(255,220,170,0.5)'; c.lineWidth = 3; c.beginPath(); c.arc(S / 2, S * 1.4, S * 1.05, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); scatter(c, r, 9, kennel); },
    94(c, r, s) { base(c, s, 94, '#2a0a0a'); const gr = c.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(255,60,40,0.3)'); gr.addColorStop(0.5, 'rgba(120,20,40,0.35)'); gr.addColorStop(1, 'rgba(255,60,40,0.3)'); c.fillStyle = gr; c.fillRect(0, 0, S, S); for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, l = 20 + r() * 70; c.fillStyle = `rgba(255,${120 + r() * 80},${90 + r() * 60},0.45)`; c.fillRect(x, y, 1.5, l); if (y + l > S) c.fillRect(x, y - S, 1.5, l); } },
    95(c, r, s) { base(c, s, 95, '#1a1430'); wash(c, '#100a20', 0.4); tinyStars(c, r, 120); wavyLines(c, r, 6, 'rgba(192,32,32,0.75)', 5, 22); wavyLines(c, r, 6, 'rgba(255,230,160,0.55)', 2, 30); },
    96(c, r, s) { base(c, s, 96, '#1a0e06'); wash(c, '#0e0804', 0.35); const cx = S / 2, cy = S / 2; P.glow(c, cx, cy, 240, 'rgba(255,170,80,0.45)'); for (let i = 0; i < 6; i++) P.ell(c, cx, cy, 220 - i * 30, 220 - i * 30, null, i % 2 ? 'rgba(255,140,60,0.55)' : 'rgba(255,236,170,0.6)', 8); P.ell(c, cx, cy, 44, 44, '#000', 'rgba(255,240,200,0.95)', 4); scatter(c, r, 26, kibble); },
    97(c, r, s) { base(c, s, 97, '#0a0a1a'); wash(c, '#06060e', 0.45); tinyStars(c, r, 200); scatter(c, r, 60, kibble); scatter(c, r, 10, (k, r) => P.glow(k, 0, 0, 20 + r() * 20, 'rgba(255,250,220,0.45)')); },
    98(c, r, s) { base(c, s, 98, '#140a20'); wash(c, '#0a0614', 0.4); c.lineCap = 'round'; scatter(c, r, 12, (k, r) => { k.rotate(r() * 6.3); k.strokeStyle = 'rgba(200,160,110,0.7)'; k.lineWidth = 7; k.beginPath(); k.moveTo(0, 0); k.bezierCurveTo(20, -30, 50, 30, 80, -10); k.stroke(); k.strokeStyle = 'rgba(255,230,190,0.5)'; k.lineWidth = 2; k.stroke(); }); c.lineCap = 'butt'; tinyStars(c, r, 120); },
    99(c, r, s) { base(c, s, 99, '#101828'); wash(c, '#08101c', 0.35); for (let y = 0; y < S; y += 128) for (let x = 0; x < S; x += 128) { P.rect(c, x + 14, y + 14, 100, 100, '#2a3248', '#06080e', 3, 10); P.rect(c, x + 34, y + 34, 60, 70, '#06080e', '#8a90b0', 2, 8); P.swirl(c, x + 64, y + 68, 26, 3, 'rgba(170,140,255,0.8)', 2); } },
    100(c, r, s) { base(c, s, 100, '#06101a'); wash(c, '#040a12', 0.4); tinyStars(c, r, 160); for (let k = 0; k < 3; k++) { const R = 70 + k * 70; for (let i = 0; i < 10 + k * 6; i++) { const a = i / (10 + k * 6) * 6.283; const x = S / 2 + Math.cos(a) * R, y = S / 2 + Math.sin(a) * R; P.glow(c, x, y, 12, 'rgba(220,255,120,0.6)'); P.ell(c, x, y, 5, 5, '#d8f040', '#3a4a00', 1.5); } } },
    101(c, r, s) { base(c, s, 101, '#0a0612'); wash(c, '#06040a', 0.5); scatter(c, r, 14, (k, r) => P.glow(k, 0, 0, 50 + r() * 70, `rgba(${r() < 0.5 ? '120,60,160' : '60,40,120'},0.35)`)); tinyStars(c, r, 90); for (let x = 16; x < S; x += 64) P.rect(c, x, 0, 6, S, 'rgba(160,165,185,0.22)'); },
    102(c, r, s) { base(c, s, 102, '#14141e', false); wash(c, '#0c0c14', 0.4); for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) { c.save(); c.translate(x + 32, y + 32); c.rotate(((x + y) / 64) * 0.2); kennel(c, () => 0.5); c.restore(); } },
    103(c, r, s) { base(c, s, 103, '#0a0e18', false); wash(c, '#060a12', 0.4); c.strokeStyle = 'rgba(192,32,32,0.6)'; c.lineWidth = 3; for (let k = 0; k < S; k += 64) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, S); c.moveTo(0, k); c.lineTo(S, k); c.stroke(); } for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) P.ell(c, x, y, 6, 6, '#ffd040', '#402a00', 2); },
    104(c, r, s) { base(c, s, 104, '#040818'); wash(c, '#020410', 0.45); tinyStars(c, r, 160); for (let i = 0; i < 3; i++) { const x = S * (0.17 + i * 0.33); const gr = c.createLinearGradient(x - 20, 0, x + 20, 0); gr.addColorStop(0, 'rgba(80,160,255,0)'); gr.addColorStop(0.5, 'rgba(200,240,255,0.55)'); gr.addColorStop(1, 'rgba(80,160,255,0)'); c.fillStyle = gr; c.fillRect(x - 20, 0, 40, S); } },
    105(c, r, s) { base(c, s, 105, '#08060e'); wash(c, '#04030a', 0.4); tinyStars(c, r, 180); for (let i = 0; i < 6; i++) P.ell(c, S / 2, S / 2, 60 + i * 36, (60 + i * 36) * 0.62, null, `rgba(255,220,170,${0.55 - i * 0.07})`, 2); P.glow(c, S / 2, S / 2, 70, 'rgba(255,190,120,0.5)'); },
    106(c, r, s) { base(c, s, 106, '#020206'); wash(c, '#010104', 0.5); tinyStars(c, r, 220, 0.9); P.hole(c, S / 2, S / 2, 80, 0.32); scatter(c, r, 6, kennel); },
  };
  function ensureTerrain5(scene, biome) {
    const key = biome.terrainKey;
    if (scene.textures.exists(key)) return true;
    const painter = TERRAIN[biome.index];
    canvasTex(scene, key, S, S, (c) => { if (painter) painter(c, rng(biome.index * 7919), scene); else wash(c, '#04040e', 1); });
    return true;
  }
  const PROFILES = {
    93: { weather: 'stars', amb: 'void', night: true }, 94: { weather: 'embers', amb: 'void', night: true }, 95: { weather: 'stars', amb: 'space', night: true },
    96: { weather: 'embers', amb: 'void', night: true, lightning: true }, 97: { weather: 'motes', amb: 'void', night: true }, 98: { weather: 'stars', amb: 'pulsar', night: true },
    99: { weather: 'motes', amb: 'void', night: true }, 100: { weather: 'stars', amb: 'space', night: true }, 101: { weather: 'motes', amb: 'void', night: true, lightning: true },
    102: { weather: 'snow', amb: 'void', night: true }, 103: { weather: 'stars', amb: 'pulsar', night: true }, 104: { weather: 'stars', amb: 'void', night: true, lightning: true },
    105: { weather: 'motes', amb: 'void', night: true }, 106: { weather: 'stars', amb: 'void', night: true, lightning: true },
  };

  // ------------------------------------------------------------ infall spirals (WAT formations) + names (Rust)
  let curScene = null, spiralPending = 0, spiralLeader = false, spiralCount = 0, packPassthru = 0, strayCount = 0;
  const runSeed = (scene) => { const st = scene && scene._enc5; return st ? st.seed : 1; };
  const spiralSeed = (scene, n) => (runSeed(scene) + Math.imul(n + 1, 0x9E3779B1)) >>> 0;
  const spiralSizeFor = (sector) => 5 + Math.min(5, Math.floor(Math.max(0, sector - FIRST) / 3));
  function spiralOffsets(sector) {
    const PL = POLY(), n = spiralSizeFor(sector), seed = spiralSeed(curScene, spiralCount++);
    const pts = PL && PL.spiral ? PL.spiral(n, seed) : [{ x: 0, y: 0 }];
    spiralPending = pts.length; spiralLeader = true;
    if (curScene && curScene._enc5) curScene._enc5.spirals++;
    return pts.map((p) => ({ x: p.x * 1.2, y: p.y - 90 }));
  }
  function nameStray(scene, e) {
    const PL = POLY(), st = scene._enc5; if (!PL || !st || !PL.callsign) return;
    const cs = PL.callsign((st.seed ^ Math.imul(++strayCount, 0x2C1B3C6D)) >>> 0);
    if (!cs) return;
    e.setData('cg5Callsign', cs);
    if (st.tags.length >= 2) return;
    const t = scene.add.text(e.x, e.y - 60, cs, { fontFamily: FONT, fontSize: '8px', fill: '#ffe0b0', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(60).setAlpha(0.95);
    st.tags.push({ e, t, born: scene.time.now });
  }

  // ------------------------------------------------------------ fire patterns
  function shoot(scene, x, y, ang, speed, key, scale, tint) {
    if (!scene.enemyBullets) return null;
    const b = scene.enemyBullets.create(x, y, key || 'enemyBullet');
    if (!b) return null;
    scene.physics.velocityFromRotation(ang, speed, b.body.velocity);
    b.setScale(scale || 1.3).setDepth(3);
    if (tint) b.setTint(tint).setBlendMode(1);
    if (key && key !== 'enemyBullet') b.setRotation(ang - Math.PI / 2);
    return b;
  }
  const PATTERNS = {
    // Dogcatcher: slow aimed nets in threes, kibble fans, and a closing pincer of nets.
    net: { delay: 950, fire(s, ib, st) {
      st.n = (st.n || 0) + 1;
      const aim = angTo(ib.x, ib.y, s.player.x, s.player.y);
      for (let k = -1; k <= 1; k++) shoot(s, ib.x + k * 70, ib.y + 110, aim + k * 0.24, 175, 'cg5_net', 1.25);
      if (st.n % 2 === 0) for (let i = 0; i < 12; i++) shoot(s, ib.x, ib.y + 80, Math.PI / 2 - 0.9 + i * 0.164, 220, 'cg5_kibble', 1.2);
      if (st.n % 5 === 0) { sfx('klaxon', s); const [W] = dims(s); [-1, 1].forEach((d) => { for (let i = 0; i < 6; i++) shoot(s, d < 0 ? 10 : W - 10, 120 + i * 50, d < 0 ? 0.25 : Math.PI - 0.25, 190, 'cg5_net', 1.0); }); }
    } },
    // Accretion Bowl: three rotating spiral arms of kibble, with a slurp ring every so often.
    disk: { delay: 140, fire(s, ib, st) {
      st.a = (st.a || 0) + 0.23; st.n = (st.n || 0) + 1;
      for (let k = 0; k < 3; k++) shoot(s, ib.x, ib.y + 30, st.a + k * 2.094, 190, 'cg5_kibble', 1.15);
      if (st.n % 36 === 0) { sfx('slurp', s); for (let k = 0; k < 24; k++) shoot(s, ib.x, ib.y + 30, k * Math.PI / 12 + st.a, 150, 'cg5_ring', 1.2); }
    } },
    // Spaghetti Dachshund: two sinuous noodle streams that weave, plus an aimed tangle.
    noodle: { delay: 150, fire(s, ib, st) {
      st.t = (st.t || 0) + 0.15; st.n = (st.n || 0) + 1;
      [-1, 1].forEach((side) => shoot(s, ib.x + side * 90, ib.y + 90, Math.PI / 2 + side * Math.sin(st.t * 1.7) * 0.7, 240, 'cg5_noodle', 1.3));
      if (st.n % 18 === 0) sfx('spaghetti', s);
      if (st.n % 26 === 0) { const aim = angTo(ib.x, ib.y, s.player.x, s.player.y); for (let k = 0; k < 7; k++) shoot(s, ib.x, ib.y + 100, aim + Math.sin(k * 1.3) * 0.18, 230 + k * 18, 'cg5_noodle', 1.4); }
    } },
    // Quasar Barker: twin opposed jets that sweep round, and a ring burst every twelfth shot.
    jet: { delay: 115, fire(s, ib, st) {
      st.a = (st.a || 0.3) + 0.11; st.n = (st.n || 0) + 1;
      const sw = Math.PI / 2 + Math.sin(st.a) * 1.1;
      [sw, sw + Math.PI].forEach((a) => shoot(s, ib.x, ib.y + 20, a, 330, 'cg5_spark', 1.3));
      if (st.n % 12 === 0) { for (let k = 0; k < 20; k++) shoot(s, ib.x, ib.y + 20, k * Math.PI / 10, 160, 'cg5_ring', 1.2); }
      if (st.n % 24 === 0) sfx('bark', s, true);
    } },
    // The Pound Singularity: a WAT-placed spiral of kibble hangs in orbit, then collapses onto the player;
    // rotating rings in between, and every fourth volley it spits a gravity well.
    singularity: { delay: 1150, fire(s, ib, st) {
      st.n = (st.n || 0) + 1; st.a = (st.a || 0) + 0.37;
      const PL = POLY(), seed = ((runSeed(s) ^ Math.imul(st.n, 0x27D4EB2D)) >>> 0);
      const pts = PL && PL.spiral ? PL.spiral(12, seed) : [];
      const held = [];
      pts.forEach((p) => { const b = shoot(s, ib.x + p.x * 1.4, ib.y + 60 + (p.y + 30) * 1.4, 0, 0, 'cg5_kibble', 1.3); if (b) { b.body.velocity.set(0, 0); held.push(b); } });
      s.time.delayedCall(650, () => {
        if (!alive(s)) return;
        held.forEach((b, i) => { if (!b.active || !b.body) return; const a = angTo(b.x, b.y, s.player.x, s.player.y) + (i % 2 ? 0.06 : -0.06); s.physics.velocityFromRotation(a, 210 + i * 6, b.body.velocity); });
        sfx('rumble', s);
      });
      if (st.n % 2 === 0) for (let k = 0; k < 22; k++) shoot(s, ib.x, ib.y + 30, st.a + k * Math.PI / 11, 150, 'cg5_ring', 1.2);
      if (st.n % 4 === 0) { sfx('hawking', s); gravityWell(s, sectorOf(s), ib.x + rand(-160, 160), ib.y + 220); }
    } },
  };

  function warning(scene, def, cs) {
    const [W, H] = dims(scene), y = H * 0.33;
    const c = scene.add.container(0, y).setDepth(225).setAlpha(0);
    const band = scene.add.graphics();
    const drawBand = (ph) => { band.clear(); band.fillStyle(0x000000, 0.78).fillRect(0, -54, W, 108); for (let x = -60; x < W + 60; x += 46) { band.fillStyle(0xffd8a0, 0.95); band.fillCircle(x + ph, -46, 5); band.fillStyle(0x90b8ff, 0.95); band.fillCircle(x - ph + 23, 46, 5); } };
    const t1 = scene.add.text(W / 2, -16, 'WARNING', { fontFamily: FONT, fontSize: '26px', fill: '#ff3030', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    const t2 = scene.add.text(W / 2, 14, def.name, { fontFamily: FONT, fontSize: '12px', fill: '#' + def.tint.toString(16).padStart(6, '0'), stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    const t3 = scene.add.text(W / 2, 32, cs ? 'POUND WARDEN ' + cs : '', { fontFamily: FONT, fontSize: '8px', fill: '#ffe0b0', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    c.add([band, t1, t2, t3]);
    const o = { ph: 0 };
    scene.tweens.add({ targets: o, ph: 46, duration: 500, repeat: 5, onUpdate: () => drawBand(o.ph) });
    scene.tweens.add({ targets: t1, alpha: 0.25, duration: 180, yoyo: true, repeat: 7 });
    scene.tweens.add({ targets: c, alpha: 1, duration: 200, yoyo: true, hold: 2300, onComplete: () => c.destroy() });
    sfx('klaxon', scene);
  }
  function onIntBossSpawn5(scene, ib) {
    const def = BOSSES[parseInt(String(ib.texture.key).slice(8), 10) - 1]; if (!def) return;
    ib.setBlendMode(0).setScale(ib.scaleX * 2.8).setData('cg5Boss', def.name).setData('cgxName', def.name);
    if (ib.body && ib.setImmovable) ib.setImmovable(true);
    scene.time.delayedCall(1850, () => { if (ib.active) scene.tweens.add({ targets: ib, y: 104, duration: 1100, ease: 'Sine.easeOut' }); });
    const old = ib.getData('shootTimer'); if (old) old.remove();
    const pat = PATTERNS[def.pattern], pst = {};
    const t = scene.time.addEvent({ delay: Math.max(95, pat.delay - Math.max(0, sectorOf(scene) - FIRST) * 8), loop: true, callback: () => { if (ib.active && ib.y > 40 && alive(scene)) pat.fire(scene, ib, pst); } });
    ib.setData('shootTimer', t);
    const PL = POLY(), st = scene._enc5;
    const cs = PL && PL.callsign && st ? PL.callsign((st.seed ^ 0xD06 ^ Math.imul(++strayCount, 0x2C1B3C6D)) >>> 0) : '';
    if (cs) ib.setData('cg5Callsign', cs);
    warning(scene, def, cs);
    sfx('rumble', scene);
    if (def.pattern === 'disk' || def.pattern === 'singularity') scene.tweens.add({ targets: ib, angle: ib.angle + (def.pattern === 'disk' ? 360 : -360), duration: def.pattern === 'disk' ? 9000 : 14000, repeat: -1 });
    if (fxLevel() >= 2 && ib.preFX) { try { ib.preFX.addGlow(def.tint, 3, 0, false, 0.1, 10); } catch (e) {} }
    if (st) st.bosses.push({ ib, name: def.name, done: false });
    const st2 = scene._enc2; if (st2) st2.bosses.push(ib);
  }

  // ------------------------------------------------------------ hazards 13-15
  const HAZARD_NAMES = { 13: 'GRAVITY WELLS', 14: 'EVENT HORIZON', 15: 'SPAGHETTI STREAMS' };
  const hit = (scene) => { const S2 = STG(); if (S2) S2.hazardHit(scene); };
  // 13: a gravity well opens and drags the player toward its core; the pull curve is i32 WAT maths.
  function gravityWell(scene, sector, x, y) {
    const [W, H] = dims(scene), st = scene._enc5; if (!st || st.wells.length >= 3) return;
    const p = scene.player;
    if (x === undefined) { x = p.x < W / 2 ? rand(W * 0.6, W - 70) : rand(70, W * 0.4); y = rand(H * 0.25, H * 0.6); }
    x = clamp(x, 60, W - 60); y = clamp(y, 80, H - 80);
    const img = scene.add.image(x, y, 'cg5_well').setDepth(56).setBlendMode(1).setScale(0.1).setAlpha(0.95);
    scene.tweens.add({ targets: img, scale: 1.25, duration: 600, ease: 'Back.easeOut' });
    st.wells.push({ img, life: 5.5 + Math.min(1.5, (sector - FIRST) * 0.1), sector });
    sfx('rumble', scene);
  }
  // 14: a shrinking event-horizon ring closes on the player; the only way out is its turning gap.
  function eventHorizon(scene, sector) {
    const st = scene._enc5; if (!st || st.rings.length >= 1) return;
    const p = scene.player;
    const gfx = scene.add.graphics().setDepth(57).setBlendMode(1);
    st.rings.push({ x: p.x + rand(-40, 40), y: p.y + rand(-60, 0), r: 380, rate: 380 / Math.max(2.2, 3.2 - (sector - FIRST) * 0.06), gap: rand(0, 6.28), gw: 0.95 - Math.min(0.3, (sector - FIRST) * 0.02), spin: (Math.random() < 0.5 ? -1 : 1) * (0.9 + (sector - FIRST) * 0.05), gfx });
    sfx('horizon', scene);
  }
  // 15: a warned curved stream; tidal debris flows along it, stretching as it goes. Shoot the debris.
  function spaghettiStream(scene, sector) {
    const [W, H] = dims(scene), st = scene._enc5; if (!st) return;
    const left = Math.random() < 0.5, y0 = rand(H * 0.15, H * 0.4), y1 = clamp(scene.player.y + rand(-40, 40), H * 0.4, H - 60);
    const path = { x0: left ? -40 : W + 40, y0, cx: W / 2 + rand(-W * 0.2, W * 0.2), cy: rand(H * 0.1, H * 0.9), x1: left ? W + 40 : -40, y1 };
    const at = (t) => { const u = 1 - t; return [u * u * path.x0 + 2 * u * t * path.cx + t * t * path.x1, u * u * path.y0 + 2 * u * t * path.cy + t * t * path.y1]; };
    const warn = scene.add.graphics().setDepth(56).setBlendMode(1);
    warn.lineStyle(10, 0xffe0a0, 0.18); warn.beginPath(); for (let t = 0; t <= 1.001; t += 0.04) { const [x, y] = at(t); t ? warn.lineTo(x, y) : warn.moveTo(x, y); } warn.strokePath();
    warn.lineStyle(2, 0xffe0a0, 0.7); warn.strokePath();
    scene.tweens.add({ targets: warn, alpha: { from: 1, to: 0.2 }, duration: 140, yoyo: true, repeat: 4 });
    sfx('spaghetti', scene);
    scene.time.delayedCall(1150, () => {
      warn.destroy();
      if (!scene._enc5 || !alive(scene)) return;
      const n = 7 + Math.min(7, ((sector - FIRST) / 2) | 0);
      for (let i = 0; i < n; i++) scene.time.delayedCall(i * 150, () => {
        if (!scene._enc5) return;
        const [x, y] = at(0);
        const img = scene.add.image(x, y, 'cg5_debris').setDepth(57).setScale(0.9).setRotation(rand(0, 6.28));
        st.debris.push({ img, t: 0, speed: 0.36 + (sector - FIRST) * 0.008, at, spin: rand(-4, 4) });
      });
    });
  }
  function hazard5(scene, b) {
    if (!scene || !scene._enc5 || !b || !alive(scene)) return;
    if (b.hazard === 13) { gravityWell(scene, b.index); if (b.index >= 100) scene.time.delayedCall(1300, () => { if (scene._enc5 && alive(scene)) gravityWell(scene, b.index); }); }
    else if (b.hazard === 14) eventHorizon(scene, b.index);
    else if (b.hazard === 15) spaghettiStream(scene, b.index);
  }
  function tickHazards5(scene, dt) {
    const st = scene._enc5, p = scene.player, live = alive(scene), k = K();
    st.wells = st.wells.filter((o) => {
      o.life -= dt; o.img.rotation -= dt * 2.4;
      if (live && !o.fading) {
        const dx = o.img.x - p.x, dy = o.img.y - p.y, d = Math.hypot(dx, dy) || 1;
        const pull = k.well_pull_x100 ? k.well_pull_x100(Math.max(FIRST, o.sector)) : 6000;
        const PL = POLY(), v = (PL && PL.infall ? PL.infall(dx, dy, pull) : 0) / 100 * 1.25;
        p.x += dx / d * v * dt; p.y += dy / d * v * dt;
        if (d < 34) hit(scene);
      }
      if (o.life <= 0 && !o.fading) { o.fading = true; scene.tweens.add({ targets: o.img, scale: 0, alpha: 0, duration: 500, onComplete: () => o.img.destroy() }); }
      return o.life > -0.6;
    });
    st.rings = st.rings.filter((o) => {
      o.r -= o.rate * dt; o.gap += o.spin * dt;
      const g2 = o.gfx; g2.clear();
      if (o.r <= 6) { g2.destroy(); if (live) { st.horizonsSurvived++; sfx('redshift', scene); } return false; }
      [[14, 0xffb070, 0.25], [3, 0xfff0d8, 0.95]].forEach(([lw, col, al]) => { g2.lineStyle(lw, col, al); g2.beginPath(); g2.arc(o.x, o.y, o.r, o.gap + o.gw / 2, o.gap - o.gw / 2 + Math.PI * 2, false); g2.strokePath(); });
      g2.fillStyle(0x000000, 0.18).fillCircle(o.x, o.y, Math.max(0, o.r - 8));
      if (live) {
        const d = Math.hypot(p.x - o.x, p.y - o.y), a = Math.atan2(p.y - o.y, p.x - o.x);
        const off = Math.abs(Math.atan2(Math.sin(a - o.gap), Math.cos(a - o.gap)));
        if (Math.abs(d - o.r) < 10 && off > o.gw / 2) hit(scene);
      }
      return true;
    });
    const shots = [].concat(scene.bullets ? scene.bullets.getChildren() : [], scene.optionBullets ? scene.optionBullets.getChildren() : []);
    st.debris = st.debris.filter((o) => {
      o.t += o.speed * dt; const im = o.img;
      const [x, y] = o.at(Math.min(1, o.t)), [x2, y2] = o.at(Math.min(1, o.t + 0.02));
      im.setPosition(x, y).setRotation(im.rotation + o.spin * dt).setScale(0.9 + o.t * 0.4, 0.9 - o.t * 0.35);
      let dead = false;
      for (const sh of shots) if (sh.active && Math.abs(sh.x - x) < 26 && Math.abs(sh.y - y) < 26) { sh.destroy(); dead = true; break; }
      if (dead) {
        scene.score += 90; if (scene.updateHighScoreText) scene.updateHighScoreText();
        if (scene.displayScore) { try { scene.displayScore(x, y, 90, { fontSize: '14px' }); } catch (e) {} }
        ENC() && ENC().burst(scene, x, y, 0.3); sfx('pop', scene);
        const A = ACH(); if (A && A.onDebrisShot) A.onDebrisShot(scene);
        im.destroy(); return false;
      }
      if (live && Math.abs(p.x - x) < 24 && Math.abs(p.y - y) < 24) hit(scene);
      if (o.t >= 1 || (x2 === x && y2 === y && o.t > 0.98)) { im.destroy(); return false; }
      return true;
    });
  }

  // ------------------------------------------------------------ sky: a swelling black hole, turning disk, light streaks
  function applySky5(scene) {
    const st = scene._enc5; if (!st) return;
    const s = sectorOf(scene), on = s >= FIRST, fx = fxLevel();
    st.on = on;
    st.hole.setVisible(on && fx >= 1); st.disk.setVisible(on && fx >= 1); st.streaks.setVisible(on && fx >= 1);
    if (on) {
      st.holeTarget = 0.45 + 1.35 * clamp((s - FIRST) / (LAST - FIRST), 0, 1);
      const s4 = scene._enc4;
      if (s4) { s4.on = false; if (s4.moon) s4.moon.setVisible(false); if (s4.mist) s4.mist.setVisible(false); }
      const s3 = scene._enc3;
      if (s3) { s3.on = true; s3.stars1.setVisible(fx >= 1); s3.stars2.setVisible(fx >= 1); s3.dogstar.setVisible(false); }
    }
  }
  function onSector5(scene, b) {
    const st = scene._enc5; if (!st) return;
    applySky5(scene);
    const [W] = dims(scene);
    sfx('stinger', scene, b.index);
    scene.time.delayedCall(380, () => { sfx('redshift', scene); if (b.index === LAST) sfx('hawking', scene); });
    const idx = b.index - FIRST, PL = POLY(), k = K();
    const n = spiralSizeFor(b.index), preview = PL && PL.spiral ? PL.spiral(n, (st.seed ^ b.index) >>> 0) : [];
    const flown = PL && PL.state && PL.state.well === 'wasm' ? 'WAT WASM' : 'JS TWIN';
    const pull = k.well_pull_x100 ? k.well_pull_x100(b.index) : 0;
    const w = 600, h = 156;
    const c = scene.add.container(W / 2, 214 + h / 2 - 22).setDepth(181).setAlpha(0);
    const bg = scene.add.rectangle(0, 0, w, h, 0x050206, 0.74).setStrokeStyle(2, 0xffc890, 0.85);
    const txt = scene.add.text(0, -h / 2 + 18, 'ENCORE V  -  THE POUND SINGULARITY  -  SECTOR ' + b.index + ' / ' + LAST, { fontFamily: FONT, fontSize: '10px', fill: '#fff0dc', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    const gfx = scene.add.graphics();
    c.add([bg, gfx, txt]);
    // Redshift strip: each sector deeper glows redder; the current one wears the horizon ring.
    const sp = (w - 80) / 13, y0 = -h / 2 + 54, r = 11;
    for (let i = 0; i < 14; i++) {
      const x = -w / 2 + 40 + i * sp, t = i / 13;
      const col = (Math.round(200 + 55 * t) << 16) | (Math.round(220 - 170 * t) << 8) | Math.round(255 - 215 * t);
      gfx.fillStyle(col, i <= idx ? 1 : 0.25).fillCircle(x, y0, r * (1 - t * 0.35));
      if (i === idx) { gfx.lineStyle(2, 0xfff0d8, 1).strokeCircle(x, y0, r + 5); gfx.fillStyle(0x000000, 1).fillCircle(x, y0, r * 0.4); }
    }
    const cur = scene.add.image(-w / 2 + 40 + idx * sp, y0 - 24, 'cg5_paw').setScale(0.55).setTint(0xffd8a0); c.add(cur);
    scene.tweens.add({ targets: cur, y: y0 - 30, duration: 360, yoyo: true, repeat: 6 });
    const px = -w / 2 + 120, py = h / 2 - 34;
    gfx.lineStyle(1, 0x5a3a2a, 0.8).strokeRect(px - 90, py - 26, 180, 50);
    gfx.fillStyle(0x000000, 1).fillCircle(px, py + 6, 5); gfx.lineStyle(1, 0xffd8a0, 0.9).strokeCircle(px, py + 6, 7);
    preview.forEach((pt, i) => gfx.fillStyle(i === 0 ? 0xffd27a : 0xffe8d0, 1).fillCircle(px + pt.x * 0.6, py + 6 + (pt.y + 30) * 0.28, i === 0 ? 4 : 3));
    c.add(scene.add.text(px + 110, py - 16, 'INFALL SPIRAL  x' + preview.length + '   WELL PULL ' + (pull / 100).toFixed(0) + ' PX/S', { fontFamily: FONT, fontSize: '8px', fill: '#ffe0c0' }).setOrigin(0, 0.5));
    c.add(scene.add.text(px + 110, py + 2, 'FLOWN BY ' + flown + '  (wat/singularity.wat)', { fontFamily: FONT, fontSize: '7px', fill: '#d8a888' }).setOrigin(0, 0.5));
    c.add(scene.add.text(px + 110, py + 16, 'HAZARD  ' + (HAZARD_NAMES[b.hazard] || '-'), { fontFamily: FONT, fontSize: '7px', fill: '#b89888' }).setOrigin(0, 0.5));
    scene.tweens.add({ targets: c, alpha: 1, duration: 350, yoyo: true, hold: 2900, delay: 500, onComplete: () => c.destroy() });
  }

  // ------------------------------------------------------------ attach / tick
  function attach5(scene) {
    if (!scene || !scene.add) return;
    ensureOwn(scene); wrapFronts5();
    curScene = scene; spiralPending = 0; spiralCount = 0; strayCount = 0; packPassthru = 0;
    const [W, H] = dims(scene);
    const st = scene._enc5 = { seed: ((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0) || 1, wells: [], rings: [], debris: [], tags: [], bosses: [], spirals: 0, horizonsSurvived: 0, bossesDown: 0, on: false, holeTarget: 0.45, holeScale: 0.45, lastT: scene.time.now };
    st.streaks = scene.add.tileSprite(W / 2, H / 2, W, H, 'cg5_streaks').setDepth(-1.46).setAlpha(0.6).setBlendMode(1).setVisible(false);
    st.disk = scene.add.image(W * 0.8, H * 0.16, 'cg5_disk').setDepth(-1.53).setScale(0.45).setBlendMode(1).setVisible(false);
    st.hole = scene.add.image(W * 0.8, H * 0.16, 'cg5_hole').setDepth(-1.52).setScale(0.45).setVisible(false);
    scene.events.once('shutdown', () => { scene._enc5 = null; if (curScene === scene) curScene = null; });
  }
  function tick5(scene, t) {
    const st = scene._enc5; if (!st) return;
    const dt = Math.min(0.05, Math.max(0, (t - st.lastT) / 1000)); st.lastT = t;
    if (st.on) {
      if (fxLevel() >= 1) { st.streaks.tilePositionY -= 1.6 + st.holeScale * 1.2; st.disk.rotation += dt * 0.35; }
      st.holeScale += (st.holeTarget - st.holeScale) * Math.min(1, dt * 0.7);
      const pulse = 1 + Math.sin(t / 700) * 0.02;
      st.hole.setScale(st.holeScale * pulse); st.disk.setScale(st.holeScale * 1.05);
    }
    st.tags = st.tags.filter((o) => { const age = scene.time.now - (o.born || 0); if (!o.e.active || age > 4200) { o.t.destroy(); return false; } if (age > 3400) o.t.setAlpha(0.95 * (4200 - age) / 800); o.t.setPosition(o.e.x, o.e.y - o.e.displayHeight * 0.55 - 10); return true; });
    st.bosses.forEach((o) => { if (!o.done && !o.ib.active) { o.done = true; st.bossesDown++; sfx('hawking', scene); if (ENC() && ENC().burst) ENC().burst(scene, o.ib.x, o.ib.y, 1); } });
    tickHazards5(scene, dt);
    const p = scene.player;
    if (p && p.active && st.wells.length) { const [W, H] = dims(scene); p.x = clamp(p.x, 20, W - 20); p.y = clamp(p.y, 40, H - 20); }
  }

  // ------------------------------------------------------------ wrap Fronts formations (over Encore IV's packs) for infall spirals
  let frontsWrapped = false;
  function wrapFronts5() {
    const F = g.CATTIER_FRONTS;
    if (frontsWrapped || !F || !F.formationForWave || !F.formationOffsets) return;
    frontsWrapped = true;
    const oFor = F.formationForWave, oOff = F.formationOffsets;
    F.formationForWave = function (wave) {
      const sec = curScene ? sectorOf(curScene) : wave;
      if (sec >= FIRST && wave >= 2 && Math.random() < 0.45) return 'spiral';
      return oFor.call(F, wave);
    };
    F.formationOffsets = function (kind) {
      if (kind === 'spiral') { packPassthru = 0; return spiralOffsets(curScene ? sectorOf(curScene) : FIRST); }
      spiralPending = 0;
      const out = oOff.call(F, kind);
      packPassthru = (typeof kind === 'string' && kind.indexOf('pack_') === 0 && out) ? out.length : 0;
      return out;
    };
  }
  wrapFronts5();

  // ------------------------------------------------------------ wrap Encore II (and so Encore III + IV) in place
  const O = Object.assign({}, E2);
  const isOwn = (key, pre) => typeof key === 'string' && key.indexOf(pre) === 0;
  const pick = (list) => list[(Math.random() * list.length) | 0];
  Object.assign(E2, {
    preload(scene) {
      O.preload(scene);
      if (!scene || !scene.load) return;
      Object.values(BASES).forEach((k) => { if (!scene.textures.exists(k)) scene.load.image(k, 'assets/polyasset/' + k + '.png'); });
    },
    ensureTextures(scene) { O.ensureTextures(scene); ensureOwn(scene); },
    ensureTerrain(scene, biome) {
      if (scene && scene.textures && biome && biome.index >= FIRST) return ensureTerrain5(scene, biome);
      return O.ensureTerrain(scene, biome);
    },
    profileFor(biome) {
      const p = biome && PROFILES[biome.index];
      return p ? Object.assign({ weather: 'none', amb: 'void', lightning: false, night: true }, p) : O.profileFor(biome);
    },
    airKeyFor(scene, tier, wave, sector) {
      if (sector >= FIRST && scene && scene.textures) {
        if (!texturesReady) ensureOwn(scene);
        if (packPassthru > 0) return O.airKeyFor(scene, tier, wave, sector);
        if (spiralPending > 0) return pick(tier === 'low' ? AIR_BY_TIER.low : AIR_BY_TIER.mid);
        if (Math.random() < 0.76) return pick(AIR_BY_TIER[tier] || AIR_BY_TIER.low);
      }
      return O.airKeyFor(scene, tier, wave, sector);
    },
    intBossKeyFor(wave, sector) {
      if (sector >= LAST) return BOSSES[4].key;   // the final sector always faces the Singularity itself
      if (sector >= FIRST) {
        const kern = K();
        const v = kern.miniboss_variant ? kern.miniboss_variant(sector) : ((sector - FIRST) % 5) + 17;
        const d = BOSSES[v - 17]; return d ? d.key : BOSSES[0].key;
      }
      return O.intBossKeyFor(wave, sector);
    },
    groundKeyFor(scene, tier) {
      if (sectorOf(scene) >= FIRST) {
        if (!texturesReady) ensureOwn(scene);
        if (Math.random() < 0.75) return pick(GROUND[tier] || GROUND.low).key;
      }
      return O.groundKeyFor(scene, tier);
    },
    onAirSpawn(scene, e) {
      if (packPassthru > 0) { packPassthru--; return O.onAirSpawn(scene, e); }
      const inSpiral = spiralPending > 0;
      if (inSpiral) spiralPending--;
      if (!e || !e.texture || !isOwn(e.texture.key, 'cg5_air')) return O.onAirSpawn(scene, e);
      const i = parseInt(e.texture.key.slice(7), 10), a = AIR[i - 1]; if (!a) return;
      e.setScale(e.scaleX * 3.05).setBlendMode(0).setData('cg5Type', i).setData('cgxName', a.name);
      if (a.tier === 'ace') e.setTint(0xfff4e8); else if (a.tier === 'elite') e.setTint(0xf4ecff); else e.clearTint();
      if (inSpiral) { e.setData('cg5Spiral', 1); if (spiralLeader) { spiralLeader = false; e.setTint(0xffe0b0); nameStray(scene, e); } }
      else if (a.tier === 'ace') nameStray(scene, e);
      if (a.spin) scene.tweens.add({ targets: e, angle: e.angle + 360, duration: 1100, repeat: -1 });
    },
    onGroundSpawn(scene, gt) {
      if (!gt || !gt.texture || !isOwn(String(gt.texture.key), 'cg5_g_')) return O.onGroundSpawn(scene, gt);
      const hi = gt.width > 200;
      gt.setBlendMode(0).setScale(hi ? 1.5 : 0.8).setData('cgx', true).setData('cg5', true);
      try { const r = 40; gt.body.setCircle(r, gt.width / 2 - r, gt.height / 2 - r); } catch (e) {}
    },
    onIntBossSpawn(scene, ib) {
      if (!ib || !ib.texture || !isOwn(String(ib.texture.key), 'cg5_boss')) return O.onIntBossSpawn(scene, ib);
      onIntBossSpawn5(scene, ib);
    },
    onSector(scene, b) {
      if (b && b.index >= FIRST) return onSector5(scene, b);
      applySky5(scene);
      return O.onSector(scene, b);
    },
    hazard(scene, b) {
      if (b && b.hazard >= 13) return hazard5(scene, b);
      return O.hazard(scene, b);
    },
    attach(scene) { O.attach(scene); attach5(scene); },
    tick(scene, t) { O.tick(scene, t); tick5(scene, t); },
  });

  g.CATTIER_ENCORE_V = {
    VERSION, FIRST, LAST, AIR, BOSSES, GROUND, HAZARD_NAMES, PATTERNS, TERRAIN, BASES, PROFILES,
    ensureTextures: ensureOwn, onSector: onSector5, hazard: hazard5, spiralOffsets, gravityWell, eventHorizon, spaghettiStream, original: O,
  };
})(typeof window !== 'undefined' ? window : globalThis);
