// CattierEncoreIII.js — Getting Even Cattier! v3.56 "Encore III: The Dog Star" (wrapped again by Encore IV in v3.94 and Encore V in v4.32).
// Fourteen new sectors (65-78) on the road to Sirius: 10 new air craft, 5 named
// bosses with their own fire patterns, 6 new ground targets, 3 new hazards
// (fetch ball ricochets, bark rings, Dog Star flares), two parallax star decks,
// a Dog Star that grows as you close in, a warp-streak sector entry, and a route
// chart on the sector card. All sprites are painted at runtime on canvases.
// Additive only: this file wraps window.CATTIER_ENCORE_II in place, handles
// sector 65+ and its own cg3_* keys, and defers everything else to Encore II.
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
  const FIRST = 65, LAST = 78;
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

  // ------------------------------------------------------------ paint kit (same as Encore II)
  const P = {
    ell(c, x, y, rx, ry, fill, stroke, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    poly(c, pts, fill, stroke, lw) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    rect(c, x, y, w, h, fill, stroke, lw, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r || 0); else c.rect(x, y, w, h); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    glow(c, x, y, r, col) { const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); },
    shade(c, x, y, rx, ry, a, b) { const gr = c.createLinearGradient(x - rx, y - ry, x + rx, y + ry); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; },
    eye(c, x, y, r, iris) { P.ell(c, x, y, r, r, '#fff', '#111', 2); P.ell(c, x, y + r * 0.25, r * 0.55, r * 0.55, iris || '#111'); P.ell(c, x - r * 0.25, y - r * 0.1, r * 0.2, r * 0.2, '#fff'); },
    mirror(c, w, fn) { fn(); c.save(); c.translate(w, 0); c.scale(-1, 1); fn(); c.restore(); },
    star(c, x, y, ro, ri, n, fill, stroke, lw, rot) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = (rot || -Math.PI / 2) + i * Math.PI / n, r = i % 2 ? ri : ro; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } P.poly(c, pts, fill, stroke, lw); },
    seam(c, x, y, r, col, lw) { c.strokeStyle = col; c.lineWidth = lw || 4; c.beginPath(); c.arc(x - r * 1.1, y, r * 0.8, -0.9, 0.9); c.stroke(); c.beginPath(); c.arc(x + r * 1.1, y, r * 0.8, Math.PI - 0.9, Math.PI + 0.9); c.stroke(); },
    paw(c, x, y, s, col) { P.ell(c, x, y + s * 0.35, s * 0.55, s * 0.45, col); [[-0.55, -0.2], [-0.2, -0.55], [0.2, -0.55], [0.55, -0.2]].forEach(([dx, dy]) => P.ell(c, x + dx * s, y + dy * s, s * 0.2, s * 0.25, col)); },
    bone(c, x, y, l, t, fill, stroke) { P.rect(c, x - l / 2, y - t / 2, l, t, fill, null); [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sy]) => P.ell(c, x + sx * l / 2, y + sy * t * 0.55, t * 0.7, t * 0.7, fill, stroke, 2)); P.rect(c, x - l / 2, y - t / 2, l, t, fill, null); },
  };

  // ------------------------------------------------------------ air craft (256px, nose DOWN)
  const AIR = [
    { name: 'SQUEAKY TOY SAUCER', tier: 'low', paint(c) {
      P.ell(c, 128, 140, 112, 46, P.shade(c, 128, 140, 112, 46, '#ff9ad0', '#b03070'), '#40102a', 5);
      P.ell(c, 128, 112, 54, 44, P.shade(c, 128, 112, 54, 44, '#fff27a', '#d0a010'), '#4a3600', 4);
      P.ell(c, 112, 100, 14, 9, 'rgba(255,255,255,0.7)');
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.ell(c, 128 + Math.cos(a) * 88, 142 + Math.sin(a) * 30, 7, 5, i % 2 ? '#7af0ff' : '#ffffff', '#40102a', 2); }
      P.ell(c, 128, 176, 16, 9, '#40102a'); P.glow(c, 128, 190, 36, 'rgba(255,140,220,0.8)'); } },
    { name: 'TENNIS BALL POD', tier: 'low', paint(c) {
      P.mirror(c, 256, () => { P.rect(c, 26, 100, 34, 64, '#5a6a7a', '#141c24', 4, 10); P.glow(c, 43, 172, 22, 'rgba(120,255,160,0.9)'); });
      P.ell(c, 128, 128, 80, 80, P.shade(c, 128, 128, 80, 80, '#e6ff60', '#8ab010'), '#2a3a00', 5);
      const r = rng(66); for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = r() * 76; c.fillStyle = 'rgba(255,255,200,0.35)'; c.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2, 2); }
      P.seam(c, 128, 128, 64, '#ffffff', 7); P.ell(c, 104, 98, 18, 11, 'rgba(255,255,255,0.45)'); } },
    { name: 'FRISBEE FIGHTER', tier: 'low', spin: true, paint(c) {
      P.ell(c, 128, 128, 112, 112, P.shade(c, 128, 128, 112, 112, '#ff6a4a', '#a01a10'), '#300800', 5);
      [92, 70, 48].forEach((r, i) => P.ell(c, 128, 128, r, r, null, i % 2 ? '#ffd0a0' : '#701008', 4));
      P.ell(c, 128, 128, 30, 30, P.shade(c, 128, 128, 30, 30, '#a0f0ff', '#2080b0'), '#082030', 4);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; P.ell(c, 128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104, 8, 8, '#ffe060', '#401000', 2); } } },
    { name: 'HYDRANT GUNSHIP', tier: 'mid', paint(c) {
      P.mirror(c, 256, () => { P.poly(c, [[96, 100], [10, 150], [16, 176], [96, 160]], P.shade(c, 50, 140, 50, 30, '#c0c8d0', '#606a74'), '#14181c', 4); P.rect(c, 20, 168, 22, 40, '#2a2a2a', '#000', 3, 6); P.ell(c, 31, 210, 8, 8, '#5af', '#024', 2); });
      P.rect(c, 88, 40, 80, 170, P.shade(c, 128, 125, 40, 85, '#ff4a3a', '#901008'), '#300000', 5, 18);
      P.ell(c, 128, 40, 44, 26, '#e02a1a', '#300000', 5); P.ell(c, 128, 30, 14, 12, '#ffd040', '#402a00', 3);
      P.mirror(c, 256, () => { P.ell(c, 82, 120, 16, 16, '#d8d8d8', '#202020', 4); P.ell(c, 82, 120, 6, 6, '#202020'); });
      P.rect(c, 108, 196, 40, 34, '#d8d8d8', '#202020', 4, 6); P.glow(c, 128, 236, 28, 'rgba(140,220,255,0.9)');
      [70, 100, 150].forEach((y) => P.rect(c, 90, y, 76, 6, 'rgba(255,255,255,0.25)')); } },
    { name: 'LEASH WHIP DRONE', tier: 'mid', paint(c) {
      c.lineCap = 'round'; c.strokeStyle = '#2a60e0'; c.lineWidth = 14; c.beginPath(); c.moveTo(128, 120); c.bezierCurveTo(30, 60, 220, 30, 140, 4); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 3; c.stroke();
      P.ell(c, 128, 140, 72, 72, null, '#d02040', 22); P.ell(c, 128, 140, 72, 72, null, 'rgba(255,255,255,0.25)', 4);
      for (let i = 0; i < 10; i++) { const a = i * 0.628; P.ell(c, 128 + Math.cos(a) * 72, 140 + Math.sin(a) * 72, 4, 4, '#e0e0e0'); }
      P.ell(c, 128, 140, 40, 40, P.shade(c, 128, 140, 40, 40, '#40404a', '#101014'), '#000', 4); P.ell(c, 128, 148, 18, 18, '#ff3040'); P.glow(c, 128, 148, 30, 'rgba(255,60,80,0.7)');
      P.rect(c, 116, 206, 24, 30, '#ffd040', '#402a00', 3, 4); } },
    { name: 'CHEW BONE CRUISER', tier: 'mid', paint(c) {
      P.bone(c, 128, 128, 120, 64, P.shade(c, 128, 128, 120, 60, '#fff6e0', '#c8b080'), '#4a3a20');
      c.strokeStyle = '#4a3a20'; c.lineWidth = 4; c.beginPath(); c.moveTo(68, 96); c.lineTo(188, 96); c.moveTo(68, 160); c.lineTo(188, 160); c.stroke();
      P.rect(c, 104, 104, 48, 48, P.shade(c, 128, 128, 24, 24, '#80e0ff', '#2060a0'), '#08203a', 4, 12);
      [[60, 220], [196, 220]].forEach(([x, y]) => { P.rect(c, x - 12, y - 40, 24, 30, '#5a5a6a', '#111', 3, 6); P.glow(c, x, y - 4, 22, 'rgba(255,200,90,0.9)'); });
      const r = rng(7); for (let i = 0; i < 14; i++) P.ell(c, 70 + r() * 116, 110 + r() * 36, 3, 2, 'rgba(120,90,40,0.6)'); } },
    { name: 'COLLAR RING INTERCEPTOR', tier: 'elite', paint(c) {
      P.ell(c, 128, 120, 92, 92, null, '#2a2a30', 30); P.ell(c, 128, 120, 92, 92, null, '#e83030', 22);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = 128 + Math.cos(a) * 92, y = 120 + Math.sin(a) * 92; P.poly(c, [[x + Math.cos(a) * 26, y + Math.sin(a) * 26], [x + Math.cos(a + 1.6) * 9, y + Math.sin(a + 1.6) * 9], [x + Math.cos(a - 1.6) * 9, y + Math.sin(a - 1.6) * 9]], '#e0e4ec', '#202428', 2); }
      P.rect(c, 112, 196, 32, 22, '#c0c4cc', '#202428', 3, 4); P.ell(c, 128, 238, 22, 22, P.shade(c, 128, 238, 22, 22, '#ffe880', '#b08000'), '#402a00', 4);
      P.paw(c, 128, 238, 14, '#6a4a00'); P.glow(c, 128, 120, 60, 'rgba(255,120,120,0.5)'); P.ell(c, 128, 120, 26, 26, '#101014', '#ff6060', 3); } },
    { name: 'DACHSHUND DREADNOUGHT', tier: 'elite', paint(c) {
      P.rect(c, 94, 12, 68, 210, P.shade(c, 128, 117, 34, 105, '#c07a40', '#6a3a10'), '#2a1206', 5, 34);
      P.mirror(c, 256, () => { P.ell(c, 84, 212, 22, 40, '#6a3a10', '#2a1206', 4); [50, 150].forEach((y) => { P.rect(c, 66, y, 30, 16, '#4a2a0a', '#1a0a00', 3, 6); P.glow(c, 60, y + 8, 14, 'rgba(255,170,60,0.9)'); }); });
      P.ell(c, 128, 230, 30, 22, '#d89060', '#2a1206', 4); P.ell(c, 128, 246, 10, 7, '#111');
      P.eye(c, 116, 214, 7, '#300'); P.eye(c, 140, 214, 7, '#300');
      for (let i = 0; i < 5; i++) P.rect(c, 104, 40 + i * 30, 48, 10, 'rgba(255,230,190,0.35)', null, 0, 4);
      P.rect(c, 120, 0, 16, 26, '#5a2a0a', '#2a1206', 3, 6); } },
    { name: 'SIRIUS STARHOUND', tier: 'ace', paint(c) {
      P.glow(c, 128, 128, 126, 'rgba(160,210,255,0.55)');
      P.star(c, 128, 128, 120, 46, 6, P.shade(c, 128, 128, 120, 120, '#ffffff', '#6ab0ff'), '#0a2a5a', 4);
      P.ell(c, 128, 136, 44, 50, P.shade(c, 128, 136, 44, 50, '#d8e8ff', '#5a7ab0'), '#0a2a5a', 4);
      P.mirror(c, 256, () => P.poly(c, [[96, 110], [80, 70], [112, 96]], '#3a5a9a', '#0a2a5a', 3));
      P.eye(c, 112, 128, 9, '#06f'); P.eye(c, 144, 128, 9, '#06f'); P.ell(c, 128, 166, 12, 8, '#0a1a3a'); } },
    { name: 'CORGI COMET', tier: 'ace', paint(c) {
      for (let i = 0; i < 6; i++) { const w = 70 - i * 10; P.ell(c, 128, 70 - i * 12, w, 40, `rgba(255,${170 + i * 14},${60 + i * 30},${0.55 - i * 0.07})`); }
      P.ell(c, 128, 150, 80, 72, P.shade(c, 128, 150, 80, 72, '#ffb050', '#c05a10'), '#3a1a00', 5);
      P.mirror(c, 256, () => P.poly(c, [[70, 112], [52, 50], [104, 92]], '#e07a20', '#3a1a00', 4));
      P.ell(c, 128, 184, 46, 34, '#fff4e4', '#3a1a00', 3); P.ell(c, 128, 172, 12, 8, '#1a0a00');
      P.eye(c, 102, 146, 11, '#3a1a00'); P.eye(c, 154, 146, 11, '#3a1a00');
      c.strokeStyle = '#3a1a00'; c.lineWidth = 3; c.beginPath(); c.arc(118, 184, 10, 0.2, 2.6); c.stroke(); c.beginPath(); c.arc(138, 184, 10, 0.5, 2.9); c.stroke();
      P.ell(c, 128, 204, 9, 10, '#ff6080'); } },
  ];
  const AIR_BY_TIER = { low: [], mid: [], elite: [], ace: [] };
  AIR.forEach((a, i) => { a.key = 'cg3_air' + String(i + 1).padStart(2, '0'); AIR_BY_TIER[a.tier].push(a.key); });

  // ------------------------------------------------------------ bosses (320px), kernel variants 7-11
  const BOSSES = [
    { name: 'FIRE HYDRANT FORTRESS', pattern: 'hydrant', tint: 0xff5040, paint(c) {
      P.rect(c, 90, 20, 140, 270, P.shade(c, 160, 155, 70, 135, '#ff5040', '#8a0e06'), '#2a0000', 6, 24);
      P.ell(c, 160, 26, 84, 34, '#e02a1a', '#2a0000', 6); P.ell(c, 160, 12, 26, 16, '#ffd040', '#402a00', 4);
      P.mirror(c, 320, () => { P.rect(c, 20, 110, 74, 60, P.shade(c, 57, 140, 37, 30, '#e8e8e8', '#7a7a7a'), '#141414', 5, 12); P.ell(c, 24, 140, 22, 22, '#141414'); P.ell(c, 24, 140, 12, 12, '#7ad8ff'); P.glow(c, 22, 140, 30, 'rgba(120,220,255,0.8)'); });
      P.rect(c, 120, 250, 80, 56, '#d8d8d8', '#141414', 5, 10); P.ell(c, 160, 300, 22, 16, '#141414'); P.glow(c, 160, 304, 34, 'rgba(120,220,255,0.9)');
      [70, 120, 200].forEach((y) => P.rect(c, 94, y, 132, 10, 'rgba(255,255,255,0.22)', null, 0, 4));
      for (let i = 0; i < 6; i++) P.ell(c, 112 + i * 19, 232, 5, 5, '#ffd040', '#402a00', 2); } },
    { name: 'SQUEAKY KING', pattern: 'squeak', tint: 0xff80c0, paint(c) {
      P.ell(c, 160, 180, 130, 110, P.shade(c, 160, 180, 130, 110, '#ffa0d8', '#b02a7a'), '#3a0626', 6);
      P.poly(c, [[80, 90], [96, 20], [128, 64], [160, 8], [192, 64], [224, 20], [240, 90]], P.shade(c, 160, 50, 80, 40, '#fff080', '#c09000'), '#402a00', 5);
      [[96, 26], [160, 14], [224, 26]].forEach(([x, y]) => P.ell(c, x, y, 10, 10, '#40e0ff', '#003', 2));
      P.eye(c, 122, 160, 20, '#a0f'); P.eye(c, 198, 160, 20, '#a0f');
      P.ell(c, 160, 236, 40, 26, '#3a0626'); P.ell(c, 160, 230, 24, 10, '#ff6090');
      P.mirror(c, 320, () => { P.ell(c, 42, 200, 30, 30, '#ffe060', '#402a00', 4); P.ell(c, 42, 200, 10, 10, '#402a00'); });
      P.ell(c, 120, 120, 26, 14, 'rgba(255,255,255,0.45)'); } },
    { name: 'BALL LAUNCHER BEHEMOTH', pattern: 'lobs', tint: 0xd0ff40, paint(c) {
      P.rect(c, 50, 60, 220, 190, P.shade(c, 160, 155, 110, 95, '#4a90ff', '#123a8a'), '#020a20', 6, 26);
      P.ell(c, 160, 70, 100, 50, P.shade(c, 160, 70, 100, 50, '#2a6ae0', '#0a2050'), '#020a20', 5);
      const r = rng(9); for (let i = 0; i < 9; i++) { const x = 90 + (i % 5) * 34 + (i > 4 ? 17 : 0), y = 56 + (i > 4 ? 26 : 0); P.ell(c, x, y, 18, 18, '#d8ff50', '#3a5000', 3); P.seam(c, x, y, 12, 'rgba(255,255,255,0.8)', 2); }
      P.rect(c, 130, 240, 60, 70, '#30343c', '#000', 5, 10); P.ell(c, 160, 300, 26, 14, '#000'); P.glow(c, 160, 300, 30, 'rgba(210,255,80,0.8)');
      P.mirror(c, 320, () => { P.rect(c, 16, 120, 48, 110, '#ff8020', '#401000', 5, 14); P.ell(c, 40, 236, 20, 12, '#111'); });
      for (let i = 0; i < 4; i++) P.rect(c, 72, 120 + i * 28, 176, 8, 'rgba(255,255,255,0.18)', null, 0, 4); } },
    { name: 'GREAT DANE DESTROYER', pattern: 'bark', tint: 0x80a0ff, paint(c) {
      P.poly(c, [[160, 312], [292, 210], [272, 30], [48, 30], [28, 210]], P.shade(c, 160, 170, 130, 140, '#7a8090', '#2a2e3a'), '#06080e', 6);
      P.mirror(c, 320, () => { P.poly(c, [[70, 40], [26, 0], [40, 110]], '#3a3e4a', '#06080e', 5); P.rect(c, 20, 170, 40, 80, '#22252e', '#000', 4, 10); P.glow(c, 40, 256, 22, 'rgba(120,160,255,0.9)'); });
      P.ell(c, 160, 160, 80, 90, P.shade(c, 160, 160, 80, 90, '#a8aebc', '#4a4e5a'), '#06080e', 5);
      [[120, 120], [204, 150], [140, 196]].forEach(([x, y]) => P.ell(c, x, y, 18, 12, '#22252e'));
      P.eye(c, 130, 136, 16, '#06f'); P.eye(c, 190, 136, 16, '#06f');
      P.ell(c, 160, 220, 44, 36, '#c8ccd8', '#06080e', 4); P.ell(c, 160, 204, 18, 12, '#06080e'); P.rect(c, 136, 238, 48, 12, '#3a0010', '#06080e', 3, 6);
      P.rect(c, 110, 268, 100, 18, '#d02040', '#300', 4, 6); P.ell(c, 160, 296, 12, 12, '#ffd040', '#402a00', 3); } },
    { name: 'SIRIUS, THE DOG STAR', pattern: 'star', tint: 0xaaddff, paint(c) {
      P.glow(c, 160, 160, 158, 'rgba(180,220,255,0.75)');
      P.star(c, 160, 160, 152, 60, 8, P.shade(c, 160, 160, 152, 152, '#ffffff', '#7ab8ff'), '#0a2a6a', 5);
      P.star(c, 160, 160, 108, 52, 8, 'rgba(255,255,255,0.6)', null, 0, -Math.PI / 2 + Math.PI / 8);
      P.ell(c, 160, 168, 64, 70, P.shade(c, 160, 168, 64, 70, '#eef6ff', '#6a8ac8'), '#0a2a6a', 5);
      P.mirror(c, 320, () => P.poly(c, [[112, 130], [92, 64], [138, 112]], '#4a6ab0', '#0a2a6a', 4));
      P.eye(c, 136, 160, 14, '#08f'); P.eye(c, 184, 160, 14, '#08f'); P.ell(c, 160, 208, 18, 12, '#0a1a3a');
      P.glow(c, 160, 160, 40, 'rgba(255,255,255,0.6)'); } },
  ];
  BOSSES.forEach((b, i) => { b.key = 'cg3_boss' + (i + 1); });

  // ------------------------------------------------------------ ground targets (no lettering anywhere)
  const GROUND = {
    low: [
      { key: 'cg3_g_hydrant', w: 112, h: 112, paint(c) { P.ell(c, 56, 56, 46, 46, 'rgba(120,200,255,0.25)', 'rgba(160,220,255,0.6)', 2); P.ell(c, 56, 56, 30, 30, P.shade(c, 56, 56, 30, 30, '#ff5040', '#8a0e06'), '#2a0000', 4); P.ell(c, 56, 56, 14, 14, '#ffd040', '#402a00', 3); P.mirror(c, 112, () => P.rect(c, 10, 48, 18, 16, '#d8d8d8', '#202020', 3, 4)); P.rect(c, 48, 6, 16, 18, '#d8d8d8', '#202020', 3, 4); } },
      { key: 'cg3_g_ballpit', w: 112, h: 112, paint(c) { P.ell(c, 56, 56, 50, 50, '#3a3ad0', '#0a0a40', 4); const r = rng(31), cols = ['#ff4040', '#ffd040', '#40c0ff', '#60e060', '#ff80d0', '#d8ff50']; for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = r() * 40; P.ell(c, 56 + Math.cos(a) * d, 56 + Math.sin(a) * d, 7, 7, cols[i % 6], 'rgba(0,0,0,0.5)', 1.5); } } },
    ],
    mid: [
      { key: 'cg3_g_frisbee', w: 112, h: 128, paint(c) { P.rect(c, 6, 10, 100, 110, '#2a6a3a', '#0a2a10', 4, 12); P.ell(c, 56, 64, 40, 40, P.shade(c, 56, 64, 40, 40, '#ff6a4a', '#a01a10'), '#300800', 4); [30, 18].forEach((r) => P.ell(c, 56, 64, r, r, null, '#ffd0a0', 3)); P.ell(c, 56, 64, 8, 8, '#300800'); for (let i = 0; i < 4; i++) P.ell(c, 18 + i * 25, 112, 4, 4, i % 2 ? '#40ff60' : '#ffd040'); } },
      { key: 'cg3_g_boneyard', w: 112, h: 128, paint(c) { P.rect(c, 6, 8, 100, 112, '#6a5030', '#2a1a06', 4, 8); c.strokeStyle = '#4a3418'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(10, 24 + i * 22); c.lineTo(102, 20 + i * 22); c.stroke(); } const r = rng(17); for (let i = 0; i < 7; i++) { c.save(); c.translate(24 + r() * 64, 24 + r() * 80); c.rotate(r() * 6.28); P.bone(c, 0, 0, 26, 9, '#f4ecd8', '#806040'); c.restore(); } } },
    ],
    high: [
      { key: 'cg3_g_launcher', w: 256, h: 160, paint(c) { P.rect(c, 12, 20, 232, 128, P.shade(c, 128, 84, 116, 64, '#4a90ff', '#123a8a'), '#020a20', 5, 12); P.ell(c, 128, 84, 52, 52, '#30343c', '#000', 5); P.ell(c, 128, 84, 30, 30, '#000'); P.glow(c, 128, 84, 34, 'rgba(210,255,80,0.8)'); P.mirror(c, 256, () => { for (let i = 0; i < 3; i++) { P.ell(c, 40, 46 + i * 34, 14, 14, '#d8ff50', '#3a5000', 3); } P.rect(c, 70, 28, 14, 112, '#ff8020', '#401000', 3, 4); }); } },
      { key: 'cg3_g_kennelworks', w: 256, h: 160, paint(c) { P.rect(c, 8, 34, 240, 118, '#7a7a86', '#1a1a22', 5, 6); for (let i = 0; i < 4; i++) { const x = 18 + i * 58; P.poly(c, [[x, 70], [x + 24, 40], [x + 48, 70], [x + 48, 140], [x, 140]], '#a0522d', '#2a1006', 3); P.ell(c, x + 24, 112, 12, 16, '#1a0a05'); } P.mirror(c, 256, () => { P.rect(c, 30, 0, 22, 44, '#4a4a56', '#111', 3, 4); P.glow(c, 41, 6, 18, 'rgba(255,170,60,0.7)'); }); P.rect(c, 8, 144, 240, 10, '#ffd040', '#402a00', 2, 2); } },
    ],
  };

  // ------------------------------------------------------------ fx + sky textures
  function ensureFx(scene) {
    canvasTex(scene, 'cg3_ball', 40, 40, (c) => { P.ell(c, 20, 20, 17, 17, P.shade(c, 20, 20, 17, 17, '#eaff70', '#8ab010'), '#2a3a00', 2); P.seam(c, 20, 20, 13, '#fff', 2.5); P.ell(c, 14, 13, 4, 3, 'rgba(255,255,255,0.6)'); });
    canvasTex(scene, 'cg3_squeak', 22, 22, (c) => { P.ell(c, 11, 11, 9, 9, '#ff7ac8', '#fff', 2); P.ell(c, 11, 11, 3, 3, '#5a0a3a'); });
    canvasTex(scene, 'cg3_star', 26, 26, (c) => { P.glow(c, 13, 13, 13, 'rgba(160,210,255,0.9)'); P.star(c, 13, 13, 11, 4, 5, '#ffffff', '#5aa0ff', 1.5); });
    canvasTex(scene, 'cg3_water', 18, 30, (c) => { P.poly(c, [[9, 1], [17, 18], [9, 29], [1, 18]], '#b8ecff', '#2a7ad0', 2); P.ell(c, 7, 17, 2, 3, '#fff'); });
    canvasTex(scene, 'cg3_beam', 64, 256, (c) => { const gr = c.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(120,180,255,0)'); gr.addColorStop(0.3, 'rgba(160,210,255,0.8)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(160,210,255,0.8)'); gr.addColorStop(1, 'rgba(120,180,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 256); });
    canvasTex(scene, 'cg3_paw', 32, 32, (c) => P.paw(c, 16, 16, 12, '#ffffff'));
    canvasTex(scene, 'cg3_stars1', 512, 512, (c) => { const r = rng(6501); for (let i = 0; i < 520; i++) { const a = 0.25 + r() * 0.75; c.fillStyle = `rgba(${200 + r() * 55},${210 + r() * 45},255,${a})`; const s = r() < 0.9 ? 1 : 2; c.fillRect(r() * 512, r() * 512, s, s); } });
    canvasTex(scene, 'cg3_stars2', 512, 512, (c) => { const r = rng(6502); for (let i = 0; i < 46; i++) { const x = r() * 512, y = r() * 512, col = ['rgba(255,240,200,0.9)', 'rgba(170,210,255,0.9)', 'rgba(255,180,220,0.9)'][i % 3]; P.glow(c, x, y, 5 + r() * 6, col); c.fillStyle = '#fff'; c.fillRect(x - 1, y - 1, 2, 2); if (i % 5 === 0) { c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 8, y); c.moveTo(x, y - 8); c.lineTo(x, y + 8); c.stroke(); } } });
    canvasTex(scene, 'cg3_dogstar', 256, 256, (c) => { P.glow(c, 128, 128, 128, 'rgba(150,200,255,0.8)'); P.glow(c, 128, 128, 60, 'rgba(255,255,255,0.95)'); c.strokeStyle = 'rgba(220,240,255,0.85)'; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? 70 : 124; c.lineWidth = i % 2 ? 2 : 4; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(a) * l, 128 + Math.sin(a) * l); c.stroke(); } });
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

  // ------------------------------------------------------------ terrains 65-78
  const S = 512;
  const BASES = { 65: 'pa_starfield_65', 66: 'pa_julia_66', 67: 'pa_phyllotaxis_67', 68: 'pa_ledger_68', 69: 'pa_quat_69', 70: 'pa_plasma_70', 71: 'pa_crt_71',
    72: 'pa_ulam_72', 73: 'pa_silk_73', 74: 'pa_logistic_74', 75: 'pa_voronoi_75', 76: 'pa_rune_76', 77: 'pa_punchcard_77', 78: 'pa_crust_78' };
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
  function scatter(c, r, n, fn) { for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S; [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]].forEach(([dx, dy]) => { if (x + dx > -80 && x + dx < S + 80 && y + dy > -80 && y + dy < S + 80) { c.save(); c.translate(x + dx, y + dy); fn(c, r, i); c.restore(); } }); } }
  const base = (c, s, i, fall, smooth) => { if (!kaleido(s, c, BASES[i], smooth)) wash(c, fall, 1); };
  const tinyStars = (c, r, n, a) => { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(255,255,255,${(a || 0.6) * (0.4 + r() * 0.6)})`; c.fillRect(r() * S, r() * S, 1 + (r() < 0.15), 1 + (r() < 0.15)); } };
  const hydrant = (k, r) => { const s = 0.6 + r() * 0.6; k.scale(s, s); P.rect(k, -12, -20, 24, 40, '#d02a1a', '#300', 2, 6); P.ell(k, 0, -20, 15, 7, '#e83a2a', '#300', 2); P.mirror(k, 0, () => P.rect(k, -20, -6, 9, 10, '#ddd', '#222', 1.5, 2)); P.ell(k, 0, 24, 18, 5, 'rgba(120,200,255,0.35)'); };
  const TERRAIN = {
    65(c, r, s) { base(c, s, 65, '#120a18'); wash(c, '#2a0a0a', 0.35); tinyStars(c, r, 300); scatter(c, r, 9, hydrant); scatter(c, r, 14, (k, r) => P.ell(k, 0, 0, 10 + r() * 16, 4 + r() * 5, 'rgba(110,190,255,0.25)')); },
    66(c, r, s) { base(c, s, 66, '#401040'); wash(c, '#ff60c0', 0.18); scatter(c, r, 16, (k, r) => P.glow(k, 0, 0, 30 + r() * 50, `rgba(${r() < 0.5 ? '255,120,220' : '120,220,255'},0.35)`)); scatter(c, r, 12, (k, r) => { k.rotate(r() * 6.3); P.ell(k, 0, 0, 13, 9, ['#ffd040', '#ff80c8', '#7af0ff'][(r() * 3) | 0], '#3a0626', 2); P.ell(k, 0, 0, 3, 3, '#3a0626'); }); },
    67(c, r, s) { base(c, s, 67, '#a8c830'); wash(c, '#d8ff50', 0.3); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(255,255,${180 + r() * 70},${0.08 + r() * 0.14})`; c.fillRect(r() * S, r() * S, 2, 1); } scatter(c, r, 11, (k, r) => { const R = 14 + r() * 26; P.ell(k, 0, 0, R, R * 0.8, 'rgba(70,90,10,0.35)', 'rgba(255,255,220,0.5)', 2); P.ell(k, 3, 3, R * 0.75, R * 0.55, 'rgba(40,60,0,0.25)'); }); c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 2; i++) { c.beginPath(); for (let x = -10; x <= S + 10; x += 8) { const y = S * (0.25 + i * 0.5) + Math.sin(x / S * Math.PI * 2) * 70; x === -10 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); } },
    68(c, r, s) { base(c, s, 68, '#0a1430', false); wash(c, '#0a1838', 0.45); tinyStars(c, r, 160); c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const y0 = r() * S, col = ['#d02040', '#2a60e0', '#30c060', '#ffb020'][i]; c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.moveTo(-20, y0); c.bezierCurveTo(S * 0.3, y0 - 140, S * 0.7, y0 + 140, S + 20, y0); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2; c.stroke(); P.rect(c, S * 0.5 - 8, y0 - 8, 16, 16, '#c0c4cc', '#222', 2, 4); } },
    69(c, r, s) { base(c, s, 69, '#081028'); wash(c, '#040818', 0.35); tinyStars(c, r, 220); scatter(c, r, 7, (k, r) => { k.rotate(-0.5 + r() * 0.3); const L = 70 + r() * 60; const gr = k.createLinearGradient(0, 0, -L, 0); gr.addColorStop(0, 'rgba(255,240,160,0.8)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); k.fillStyle = gr; k.beginPath(); k.moveTo(0, -8); k.lineTo(-L, 0); k.lineTo(0, 8); k.fill(); P.ell(k, 0, 0, 9, 9, '#d8ff50', '#3a5000', 2); }); },
    70(c, r, s) { base(c, s, 70, '#1a1020'); wash(c, '#10080a', 0.45); scatter(c, r, 16, (k, r) => { k.rotate(r() * 6.3); P.ell(k, 0, 0, 14 + r() * 16, 10 + r() * 12, '#3a3036', 'rgba(0,0,0,0.6)', 2); P.ell(k, -4, -3, 5, 3, 'rgba(255,255,255,0.12)'); }); scatter(c, r, 18, (k, r) => { k.rotate(r() * 6.3); const sc = 0.7 + r() * 0.8; k.scale(sc, sc); P.bone(k, 0, 0, 34, 10, '#f4ecd8', '#806040'); }); },
    71(c, r, s) { base(c, s, 71, '#203040', false); wash(c, '#304050', 0.35); for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) { P.rect(c, x + 8, y + 8, 48, 48, 'rgba(30,40,50,0.55)', '#8a96a4', 3, 4); P.rect(c, x + 14, y + 14 + (((x + y) / 64) % 3) * 4, 36, 34, 'rgba(160,200,230,0.35)', '#4a5664', 2, 3); P.ell(c, x + 32, y + 52, 4, 2, '#ffd040'); } },
    72(c, r, s) { base(c, s, 72, '#0a0a20', false); wash(c, '#06061a', 0.4); tinyStars(c, r, 180); const cx = S / 2, cy = S / 2; for (let i = 1; i < 9; i++) { c.strokeStyle = `rgba(150,180,255,${0.5 - i * 0.045})`; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, i * 34, 0, 6.283); c.stroke(); } P.glow(c, cx, cy, 70, 'rgba(200,220,255,0.9)'); c.strokeStyle = 'rgba(200,230,255,0.6)'; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx, S); c.stroke(); },
    73(c, r, s) { base(c, s, 73, '#0a4a50'); wash(c, '#0a6a70', 0.35); c.lineWidth = 3; for (let i = 0; i < S; i += 18) { c.strokeStyle = `rgba(180,255,250,${0.18 + (i % 54) / 300})`; c.beginPath(); for (let x = 0; x <= S; x += 16) c.lineTo(x, i + Math.sin(x / 40 + i / 30) * 6); c.stroke(); } scatter(c, r, 40, (k, r) => P.ell(k, 0, 0, 3 + r() * 9, 3 + r() * 9, 'rgba(220,255,255,0.3)', 'rgba(255,255,255,0.7)', 1.5)); },
    74(c, r, s) { base(c, s, 74, '#3a3030'); wash(c, '#2a2020', 0.4); for (let y = 0; y < S; y += 128) for (let x = 0; x < S; x += 128) { P.rect(c, x + 4, y + 4, 120, 120, P.shade(c, x + 64, y + 64, 60, 60, '#6a6670', '#3a3640'), '#141218', 3, 6); [[12, 12], [116, 12], [12, 116], [116, 116]].forEach(([dx, dy]) => P.ell(c, x + dx, y + dy, 4, 4, '#a8a4b0', '#141218', 1)); } scatter(c, r, 8, (k, r) => P.glow(k, 0, 0, 30 + r() * 30, 'rgba(255,140,40,0.55)')); scatter(c, r, 6, (k, r) => { k.rotate(r() * 6.3); P.bone(k, 0, 0, 30, 10, '#ff7ac8', '#5a0a3a'); }); },
    75(c, r, s) { base(c, s, 75, '#2a6a2a', false); wash(c, '#3a8a30', 0.4); c.lineWidth = 16; c.strokeStyle = 'rgba(220,190,130,0.85)'; c.beginPath(); c.arc(S / 2, S / 2, 170, 0, 6.283); c.stroke(); c.beginPath(); c.moveTo(0, S / 2); c.lineTo(S, S / 2); c.stroke(); scatter(c, r, 22, (k, r) => { const R = 12 + r() * 12; P.ell(k, 3, 4, R, R, 'rgba(0,0,0,0.25)'); P.ell(k, 0, 0, R, R, '#2a7a20', '#0a3a08', 2); P.ell(k, -R * 0.3, -R * 0.3, R * 0.4, R * 0.4, 'rgba(160,255,120,0.4)'); }); },
    76(c, r, s) { base(c, s, 76, '#06081a', false); wash(c, '#040616', 0.5); tinyStars(c, r, 260); const pts = []; for (let i = 0; i < 18; i++) pts.push([r() * S, r() * S]); c.strokeStyle = 'rgba(170,210,255,0.5)'; c.lineWidth = 1.5; pts.forEach((p, i) => { const q = pts[(i * 7 + 3) % pts.length]; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }); pts.forEach(([x, y]) => { P.glow(c, x, y, 8, 'rgba(220,240,255,0.95)'); }); scatter(c, r, 4, (k) => { P.ell(k, 0, 0, 14, 14, P.shade(k, 0, 0, 14, 14, '#ffe880', '#b08000'), '#402a00', 2); P.paw(k, 0, 0, 8, '#6a4a00'); }); },
    77(c, r, s) { base(c, s, 77, '#3a3a44', false); wash(c, '#2a2a34', 0.35); for (let y = 0; y < S; y += 96) for (let x = 0; x < S; x += 128) { P.poly(c, [[x + 14, y + 44], [x + 64, y + 10], [x + 114, y + 44], [x + 114, y + 88], [x + 14, y + 88]], '#8a4a2a', '#1a0a04', 3); P.ell(c, x + 64, y + 70, 14, 16, '#140804'); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2; for (let k = 54; k < 88; k += 8) { c.beginPath(); c.moveTo(x + 16, y + k); c.lineTo(x + 112, y + k); c.stroke(); } } scatter(c, r, 6, (k, r) => P.glow(k, 0, 0, 24 + r() * 20, 'rgba(255,190,90,0.45)')); },
    78(c, r, s) { base(c, s, 78, '#0a1838'); wash(c, '#081028', 0.35); tinyStars(c, r, 200, 0.9); const cx = S / 2, cy = S / 2; P.glow(c, cx, cy, 250, 'rgba(140,190,255,0.55)'); P.glow(c, cx, cy, 120, 'rgba(230,245,255,0.8)'); c.strokeStyle = 'rgba(230,245,255,0.55)'; c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; c.lineWidth = i % 2 ? 2 : 5; c.beginPath(); c.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); c.lineTo(cx + Math.cos(a) * (i % 2 ? 180 : 250), cy + Math.sin(a) * (i % 2 ? 180 : 250)); c.stroke(); } },
  };
  function ensureTerrain3(scene, biome) {
    const key = biome.terrainKey;
    if (scene.textures.exists(key)) return true;
    const painter = TERRAIN[biome.index];
    canvasTex(scene, key, S, S, (c) => { if (painter) painter(c, rng(biome.index * 7919), scene); else wash(c, '#0a1838', 1); });
    return true;
  }
  const PROFILES = {
    65: { weather: 'stars', amb: 'space', night: true }, 66: { weather: 'motes', amb: 'space', night: true }, 67: { weather: 'sand', amb: 'wind' },
    68: { weather: 'stars', amb: 'space', night: true }, 69: { weather: 'stars', amb: 'wind', night: true }, 70: { weather: 'embers', amb: 'space', night: true },
    71: { weather: 'motes', amb: 'hum' }, 72: { weather: 'stars', amb: 'pulsar', night: true }, 73: { weather: 'bubbles', amb: 'surf' },
    74: { weather: 'embers', amb: 'fire' }, 75: { weather: 'leaves', amb: 'wind' }, 76: { weather: 'stars', amb: 'space', night: true },
    77: { weather: 'embers', amb: 'hum', lightning: true }, 78: { weather: 'stars', amb: 'pulsar', lightning: true },
  };

  // ------------------------------------------------------------ callsigns (Rust graft, JS twin fallback)
  let aceCount = 0;
  const runSeed = (scene) => { const st = scene && scene._enc3; return st ? st.seed : 1; };
  const aceSeed = (scene, n) => (runSeed(scene) + Math.imul(n + 1, 0x9E3779B9)) >>> 0;
  function nameAce(scene, e) {
    const PL = POLY(); if (!PL || !scene._enc3) return;
    const seed = aceSeed(scene, aceCount++);
    const cs = PL.callsign(seed);
    e.setData('cg3Callsign', cs);
    // Aces fly in formation: label at most two at once, and only briefly, so the names never pile into a strip.
    if (scene._enc3.tags.length >= 2) return;
    const t = scene.add.text(e.x, e.y - 60, cs, { fontFamily: FONT, fontSize: '8px', fill: '#ffeeaa', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(60).setAlpha(0.95);
    scene._enc3.tags.push({ e, t, born: scene.time.now });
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
    hydrant: { delay: 110, fire(s, ib, st) {
      st.t = (st.t || 0) + 0.11; const sw = Math.sin(st.t * 1.4) * 0.95;
      [-1, 1].forEach((side) => shoot(s, ib.x + side * 120, ib.y + 10, Math.PI / 2 + side * 0.35 + sw * side, 250 + s.wave * 1.5, 'cg3_water', 1.3));
      if (((st.n = (st.n || 0) + 1) % 4) === 0) shoot(s, ib.x, ib.y + 120, Math.PI / 2 + sw * 0.6, 290, 'cg3_water', 1.6);
      if (st.n % 10 === 0) sfx('spray', s);
    } },
    squeak: { delay: 1000, fire(s, ib) {
      const aim = angTo(ib.x, ib.y, s.player.x, s.player.y); sfx('squeak', s);
      for (let i = -2; i <= 2; i++) { const b = shoot(s, ib.x, ib.y + 60, aim + i * 0.32, 210, 'cg3_ball', 1.15); if (b && s._enc3) s._enc3.bouncers.push({ b, n: 2 }); }
    } },
    lobs: { delay: 1500, fire(s, ib) {
      sfx('pop', s);
      for (let i = 0; i < 3; i++) {
        const tx = clamp(s.player.x + (i - 1) * 160, 40, dims(s)[0] - 40);
        const b = shoot(s, ib.x + (i - 1) * 60, ib.y + 40, angTo(ib.x, ib.y, tx, ib.y + 120) - 0.5, 260, 'cg3_ball', 1.5);
        if (!b) continue;
        b.body.setAccelerationY(330);
        s.time.delayedCall(900 + i * 80, () => { if (!b.active || !alive(s)) return; sfx('squeak', s); for (let k = 0; k < 8; k++) shoot(s, b.x, b.y, k * Math.PI / 4, 170, 'cg3_squeak', 1.2); b.destroy(); });
      }
    } },
    bark: { delay: 1350, fire(s, ib, st) {
      sfx('bark', s, true);
      const n = 26, gap = (st.g = ((st.g || 0) + 7 + ((Math.random() * 5) | 0)) % n);
      for (let i = 0; i < n; i++) { const d = (i - gap + n) % n; if (d < 4) continue; shoot(s, ib.x, ib.y + 40, i * Math.PI * 2 / n, 150 + s.wave * 0.8, null, 1.35, 0x90b0ff); }
    } },
    star: { delay: 130, fire(s, ib, st) {
      st.a = (st.a || 0) + 0.085; st.n = (st.n || 0) + 1;
      for (let i = 0; i < 5; i++) shoot(s, ib.x, ib.y + 20, st.a + i * Math.PI * 2 / 5, 175, 'cg3_star', 1.1);
      if (st.n % 22 === 0) { sfx('flare', s); s.time.delayedCall(780, () => { if (!ib.active || !alive(s)) return; const aim = angTo(ib.x, ib.y, s.player.x, s.player.y); for (let k = 0; k < 16; k++) shoot(s, ib.x, ib.y + 20, aim + (k - 7.5) * 0.12, 240 + (k % 2) * 40, 'cg3_star', 1.4); }); }
    } },
  };
  function warning(scene, def, cs, tag) {
    const [W, H] = dims(scene), y = H * 0.33;
    const c = scene.add.container(0, y).setDepth(225).setAlpha(0);
    const band = scene.add.graphics();
    const drawBand = (ph) => { band.clear(); band.fillStyle(0x000000, 0.72).fillRect(0, -54, W, 108); for (let x = -60; x < W + 60; x += 40) { band.fillStyle(0xffd020, 0.95); band.fillPoints([{ x: x + ph, y: -54 }, { x: x + 20 + ph, y: -54 }, { x: x + 4 + ph, y: -40 }, { x: x - 16 + ph, y: -40 }], true); band.fillPoints([{ x: x - ph, y: 40 }, { x: x + 20 - ph, y: 40 }, { x: x + 4 - ph, y: 54 }, { x: x - 16 - ph, y: 54 }], true); } };
    const t1 = scene.add.text(W / 2, -16, 'WARNING', { fontFamily: FONT, fontSize: '26px', fill: '#ff3030', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    const t2 = scene.add.text(W / 2, 14, def.name, { fontFamily: FONT, fontSize: '12px', fill: '#' + def.tint.toString(16).padStart(6, '0'), stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    const t3 = scene.add.text(W / 2, 32, cs ? 'PILOT ' + cs + '   ' + tag : '', { fontFamily: FONT, fontSize: '8px', fill: '#ffeeaa', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    c.add([band, t1, t2, t3]);
    const o = { ph: 0 };
    scene.tweens.add({ targets: o, ph: 40, duration: 500, repeat: 5, onUpdate: () => drawBand(o.ph) });
    scene.tweens.add({ targets: t1, alpha: 0.25, duration: 180, yoyo: true, repeat: 7 });
    scene.tweens.add({ targets: c, alpha: 1, duration: 200, yoyo: true, hold: 2300, onComplete: () => c.destroy() });
    sfx('klaxon', scene);
  }
  function onIntBossSpawn3(scene, ib) {
    const def = BOSSES[parseInt(String(ib.texture.key).slice(8), 10) - 1]; if (!def) return;
    ib.setBlendMode(0).setScale(ib.scaleX * 2.8).setData('cg3Boss', def.name).setData('cgxName', def.name);
    if (ib.body && ib.setImmovable) ib.setImmovable(true);
    scene.time.delayedCall(1850, () => { if (ib.active) scene.tweens.add({ targets: ib, y: 104, duration: 1100, ease: 'Sine.easeOut' }); });
    const old = ib.getData('shootTimer'); if (old) old.remove();
    const pat = PATTERNS[def.pattern], pst = {};
    const t = scene.time.addEvent({ delay: Math.max(100, pat.delay - Math.max(0, sectorOf(scene) - FIRST) * 10), loop: true, callback: () => { if (ib.active && ib.y > 40 && alive(scene)) pat.fire(scene, ib, pst); } });
    ib.setData('shootTimer', t);
    const PL = POLY(), seed = aceSeed(scene, 1000 + aceCount++);
    const cs = PL ? PL.callsign(seed) : '', tag = PL ? PL.kennelTag(seed) : '';
    if (cs) ib.setData('cg3Callsign', cs);
    warning(scene, def, cs, tag);
    sfx('bark', scene, true);
    if (fxLevel() >= 2 && ib.preFX) { try { ib.preFX.addGlow(def.tint, 3, 0, false, 0.1, 10); } catch (e) {} }
    const st2 = scene._enc2; if (st2) st2.bosses.push(ib);
  }

  // ------------------------------------------------------------ hazards 7-9
  const HAZARD_NAMES = { 7: 'FETCH BALL RICOCHETS', 8: 'BARK RINGS', 9: 'DOG STAR FLARES' };
  const hit = (scene) => { const S2 = STG(); if (S2) S2.hazardHit(scene); };
  function fetchBalls(scene, sector) {
    const [W] = dims(scene), st = scene._enc3;
    const n = 3 + Math.min(3, ((sector - FIRST) / 4) | 0);
    sfx('squeak', scene);
    for (let i = 0; i < n; i++) scene.time.delayedCall(i * 260, () => {
      if (!scene._enc3 || !alive(scene)) return;
      const x = rand(60, W - 60), img = scene.add.image(x, -30, 'cg3_ball').setDepth(57).setScale(1.3);
      st.balls.push({ img, vx: rand(170, 280) * (Math.random() < 0.5 ? -1 : 1), vy: rand(150, 220) + (sector - FIRST) * 5, spin: rand(-8, 8), bounces: 4 });
    });
  }
  function barkRing(scene, sector) {
    const [W, H] = dims(scene), st = scene._enc3;
    const x = rand(W * 0.2, W * 0.8), y = rand(H * 0.08, H * 0.3);
    const warn = scene.add.image(x, y, 'cgx_warn').setScale(0.6).setDepth(58);
    scene.tweens.add({ targets: warn, alpha: { from: 1, to: 0.2 }, duration: 110, yoyo: true, repeat: 3 });
    scene.time.delayedCall(800, () => {
      warn.destroy();
      if (!scene._enc3 || !alive(scene)) return;
      sfx('bark', scene, false); sfx('ring', scene);
      const count = sector >= 74 ? 2 : 1;
      for (let k = 0; k < count; k++) scene.time.delayedCall(k * 520, () => {
        if (!scene._enc3) return;
        st.rings.push({ x, y, r: 10, speed: 230 + (sector - FIRST) * 6, gap: angTo(x, y, scene.player.x, scene.player.y) + rand(-1.2, 1.2), half: 0.42, gfx: scene.add.graphics().setDepth(57).setBlendMode(1) });
      });
    });
  }
  function flares(scene, sector) {
    const [W, H] = dims(scene), st = scene._enc3;
    const n = 2 + Math.min(3, ((sector - FIRST) / 4) | 0);
    sfx('flare', scene);
    for (let i = 0; i < n; i++) {
      const x = i === 0 ? clamp(scene.player.x, 40, W - 40) : rand(40, W - 40);
      const warn = scene.add.rectangle(x, H / 2, 46, H, 0x88bbff, 0.14).setDepth(56).setStrokeStyle(2, 0xbbddff, 0.6);
      scene.tweens.add({ targets: warn, alpha: { from: 0.9, to: 0.25 }, duration: 120, yoyo: true, repeat: 3 });
      scene.time.delayedCall(950 + i * 90, () => {
        warn.destroy();
        if (!scene._enc3 || !alive(scene)) return;
        const beam = scene.add.image(x, H / 2, 'cg3_beam').setDepth(57).setBlendMode(1).setDisplaySize(52, H).setAlpha(0.95);
        if (scene.cameras && scene.cameras.main && fxLevel() >= 1) scene.cameras.main.shake(120, 0.003);
        st.beams.push({ x, img: beam, life: 0.65 });
      });
    }
  }
  function hazard3(scene, b) {
    if (!scene || !scene._enc3 || !b || !alive(scene)) return;
    if (b.hazard === 7) fetchBalls(scene, b.index); else if (b.hazard === 8) barkRing(scene, b.index); else if (b.hazard === 9) flares(scene, b.index);
  }
  function tickHazards(scene, dt) {
    const st = scene._enc3, p = scene.player, [W, H] = dims(scene), live = alive(scene);
    const shots = [].concat(scene.bullets ? scene.bullets.getChildren() : [], scene.optionBullets ? scene.optionBullets.getChildren() : []);
    st.balls = st.balls.filter((o) => {
      const im = o.img; im.x += o.vx * dt; im.y += o.vy * dt; im.rotation += o.spin * dt;
      if ((im.x < 22 && o.vx < 0) || (im.x > W - 22 && o.vx > 0)) { if (o.bounces-- > 0) { o.vx = -o.vx; sfx('ricochet', scene); } }
      let dead = false;
      for (const sh of shots) if (sh.active && Math.abs(sh.x - im.x) < 26 && Math.abs(sh.y - im.y) < 30) { sh.destroy(); dead = true; break; }
      if (dead) {
        scene.score += 150; if (scene.updateHighScoreText) scene.updateHighScoreText();
        if (scene.displayScore) { try { scene.displayScore(im.x, im.y, 150, { fontSize: '16px' }); } catch (e) {} }
        ENC() && ENC().burst(scene, im.x, im.y, 0.3); sfx('squeak', scene);
        st.ballsShot++; const A = ACH(); if (A && A.onBallShot) A.onBallShot();
        im.destroy(); return false;
      }
      if (live && Math.hypot(p.x - im.x, p.y - im.y) < 30) hit(scene);
      if (im.y > H + 50 || im.x < -60 || im.x > W + 60) { im.destroy(); return false; }
      return true;
    });
    st.rings = st.rings.filter((o) => {
      o.r += o.speed * dt;
      const a = Math.min(1, (900 - o.r) / 300);
      o.gfx.clear().lineStyle(10, 0x90b0ff, 0.35 * a).beginPath().arc(o.x, o.y, o.r, o.gap + o.half, o.gap - o.half + Math.PI * 2, false).strokePath();
      o.gfx.lineStyle(3, 0xffffff, 0.9 * a).beginPath().arc(o.x, o.y, o.r, o.gap + o.half, o.gap - o.half + Math.PI * 2, false).strokePath();
      if (live) {
        const d = Math.hypot(p.x - o.x, p.y - o.y);
        if (Math.abs(d - o.r) < 12) { let da = Math.atan2(p.y - o.y, p.x - o.x) - o.gap; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > o.half) hit(scene); }
      }
      if (o.r > 900) { o.gfx.destroy(); return false; }
      return true;
    });
    st.beams = st.beams.filter((o) => {
      o.life -= dt; o.img.setAlpha(Math.max(0, o.life / 0.65)).setDisplaySize(52 + Math.sin(o.life * 40) * 6, H);
      if (live && o.life > 0.12 && Math.abs(p.x - o.x) < 26) hit(scene);
      if (o.life <= 0) { o.img.destroy(); return false; }
      return true;
    });
    st.bouncers = st.bouncers.filter((o) => {
      const b = o.b; if (!b.active || !b.body) return false;
      if (o.n > 0 && ((b.x < 14 && b.body.velocity.x < 0) || (b.x > W - 14 && b.body.velocity.x > 0))) { b.body.velocity.x *= -1; o.n--; sfx('ricochet', scene); }
      return o.n > 0;
    });
  }

  // ------------------------------------------------------------ sky, warp, sector card
  function applySky(scene) {
    const st = scene._enc3; if (!st) return;
    const s = sectorOf(scene), on = s >= FIRST, fx = fxLevel();
    st.on = on;
    st.stars1.setVisible(on && fx >= 1); st.stars2.setVisible(on && fx >= 1);
    st.dogstar.setVisible(on && fx >= 1);
    if (on) st.dogTarget = 0.35 + 1.25 * clamp((s - FIRST) / (LAST - FIRST), 0, 1);
  }
  function warp(scene) {
    if (fxLevel() < 1) return;
    const [W, H] = dims(scene), gfx = scene.add.graphics().setDepth(170).setBlendMode(1);
    const lines = []; for (let i = 0; i < 60; i++) lines.push({ a: Math.random() * Math.PI * 2, d: rand(10, 80), v: rand(500, 1300), w: rand(1, 3) });
    const o = { t: 0 };
    sfx('warp', scene);
    scene.tweens.add({ targets: o, t: 1, duration: 950, onUpdate: () => {
      gfx.clear(); const cx = W / 2, cy = H * 0.42, al = 1 - o.t;
      lines.forEach((l) => { const d0 = l.d + l.v * o.t, d1 = d0 + 40 + 260 * o.t; gfx.lineStyle(l.w, 0xcfe4ff, al).beginPath().moveTo(cx + Math.cos(l.a) * d0, cy + Math.sin(l.a) * d0).lineTo(cx + Math.cos(l.a) * d1, cy + Math.sin(l.a) * d1).strokePath(); });
    }, onComplete: () => gfx.destroy() });
    const st = scene._enc3; if (st) { st.boost = 9; }
  }
  function onSector3(scene, b) {
    const st = scene._enc3; if (!st) return;
    applySky(scene);
    const [W] = dims(scene);
    sfx('stinger', scene, b.index);
    warp(scene);
    const PL = POLY(), chart = PL ? PL.chart(st.seed) : null;
    const w = 600, h = chart ? 150 : 44;
    const c = scene.add.container(W / 2, 214 + h / 2 - 22).setDepth(181).setAlpha(0);
    const bg = scene.add.rectangle(0, 0, w, h, 0x000814, 0.66).setStrokeStyle(2, 0x6a9aff, 0.8);
    const lights = scene.add.graphics();
    const txt = scene.add.text(0, -h / 2 + 18, 'ENCORE III  -  THE DOG STAR  -  SECTOR ' + b.index + ' / ' + LAST, { fontFamily: FONT, fontSize: '10px', fill: '#cfe4ff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    c.add([bg, lights, txt]);
    let gfx = null, cur = null;
    if (chart) {
      gfx = scene.add.graphics(); c.add(gfx);
      const bx = -w / 2 + 30, by = -h / 2 + 34, bw = w - 60, bh = h - 50, idx = b.index - FIRST;
      const pos = (s) => [bx + (s.x - 35) / 950 * bw, by + (s.y - 120) / 760 * bh];
      chart.edges.forEach(([a, z]) => { const route = z === a + 1, [x1, y1] = pos(chart.stars[a]), [x2, y2] = pos(chart.stars[z]); gfx.lineStyle(route ? 2 : 1, route ? (z <= idx ? 0xffd27a : 0x5a7ab0) : 0x2a3a6a, route ? 0.9 : 0.6).beginPath().moveTo(x1, y1).lineTo(x2, y2).strokePath(); });
      chart.stars.forEach((s, i) => { const [x, y] = pos(s), r = 1.5 + s.mag * 0.9; if (i < idx) gfx.fillStyle(0xffd27a, 1).fillCircle(x, y, r); else if (i > idx) gfx.lineStyle(1, 0xaac4ff, 0.8).strokeCircle(x, y, r); });
      const [cx, cy] = pos(chart.stars[clamp(idx, 0, chart.stars.length - 1)]);
      cur = scene.add.image(cx, cy, 'cg3_paw').setScale(0.7).setTint(0x7affc8); c.add(cur);
      scene.tweens.add({ targets: cur, scale: 1.1, duration: 380, yoyo: true, repeat: 5 });
      c.add(scene.add.text(w / 2 - 12, h / 2 - 10, 'SIRIUS', { fontFamily: FONT, fontSize: '7px', fill: '#aac4ff' }).setOrigin(1, 1));
    }
    const draw = (ph) => { lights.clear(); const per = 2 * (w + h); for (let i = 0; i < 20; i++) { let d = ((i / 20) * per + ph) % per, x, y; if (d < w) { x = -w / 2 + d; y = -h / 2; } else if ((d -= w) < h) { x = w / 2; y = -h / 2 + d; } else if ((d -= h) < w) { x = w / 2 - d; y = h / 2; } else { x = -w / 2; y = h / 2 - (d - w); } lights.fillStyle(i % 2 ? 0xffd27a : 0x9fc4ff, 1).fillCircle(x, y, 3.2).fillCircle(x - 3, y - 4, 1.4).fillCircle(x + 3, y - 4, 1.4); } };
    const o = { ph: 0 };
    scene.tweens.add({ targets: o, ph: 700, duration: 3600, onUpdate: () => draw(o.ph) });
    scene.tweens.add({ targets: c, alpha: 1, duration: 350, yoyo: true, hold: 2900, delay: 500, onComplete: () => c.destroy() });
  }

  // ------------------------------------------------------------ attach / tick
  function attach3(scene) {
    if (!scene || !scene.add) return;
    ensureOwn(scene);
    const [W, H] = dims(scene);
    const st = scene._enc3 = { seed: ((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0) || 1, balls: [], rings: [], beams: [], bouncers: [], tags: [], ballsShot: 0, on: false, boost: 0, dogTarget: 0.35, dogScale: 0.35, lastT: scene.time.now };
    st.stars1 = scene.add.tileSprite(W / 2, H / 2, W, H, 'cg3_stars1').setDepth(-1.6).setBlendMode(1).setAlpha(0.8).setVisible(false);
    st.stars2 = scene.add.tileSprite(W / 2, H / 2, W, H, 'cg3_stars2').setDepth(-1.5).setBlendMode(1).setAlpha(0.9).setVisible(false);
    st.dogstar = scene.add.image(W * 0.8, H * 0.16, 'cg3_dogstar').setDepth(-1.55).setBlendMode(1).setScale(0.35).setVisible(false);
    aceCount = 0;
    scene.events.once('shutdown', () => { scene._enc3 = null; });
  }
  function tick3(scene, t) {
    const st = scene._enc3; if (!st) return;
    const dt = Math.min(0.05, Math.max(0, (t - st.lastT) / 1000)); st.lastT = t;
    if (st.on) {
      const fx = fxLevel(), sp = 1 + st.boost;
      st.boost = Math.max(0, st.boost - dt * 10);
      if (fx >= 1) { st.stars1.tilePositionY -= 0.5 * sp; st.stars2.tilePositionY -= 1.3 * sp; }
      st.dogScale += (st.dogTarget - st.dogScale) * Math.min(1, dt * 0.8);
      st.dogstar.setScale(st.dogScale * (1 + Math.sin(t / 380) * 0.04)).setRotation(t / 9000).setAlpha(0.75 + Math.sin(t / 610) * 0.2);
    }
    st.tags = st.tags.filter((o) => { const age = scene.time.now - (o.born || 0); if (!o.e.active || age > 4200) { o.t.destroy(); return false; } if (age > 3400) o.t.setAlpha(0.95 * (4200 - age) / 800); o.t.setPosition(o.e.x, o.e.y - o.e.displayHeight * 0.55 - 10); return true; });
    tickHazards(scene, dt);
  }

  // ------------------------------------------------------------ wrap Encore II in place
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
      if (scene && scene.textures && biome && biome.index >= FIRST) return ensureTerrain3(scene, biome);
      return O.ensureTerrain(scene, biome);
    },
    profileFor(biome) {
      const p = biome && PROFILES[biome.index];
      return p ? Object.assign({ weather: 'none', amb: 'space', lightning: false, night: false }, p) : O.profileFor(biome);
    },
    airKeyFor(scene, tier, wave, sector) {
      if (sector >= FIRST && scene && scene.textures) {
        if (!texturesReady) ensureOwn(scene);
        if (Math.random() < 0.72) { const list = AIR_BY_TIER[tier] || AIR_BY_TIER.low; return list[(Math.random() * list.length) | 0]; }
      }
      return O.airKeyFor(scene, tier, wave, sector);
    },
    intBossKeyFor(wave, sector) {
      if (sector >= FIRST) {
        const kern = K();
        const v = kern.miniboss_variant ? kern.miniboss_variant(sector) : ((sector - FIRST) % 5) + 7;
        const d = BOSSES[v - 7]; return d ? d.key : BOSSES[0].key;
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
      if (!e || !e.texture || !isOwn(e.texture.key, 'cg3_air')) return O.onAirSpawn(scene, e);
      const i = parseInt(e.texture.key.slice(7), 10), a = AIR[i - 1]; if (!a) return;
      e.setScale(e.scaleX * 3.05).setBlendMode(0).setData('cg3Type', i).setData('cgxName', a.name);
      if (a.tier === 'ace') { e.setTint(0xeef4ff); nameAce(scene, e); } else if (a.tier === 'elite') e.setTint(0xffe0f0); else e.clearTint();
      if (a.spin) scene.tweens.add({ targets: e, angle: e.angle + 360, duration: 900, repeat: -1 });
      if (a.name === 'SQUEAKY TOY SAUCER' && Math.random() < 0.3) sfx('squeak', scene);
    },
    onGroundSpawn(scene, gt) {
      if (!gt || !gt.texture || !isOwn(String(gt.texture.key), 'cg3_g_')) return O.onGroundSpawn(scene, gt);
      const hi = gt.width > 200;
      gt.setBlendMode(0).setScale(hi ? 1.5 : 0.8).setData('cgx', true).setData('cg3', true);
      try { const r = 40; gt.body.setCircle(r, gt.width / 2 - r, gt.height / 2 - r); } catch (e) {}
    },
    onIntBossSpawn(scene, ib) {
      if (!ib || !ib.texture || !isOwn(String(ib.texture.key), 'cg3_boss')) return O.onIntBossSpawn(scene, ib);
      onIntBossSpawn3(scene, ib);
    },
    onSector(scene, b) {
      if (b && b.index >= FIRST) return onSector3(scene, b);
      applySky(scene);
      return O.onSector(scene, b);
    },
    hazard(scene, b) {
      if (b && b.hazard >= 7) return hazard3(scene, b);
      return O.hazard(scene, b);
    },
    attach(scene) { O.attach(scene); attach3(scene); },
    tick(scene, t) { O.tick(scene, t); tick3(scene, t); },
  });

  g.CATTIER_ENCORE_III = {
    VERSION, FIRST, LAST, AIR, BOSSES, GROUND, HAZARD_NAMES, PATTERNS, TERRAIN, BASES, PROFILES,
    ensureTextures: ensureOwn, onSector: onSector3, hazard: hazard3, original: O,
  };
})(typeof window !== 'undefined' ? window : globalThis);
