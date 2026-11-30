// CattierEncoreII.js — Getting Even Cattier! v3.18 "Encore II" content layer.
// Fourteen new sectors (51-64), a dog-and-household legion of 12 new air
// enemies, 6 named minibosses with their own fire patterns, 9 new ground
// targets, 3 new sector hazards, polyasset-seeded terrains and a cloud
// parallax deck. All sprites are painted at runtime on canvases; terrain bases
// are small polyasset stills kaleido-mirrored up to 512px. Additive only.
(function (g) {
  const VERSION = '4.32';
  const ENC = () => g.CATTIER_ENCORE;
  const STG = () => g.CATTIER_ENCORE_STAGES;
  const ART = () => g.CATTIER_ENCORE_ART;
  const K = () => g.CATTIER_KERNEL || {};
  const FONT = "'Press Start 2P'";
  const FIRST = 51, LAST = 64;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dims = (s) => [s.sys.game.config.width, s.sys.game.config.height];
  const sfx = (n, s, a) => { const E = ENC(); if (E && E.sfx) E.sfx(n, s, a); };
  const alive = (s) => !!(s && s.sys && s.sys.isActive() && !s.gameOver && s.player && s.player.active);
  const fxLevel = () => { const E = ENC(); return E && E.prefs ? E.prefs.fx : 2; };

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

  // ------------------------------------------------------------ paint kit
  const P = {
    ell(c, x, y, rx, ry, fill, stroke, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    poly(c, pts, fill, stroke, lw) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    rect(c, x, y, w, h, fill, stroke, lw, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r || 0); else c.rect(x, y, w, h); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.stroke(); } },
    glow(c, x, y, r, col) { const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); },
    shade(c, x, y, rx, ry, a, b) { const gr = c.createLinearGradient(x - rx, y - ry, x + rx, y + ry); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; },
    eye(c, x, y, r, iris) { P.ell(c, x, y, r, r, '#fff', '#111', 2); P.ell(c, x, y + r * 0.25, r * 0.55, r * 0.55, iris || '#111'); P.ell(c, x - r * 0.25, y - r * 0.1, r * 0.2, r * 0.2, '#fff'); },
    mirror(c, w, fn) { fn(); c.save(); c.translate(w, 0); c.scale(-1, 1); fn(); c.restore(); },
  };

  // ------------------------------------------------------------ air legion
  // Painted nose-DOWN (toward the player); main.js mirrors horizontally.
  const AIR = [
    { name: 'PUG DRONE', tier: 'low', paint(c) { // pug face with rotor ears
      P.mirror(c, 256, () => { P.ell(c, 58, 70, 44, 10, 'rgba(200,220,255,0.35)', '#8899aa', 2); P.rect(c, 84, 72, 10, 26, '#555'); });
      P.ell(c, 128, 132, 70, 64, P.shade(c, 128, 132, 70, 64, '#e8c890', '#a07840'), '#3a2a10', 4);
      P.ell(c, 128, 160, 40, 30, '#2a2020'); P.ell(c, 128, 150, 14, 9, '#000');
      P.eye(c, 98, 118, 14, '#2a1a0a'); P.eye(c, 158, 118, 14, '#2a1a0a');
      c.strokeStyle = '#5a3a1a'; c.lineWidth = 3; [104, 116, 128].forEach((y) => { c.beginPath(); c.moveTo(100, y - 20); c.quadraticCurveTo(128, y - 30, 156, y - 20); c.stroke(); });
      P.glow(c, 128, 200, 30, 'rgba(255,80,80,0.8)'); } },
    { name: 'SPRAY BOTTLE JET', tier: 'low', paint(c) {
      P.poly(c, [[60, 120], [128, 90], [196, 120], [128, 140]], '#3a8adf', '#123', 3);
      P.rect(c, 98, 40, 60, 140, P.shade(c, 128, 110, 30, 70, '#9fe0ff', '#3a9ad0'), '#124', 4, 18);
      P.rect(c, 108, 52, 40, 70, 'rgba(255,255,255,0.35)', null, 0, 10);
      P.rect(c, 110, 180, 36, 30, '#f04a6a', '#400', 3, 4); P.poly(c, [[118, 210], [138, 210], [132, 236], [124, 236]], '#e33', '#400', 2);
      P.rect(c, 146, 186, 30, 10, '#f04a6a', '#400', 2, 3);
      for (let i = 0; i < 6; i++) P.ell(c, 128 + (i - 2.5) * 6, 244 + (i % 2) * 4, 3, 3, 'rgba(160,220,255,0.9)'); } },
    { name: 'VACUUM SAUCER', tier: 'low', paint(c) {
      P.ell(c, 128, 136, 112, 46, P.shade(c, 128, 136, 112, 46, '#c8c8d8', '#55556a'), '#223', 4);
      P.ell(c, 128, 118, 56, 34, '#7b2fbe', '#201030', 3); P.ell(c, 112, 108, 18, 10, 'rgba(255,255,255,0.5)');
      for (let i = 0; i < 8; i++) P.ell(c, 34 + i * 27, 148, 7, 5, i % 2 ? '#ffde40' : '#40e0ff');
      P.ell(c, 128, 176, 34, 14, '#111', '#444', 3); P.glow(c, 128, 196, 40, 'rgba(160,120,255,0.7)'); } },
    { name: 'SQUIRREL GLIDER', tier: 'low', paint(c) {
      P.poly(c, [[20, 90], [128, 60], [236, 90], [210, 170], [128, 150], [46, 170]], '#b07040', '#402010', 4);
      P.ell(c, 128, 120, 34, 58, '#c88a50', '#402010', 3); P.ell(c, 128, 174, 26, 22, '#d8a070', '#402010', 3);
      P.eye(c, 116, 170, 7); P.eye(c, 140, 170, 7); P.ell(c, 128, 188, 5, 4, '#111');
      P.poly(c, [[108, 158], [100, 140], [118, 154]], '#a06030'); P.poly(c, [[148, 158], [156, 140], [138, 154]], '#a06030');
      c.fillStyle = '#c88a50'; c.beginPath(); c.moveTo(128, 64); c.bezierCurveTo(70, 30, 90, -10, 150, 8); c.bezierCurveTo(110, 20, 120, 40, 140, 66); c.fill(); } },
    { name: 'CROW FIGHTER', tier: 'low', paint(c) {
      P.poly(c, [[10, 70], [90, 100], [128, 80], [166, 100], [246, 70], [190, 140], [128, 130], [66, 140]], '#1a1a28', '#000', 3);
      P.mirror(c, 256, () => { for (let i = 0; i < 4; i++) P.poly(c, [[30 + i * 18, 84 + i * 6], [44 + i * 18, 140], [52 + i * 18, 92 + i * 6]], '#2a2a40'); });
      P.ell(c, 128, 130, 26, 56, '#222234', '#000', 3); P.poly(c, [[118, 178], [138, 178], [128, 214]], '#f0b020', '#503000', 2);
      P.ell(c, 116, 160, 6, 6, '#ff3030'); P.ell(c, 140, 160, 6, 6, '#ff3030'); P.glow(c, 128, 60, 26, 'rgba(255,120,40,0.6)'); } },
    { name: 'ROBO-MOUSE ROCKET', tier: 'mid', paint(c) {
      P.rect(c, 96, 30, 64, 150, P.shade(c, 128, 100, 32, 75, '#d0d4e0', '#707890'), '#223', 4, 30);
      P.poly(c, [[96, 60], [60, 30], [70, 90]], '#c03030', '#300', 3); P.poly(c, [[160, 60], [196, 30], [186, 90]], '#c03030', '#300', 3);
      P.ell(c, 128, 196, 34, 30, '#b8bcc8', '#223', 3); P.ell(c, 98, 170, 18, 18, '#f0a0b0', '#223', 3); P.ell(c, 158, 170, 18, 18, '#f0a0b0', '#223', 3);
      P.ell(c, 116, 196, 6, 6, '#ff2040'); P.ell(c, 140, 196, 6, 6, '#ff2040'); P.ell(c, 128, 222, 6, 5, '#f68');
      P.glow(c, 128, 20, 30, 'rgba(255,170,40,0.9)'); c.strokeStyle = '#999'; c.lineWidth = 2; c.beginPath(); c.moveTo(128, 30); c.quadraticCurveTo(170, 0, 150, -10); c.stroke(); } },
    { name: 'BATH BOMB', tier: 'mid', paint(c) {
      P.ell(c, 128, 128, 88, 88, P.shade(c, 128, 128, 88, 88, '#ff9ad8', '#8a3ad0'), '#401050', 4);
      const r = rng(77); for (let i = 0; i < 70; i++) P.ell(c, 60 + r() * 136, 60 + r() * 136, 2 + r() * 3, 2 + r() * 3, ['#fff', '#ffe060', '#60e0ff'][i % 3]);
      P.ell(c, 100, 92, 26, 16, 'rgba(255,255,255,0.45)');
      c.strokeStyle = '#ffe060'; c.lineWidth = 6; c.beginPath(); c.moveTo(128, 40); c.quadraticCurveTo(150, 10, 170, 18); c.stroke(); P.glow(c, 172, 18, 18, 'rgba(255,240,120,1)'); } },
    { name: 'MAILMAN GYRO', tier: 'mid', paint(c) {
      P.ell(c, 128, 40, 118, 10, 'rgba(220,220,240,0.4)', '#889', 2); P.rect(c, 124, 40, 8, 40, '#444');
      P.rect(c, 70, 76, 116, 100, P.shade(c, 128, 126, 58, 50, '#4a7ad8', '#1a3a80'), '#0a1530', 4, 22);
      P.rect(c, 86, 150, 84, 56, '#e8dcc0', '#4a3a20', 3, 4); P.poly(c, [[86, 150], [128, 182], [170, 150]], null, '#4a3a20', 3);
      P.ell(c, 128, 110, 26, 22, '#f0c8a0', '#402010', 3); P.rect(c, 98, 82, 60, 16, '#1a3a80', '#0a1530', 2, 6); P.eye(c, 118, 112, 5); P.eye(c, 138, 112, 5);
      P.poly(c, [[186, 120], [236, 100], [236, 140]], '#4a7ad8', '#0a1530', 3); } },
    { name: 'HOUND BOMBER', tier: 'elite', paint(c) {
      P.poly(c, [[6, 110], [128, 70], [250, 110], [230, 140], [128, 120], [26, 140]], '#6a5a3a', '#201808', 4);
      P.rect(c, 92, 30, 72, 160, P.shade(c, 128, 110, 36, 80, '#8a7a5a', '#4a3a20'), '#201808', 4, 30);
      P.ell(c, 128, 200, 40, 40, '#a08060', '#201808', 4); P.ell(c, 90, 196, 16, 34, '#5a4020', '#201808', 3); P.ell(c, 166, 196, 16, 34, '#5a4020', '#201808', 3);
      P.eye(c, 114, 196, 7, '#300'); P.eye(c, 142, 196, 7, '#300'); P.ell(c, 128, 226, 10, 7, '#111');
      [50, 206].forEach((x) => { P.rect(c, x - 10, 120, 20, 34, '#333', '#000', 2, 6); P.ell(c, x, 160, 8, 8, '#e33'); });
      P.glow(c, 128, 22, 30, 'rgba(255,140,60,0.8)'); } },
    { name: 'CUCUMBER TORPEDO', tier: 'elite', paint(c) {
      P.rect(c, 98, 20, 60, 210, P.shade(c, 128, 125, 30, 105, '#7ed060', '#2a6a20'), '#0a2a08', 4, 30);
      const r = rng(31); for (let i = 0; i < 26; i++) P.ell(c, 104 + r() * 48, 34 + r() * 180, 2.5, 2.5, '#d8f0a0');
      P.mirror(c, 256, () => P.poly(c, [[98, 40], [62, 10], [74, 70]], '#3a8a30', '#0a2a08', 3));
      P.ell(c, 114, 196, 8, 8, '#fff', '#000', 2); P.ell(c, 142, 196, 8, 8, '#fff', '#000', 2); P.ell(c, 114, 198, 4, 4, '#000'); P.ell(c, 142, 198, 4, 4, '#000');
      c.strokeStyle = '#0a2a08'; c.lineWidth = 3; c.beginPath(); c.arc(128, 214, 12, 0.2, Math.PI - 0.2); c.stroke(); P.glow(c, 128, 12, 26, 'rgba(160,255,120,0.9)'); } },
    { name: 'HAIRDRYER JET', tier: 'ace', paint(c) {
      P.rect(c, 70, 40, 116, 120, P.shade(c, 128, 100, 58, 60, '#ff6aa0', '#a01a50'), '#300', 4, 50);
      P.rect(c, 104, 150, 48, 96, '#e05088', '#300', 4, 10); P.ell(c, 128, 100, 40, 40, '#222', '#000', 3);
      for (let i = 0; i < 6; i++) { c.save(); c.translate(128, 100); c.rotate(i * Math.PI / 3); P.poly(c, [[0, 0], [10, -36], [-6, -36]], '#888'); c.restore(); }
      P.mirror(c, 256, () => P.poly(c, [[70, 90], [10, 150], [72, 140]], '#ff8ab8', '#300', 3));
      P.glow(c, 128, 250, 34, 'rgba(255,90,40,1)'); P.glow(c, 128, 250, 18, 'rgba(255,255,200,1)'); } },
    { name: 'DOORBELL DRONE', tier: 'ace', paint(c) {
      P.ell(c, 128, 128, 96, 96, P.shade(c, 128, 128, 96, 96, '#ffe070', '#b08010'), '#402a00', 5);
      P.ell(c, 128, 128, 60, 60, '#f8f0d8', '#402a00', 4); P.ell(c, 128, 128, 30, 30, P.shade(c, 128, 128, 30, 30, '#ff6060', '#901010'), '#300', 4);
      P.ell(c, 118, 118, 10, 7, 'rgba(255,255,255,0.7)');
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const x = 128 + Math.cos(a) * 104, y = 128 + Math.sin(a) * 104; P.ell(c, x, y, 26, 8, 'rgba(220,230,255,0.4)', '#889', 2); }
      c.strokeStyle = 'rgba(255,240,140,0.8)'; c.lineWidth = 4; [110, 122].forEach((r) => { c.beginPath(); c.arc(128, 128, r, 0.3, 1.2); c.stroke(); c.beginPath(); c.arc(128, 128, r, Math.PI + 0.3, Math.PI + 1.2); c.stroke(); }); } },
  ];
  const AIR_BY_TIER = { low: [], mid: [], elite: [], ace: [] };
  AIR.forEach((a, i) => { a.key = 'cgx_air' + String(i + 1).padStart(2, '0'); AIR_BY_TIER[a.tier].push(a.key); });

  // ------------------------------------------------------------ minibosses (320px)
  const BOSSES = [
    { name: 'VACUUM LEVIATHAN', pattern: 'spiral', tint: 0xb080ff, paint(c) {
      P.rect(c, 60, 30, 200, 200, P.shade(c, 160, 130, 100, 100, '#9a9ab8', '#3a3a58'), '#101020', 6, 40);
      P.rect(c, 90, 220, 140, 70, '#2a2a3a', '#000', 5, 12); P.rect(c, 70, 280, 180, 24, '#111', '#555', 4, 8);
      for (let i = 0; i < 9; i++) P.rect(c, 80 + i * 18, 286, 8, 14, '#7b2fbe');
      P.ell(c, 160, 110, 56, 56, '#7b2fbe', '#201030', 5); P.ell(c, 160, 110, 30, 30, '#d8b0ff'); P.glow(c, 160, 110, 60, 'rgba(200,150,255,0.6)');
      P.mirror(c, 320, () => { P.rect(c, 20, 80, 44, 120, '#55557a', '#101020', 4, 14); P.ell(c, 42, 210, 18, 18, '#e33', '#300', 3); });
      c.strokeStyle = '#222'; c.lineWidth = 10; c.beginPath(); c.moveTo(160, 30); c.bezierCurveTo(260, -10, 300, 40, 300, 100); c.stroke(); } },
    { name: 'CUCUMBER COLOSSUS', pattern: 'vines', tint: 0x80ff70, paint(c) {
      P.rect(c, 110, 10, 100, 300, P.shade(c, 160, 160, 50, 150, '#8ee070', '#246a1a'), '#082a06', 6, 50);
      const r = rng(5); for (let i = 0; i < 50; i++) P.ell(c, 120 + r() * 80, 30 + r() * 260, 3, 3, '#e0f8b0');
      P.mirror(c, 320, () => { c.strokeStyle = '#2a7a20'; c.lineWidth = 9; c.beginPath(); c.moveTo(112, 120); c.bezierCurveTo(40, 100, 20, 200, 60, 240); c.stroke(); P.ell(c, 60, 244, 20, 14, '#5aba40', '#082a06', 3); P.ell(c, 70, 160, 24, 12, '#4aa030', '#082a06', 2); });
      P.ell(c, 136, 230, 16, 18, '#fff', '#000', 3); P.ell(c, 184, 230, 16, 18, '#fff', '#000', 3); P.ell(c, 136, 236, 8, 8, '#c00'); P.ell(c, 184, 236, 8, 8, '#c00');
      P.poly(c, [[120, 206], [150, 218], [124, 220]], '#082a06'); P.poly(c, [[200, 206], [170, 218], [196, 220]], '#082a06');
      P.rect(c, 136, 262, 48, 18, '#3a0a0a', '#082a06', 3, 8); } },
    { name: 'SPRAY DREADNOUGHT', pattern: 'mist', tint: 0x70d8ff, paint(c) {
      P.poly(c, [[160, 310], [270, 200], [250, 40], [70, 40], [50, 200]], P.shade(c, 160, 170, 110, 140, '#5ac0ff', '#1a5a9a'), '#06203a', 6);
      P.rect(c, 110, 60, 100, 160, 'rgba(255,255,255,0.25)', '#06203a', 3, 20);
      P.rect(c, 120, 230, 80, 50, '#f04a6a', '#400', 4, 8); P.poly(c, [[146, 280], [174, 280], [168, 312], [152, 312]], '#e33', '#400', 3);
      P.mirror(c, 320, () => { P.rect(c, 20, 140, 50, 90, '#2a7ad0', '#06203a', 4, 10); P.poly(c, [[34, 230], [56, 230], [50, 262], [40, 262]], '#e33', '#400', 2); });
      for (let i = 0; i < 5; i++) P.ell(c, 120 + i * 20, 100 + (i % 2) * 30, 8, 12, 'rgba(255,255,255,0.6)'); } },
    { name: 'MAILMAN MECH', pattern: 'letters', tint: 0x6a9aff, paint(c) {
      P.rect(c, 70, 60, 180, 170, P.shade(c, 160, 145, 90, 85, '#4a7ad8', '#13306a'), '#050f25', 6, 24);
      P.mirror(c, 320, () => { P.rect(c, 16, 80, 56, 130, '#3a5aa8', '#050f25', 5, 18); P.rect(c, 20, 200, 48, 60, '#888', '#222', 4, 8); P.rect(c, 90, 230, 50, 70, '#222', '#000', 4, 8); });
      P.ell(c, 160, 120, 44, 40, '#f0c8a0', '#402010', 4); P.rect(c, 110, 74, 100, 30, '#13306a', '#050f25', 4, 10); P.rect(c, 104, 98, 112, 10, '#0a1a40');
      P.eye(c, 144, 124, 9, '#103'); P.eye(c, 176, 124, 9, '#103'); P.rect(c, 146, 146, 28, 6, '#702010');
      P.rect(c, 108, 176, 104, 50, '#e8dcc0', '#4a3a20', 4, 6); P.poly(c, [[108, 176], [160, 206], [212, 176]], null, '#4a3a20', 3);
      P.ell(c, 160, 204, 10, 10, '#c02020'); } },
    { name: 'BATHTUB BATTLESHIP', pattern: 'bubbles', tint: 0xff9ae0, paint(c) {
      P.rect(c, 40, 50, 240, 230, P.shade(c, 160, 165, 120, 115, '#ffffff', '#b8c8d8'), '#304050', 6, 80);
      P.rect(c, 60, 70, 200, 190, P.shade(c, 160, 165, 100, 95, '#90e0ff', '#3090d0'), null, 0, 70);
      const r = rng(9); for (let i = 0; i < 26; i++) P.ell(c, 70 + r() * 180, 80 + r() * 170, 6 + r() * 14, 6 + r() * 14, 'rgba(255,255,255,0.55)', 'rgba(255,190,240,0.8)', 2);
      P.mirror(c, 320, () => { P.rect(c, 52, 266, 18, 40, '#d0b040', '#504000', 3, 6); P.rect(c, 30, 120, 26, 60, '#606878', '#202830', 3, 8); });
      P.ell(c, 160, 160, 34, 26, '#ffd040', '#806000', 4); P.ell(c, 160, 136, 22, 20, '#ffd040', '#806000', 4); P.poly(c, [[160, 150], [182, 156], [160, 162]], '#f80'); P.ell(c, 154, 132, 4, 4, '#000');
      P.rect(c, 150, 20, 20, 40, '#b0b8c0', '#203040', 3, 6); } },
    { name: 'HOUND ZEPPELIN', pattern: 'bones', tint: 0xffc070, paint(c) {
      P.ell(c, 160, 140, 120, 130, P.shade(c, 160, 140, 120, 130, '#c8a070', '#6a4a20'), '#2a1806', 6);
      for (let i = -2; i <= 2; i++) { c.strokeStyle = 'rgba(60,30,10,0.5)'; c.lineWidth = 3; c.beginPath(); c.ellipse(160, 140, Math.abs(i) * 30 + 6, 128, 0, 0, Math.PI * 2); c.stroke(); }
      P.mirror(c, 320, () => { P.ell(c, 52, 220, 26, 60, '#6a4a20', '#2a1806', 4); P.poly(c, [[60, 30], [30, 0], [90, 20]], '#a07a40', '#2a1806', 3); });
      P.ell(c, 160, 262, 50, 40, '#d8b080', '#2a1806', 5); P.eye(c, 142, 252, 10, '#300'); P.eye(c, 178, 252, 10, '#300'); P.ell(c, 160, 284, 14, 9, '#111');
      P.rect(c, 120, 186, 80, 30, '#4a3010', '#1a0a00', 3, 8); for (let i = 0; i < 4; i++) P.ell(c, 132 + i * 19, 200, 5, 5, '#ffd060'); } },
  ];
  BOSSES.forEach((b, i) => { b.key = 'cgx_boss' + (i + 1); });

  // ------------------------------------------------------------ ground targets
  const GROUND = {
    low: [
      { key: 'cgx_g_kennel', w: 112, h: 112, paint(c) { P.rect(c, 10, 10, 92, 92, '#8a4a2a', '#2a1006', 4, 6); c.strokeStyle = '#5a2a14'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(14, 18 + i * 15); c.lineTo(98, 18 + i * 15); c.stroke(); } P.poly(c, [[56, 4], [108, 56], [56, 108], [4, 56]], null, '#c03020', 5); P.ell(c, 56, 56, 16, 16, '#1a0a05'); P.rect(c, 40, 92, 32, 10, '#d0c040', '#402a00', 2, 3); } },
      { key: 'cgx_g_bowl', w: 112, h: 112, paint(c) { P.ell(c, 56, 56, 48, 48, '#c02040', '#300', 4); P.ell(c, 56, 56, 34, 34, '#8a5a30', '#300', 3); const r = rng(3); for (let i = 0; i < 24; i++) P.ell(c, 30 + r() * 52, 30 + r() * 52, 5, 4, ['#a06a30', '#6a3a10'][i % 2]); P.ell(c, 40, 34, 10, 6, 'rgba(255,255,255,0.4)'); c.fillStyle = '#fff'; c.font = 'bold 14px monospace'; c.fillText('DOG', 41, 106); } },
      { key: 'cgx_g_sprinkler', w: 112, h: 112, paint(c) { P.ell(c, 56, 56, 44, 44, 'rgba(120,200,255,0.25)', 'rgba(160,220,255,0.6)', 2); P.ell(c, 56, 56, 22, 22, '#3a8a3a', '#0a2a0a', 4); P.rect(c, 50, 20, 12, 40, '#ffd040', '#504000', 3, 4); P.ell(c, 56, 20, 9, 9, '#e0e0e0', '#333', 2); for (let i = 0; i < 10; i++) { const a = i * 0.63; P.ell(c, 56 + Math.cos(a) * 36, 56 + Math.sin(a) * 36, 3, 3, '#9fe0ff'); } } },
    ],
    mid: [
      { key: 'cgx_g_mousetrap', w: 112, h: 128, paint(c) { P.rect(c, 14, 8, 84, 112, '#d8b070', '#4a3010', 4, 6); c.strokeStyle = '#999'; c.lineWidth = 6; c.strokeRect(24, 22, 64, 60); c.lineWidth = 4; c.beginPath(); c.moveTo(56, 82); c.lineTo(56, 104); c.stroke(); P.rect(c, 40, 96, 32, 16, '#ffd040', '#806000', 3, 4); P.ell(c, 48, 104, 3, 3, '#c09020'); P.ell(c, 62, 102, 2, 2, '#c09020'); P.ell(c, 56, 52, 8, 8, '#c03030', '#300', 2); } },
      { key: 'cgx_g_vacdock', w: 112, h: 128, paint(c) { P.rect(c, 10, 10, 92, 108, '#3a3a50', '#101020', 4, 10); P.ell(c, 56, 60, 38, 38, '#9a9ab8', '#101020', 4); P.ell(c, 56, 60, 22, 22, '#7b2fbe', '#201030', 3); P.glow(c, 56, 60, 30, 'rgba(200,150,255,0.6)'); for (let i = 0; i < 4; i++) P.ell(c, 24 + i * 21, 108, 5, 5, i % 2 ? '#40ff60' : '#ff4040'); } },
      { key: 'cgx_g_bathhouse', w: 112, h: 128, paint(c) { P.rect(c, 8, 20, 96, 100, '#e8eef4', '#304050', 4, 8); P.rect(c, 20, 34, 72, 60, P.shade(c, 56, 64, 36, 30, '#90e0ff', '#3090d0'), '#304050', 3, 24); for (let i = 0; i < 9; i++) P.ell(c, 28 + (i * 37) % 60, 44 + (i * 23) % 44, 5, 5, 'rgba(255,255,255,0.7)'); P.rect(c, 50, 4, 12, 26, '#b0b8c0', '#203040', 2, 3); P.ell(c, 56, 104, 10, 8, '#ffd040', '#806000', 2); } },
    ],
    high: [
      { key: 'cgx_g_vet', w: 256, h: 160, paint(c) { P.rect(c, 10, 14, 236, 136, '#f0f0f0', '#405060', 5, 8); P.rect(c, 20, 24, 216, 30, '#4aa0d8', '#204060', 3, 4); P.rect(c, 110, 66, 36, 76, '#d02030', '#400', 4, 4); P.rect(c, 98, 92, 60, 24, '#d02030', '#400', 4, 4); for (let i = 0; i < 4; i++) { P.rect(c, 26 + i * 18, 70, 12, 14, '#80c0f0', '#204060', 2); P.rect(c, 176 + i * 16, 70, 10, 14, '#80c0f0', '#204060', 2); } P.ell(c, 40, 124, 10, 8, '#8a6a4a'); [[32, 116], [40, 112], [48, 116]].forEach(([x, y]) => P.ell(c, x, y, 3, 3, '#8a6a4a')); } },
      { key: 'cgx_g_dogpalace', w: 256, h: 160, paint(c) { P.rect(c, 20, 40, 216, 110, P.shade(c, 128, 95, 108, 55, '#e8c060', '#a07020'), '#402a00', 5, 6); P.mirror(c, 256, () => { P.rect(c, 6, 10, 44, 140, '#c8a040', '#402a00', 4, 4); P.poly(c, [[0, 14], [28, -10], [56, 14]], '#a02020', '#300', 3); }); P.poly(c, [[60, 44], [128, 4], [196, 44]], '#a02020', '#300', 4); P.ell(c, 128, 110, 26, 34, '#1a0a05'); P.ell(c, 128, 30, 10, 10, '#ffd040', '#402a00', 2); for (let i = 0; i < 4; i++) P.ell(c, 76 + i * 34, 66, 8, 10, '#402010'); } },
      { key: 'cgx_g_greenhouse', w: 256, h: 160, paint(c) { P.rect(c, 8, 10, 240, 140, 'rgba(180,240,200,0.6)', '#2a5a3a', 5, 10); c.strokeStyle = '#2a5a3a'; c.lineWidth = 3; for (let x = 38; x < 248; x += 30) { c.beginPath(); c.moveTo(x, 10); c.lineTo(x, 150); c.stroke(); } c.beginPath(); c.moveTo(8, 80); c.lineTo(248, 80); c.stroke(); for (let i = 0; i < 12; i++) { const x = 22 + i * 19, y = i % 2 ? 46 : 114; c.save(); c.translate(x, y); c.rotate(0.4); P.rect(c, -6, -20, 12, 40, '#5aba40', '#0a2a08', 2, 6); c.restore(); } P.glow(c, 128, 80, 90, 'rgba(255,255,220,0.25)'); } },
    ],
  };

  // ------------------------------------------------------------ fx textures
  function ensureFx(scene) {
    canvasTex(scene, 'cgx_drop', 24, 32, (c) => { P.poly(c, [[12, 2], [22, 20], [12, 30], [2, 20]], '#a8e8ff', '#2a7ad0', 2); P.ell(c, 9, 18, 3, 4, 'rgba(255,255,255,0.8)'); });
    canvasTex(scene, 'cgx_cuke', 40, 96, (c) => { P.rect(c, 6, 4, 28, 88, P.shade(c, 20, 48, 14, 44, '#8ee070', '#246a1a'), '#082a06', 3, 14); for (let i = 0; i < 10; i++) P.ell(c, 12 + (i * 7) % 18, 12 + i * 8, 1.6, 1.6, '#e0f8b0'); });
    canvasTex(scene, 'cgx_letter', 30, 20, (c) => { P.rect(c, 1, 1, 28, 18, '#f8f0dc', '#4a3a20', 2); P.poly(c, [[1, 1], [15, 11], [29, 1]], null, '#4a3a20', 2); P.ell(c, 15, 11, 3, 3, '#c02020'); });
    canvasTex(scene, 'cgx_bone', 34, 16, (c) => { P.rect(c, 6, 5, 22, 6, '#f4ecd8'); [[6, 4], [6, 12], [28, 4], [28, 12]].forEach(([x, y]) => P.ell(c, x, y, 4.5, 4.5, '#f4ecd8', '#806040', 1)); });
    canvasTex(scene, 'cgx_bubble', 28, 28, (c) => { P.ell(c, 14, 14, 12, 12, 'rgba(200,240,255,0.35)', 'rgba(255,190,240,0.95)', 2); P.ell(c, 10, 9, 3, 2, '#fff'); });
    canvasTex(scene, 'cgx_vine', 20, 20, (c) => { P.ell(c, 10, 10, 8, 6, '#5aba40', '#0a2a08', 2); P.glow(c, 10, 10, 10, 'rgba(180,255,120,0.5)'); });
    canvasTex(scene, 'cgx_vortex', 256, 256, (c) => { for (let i = 0; i < 6; i++) { c.save(); c.translate(128, 128); c.rotate(i * Math.PI / 3); c.strokeStyle = `rgba(${160 + i * 12},120,255,0.75)`; c.lineWidth = 7; c.beginPath(); for (let t = 0; t < 1; t += 0.02) { const r = 8 + t * 118, a = t * 4.2; t ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); c.restore(); } P.glow(c, 128, 128, 40, 'rgba(255,255,255,0.9)'); });
    canvasTex(scene, 'cgx_crack', 128, 128, (c) => { const r = rng(42); c.strokeStyle = 'rgba(20,10,0,0.9)'; c.lineCap = 'round'; for (let k = 0; k < 7; k++) { let x = 64, y = 64, a = k * 0.9 + r(); c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); for (let s = 0; s < 6; s++) { a += r() - 0.5; x += Math.cos(a) * 11; y += Math.sin(a) * 11; c.lineTo(x, y); c.lineWidth = Math.max(1, 4 - s * 0.6); } c.stroke(); } });
    canvasTex(scene, 'cgx_warn', 64, 64, (c) => { P.poly(c, [[32, 4], [60, 58], [4, 58]], '#ffd020', '#000', 4); c.fillStyle = '#000'; c.font = 'bold 34px monospace'; c.fillText('!', 23, 52); });
    canvasTex(scene, 'cgx_clouds', 512, 512, (c) => { const r = rng(1234); for (let i = 0; i < 9; i++) { const x = r() * 512, y = r() * 512, s = 40 + r() * 70; for (let j = 0; j < 7; j++) { const ox = (r() - 0.5) * s * 1.8, oy = (r() - 0.5) * s * 0.6; [0, 512, -512].forEach((dx) => [0, 512, -512].forEach((dy) => P.glow(c, x + ox + dx, y + oy + dy, s * (0.5 + r() * 0.5), 'rgba(255,255,255,0.22)'))); } } });
  }

  let texturesReady = false;
  function ensureTextures(scene) {
    if (!scene || !scene.textures) return;
    AIR.forEach((a) => canvasTex(scene, a.key, 256, 256, a.paint));
    BOSSES.forEach((b) => canvasTex(scene, b.key, 320, 320, b.paint));
    Object.values(GROUND).forEach((list) => list.forEach((gt) => canvasTex(scene, gt.key, gt.w, gt.h, gt.paint)));
    ensureFx(scene);
    texturesReady = true;
  }

  // ------------------------------------------------------------ terrains 51-64
  // Polyasset stills (assets/polyasset/*.png, 128-160px) are kaleido-mirrored
  // into a seamless 512px tile, then dressed with procedural set pieces.
  const S = 512;
  const BASES = { 51: 'pa_phyllotaxis_51', 52: 'pa_voronoi_52', 53: 'pa_silk_53', 55: 'pa_automata_55', 57: 'pa_plasma_57', 58: 'pa_voronoi_58',
    59: 'pa_harmonic_59', 60: 'pa_starfield_60', 62: 'pa_clifford_62', 63: 'pa_plasma_63', 64: 'pa_automata_64' };
  function preload(scene) {
    if (!scene || !scene.load) return;
    Object.values(BASES).forEach((k) => { if (!scene.textures.exists(k)) scene.load.image(k, 'assets/polyasset/' + k + '.png'); });
  }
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
  function scatter(c, r, n, fn) { for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S; [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]].forEach(([dx, dy]) => { if (x + dx > -60 && x + dx < S + 60 && y + dy > -60 && y + dy < S + 60) { c.save(); c.translate(x + dx, y + dy); fn(c, r, i); c.restore(); } }); } }
  function leadLines(c) { // stained glass: dark lines where neighbouring cells differ
    const d = c.getImageData(0, 0, S, S), px = d.data, out = new Uint8ClampedArray(px);
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      const i = (y * S + x) * 4, j = i + 4, k = i + S * 4;
      const diff = Math.abs(px[i] - px[j]) + Math.abs(px[i + 1] - px[j + 1]) + Math.abs(px[i + 2] - px[j + 2]) + Math.abs(px[i] - px[k]) + Math.abs(px[i + 1] - px[k + 1]) + Math.abs(px[i + 2] - px[k + 2]);
      if (diff > 60) for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const q = ((y + oy) * S + x + ox) * 4; out[q] = 24; out[q + 1] = 20; out[q + 2] = 28; }
    }
    d.data.set(out); c.putImageData(d, 0, 0);
  }
  const daisy = (c, r) => { const s = 6 + r() * 6; for (let p = 0; p < 8; p++) { c.rotate(Math.PI / 4); P.ell(c, s, 0, s * 0.8, s * 0.35, '#ffd83a'); } P.ell(c, 0, 0, s * 0.6, s * 0.6, '#5a3410'); };
  const TERRAIN = {
    51(c, r, s) { if (!kaleido(s, c, BASES[51])) wash(c, '#c8a040', 1); wash(c, '#d8b060', 0.35); scatter(c, r, 40, (k, r) => P.ell(k, 0, 0, 4 + r() * 5, 3 + r() * 4, 'rgba(120,90,50,0.6)')); scatter(c, r, 22, daisy); },
    52(c, r, s) { if (!kaleido(s, c, BASES[52], false)) wash(c, '#d0e0e8', 1); wash(c, '#e8f2f8', 0.45); c.strokeStyle = 'rgba(80,110,130,0.55)'; c.lineWidth = 2; for (let i = 0; i <= S; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, S); c.moveTo(0, i); c.lineTo(S, i); c.stroke(); } scatter(c, r, 10, (k, r) => P.ell(k, 0, 0, 14 + r() * 20, 8 + r() * 12, 'rgba(140,200,240,0.4)')); scatter(c, r, 6, (k) => { P.ell(k, 0, 0, 12, 12, '#bcc', '#566', 2); for (let i = 0; i < 5; i++) P.ell(k, Math.cos(i * 1.26) * 6, Math.sin(i * 1.26) * 6, 1.6, 1.6, '#344'); }); },
    53(c, r, s) { if (!kaleido(s, c, BASES[53])) wash(c, '#8a6a9a', 1); wash(c, '#b07a50', 0.3); c.lineWidth = 3; for (let i = 0; i < S; i += 12) { c.strokeStyle = `rgba(${200 - (i % 48)},${120 + (i % 36)},90,0.35)`; c.beginPath(); c.moveTo(0, i); for (let x = 0; x <= S; x += 16) c.lineTo(x, i + Math.sin(x / 32 + i) * 4); c.stroke(); } scatter(c, r, 9, (k, r) => { const col = ['#e04a6a', '#4a9ae0', '#f0c040'][(r() * 3) | 0]; P.ell(k, 0, 0, 16, 16, col, '#301', 2); k.strokeStyle = 'rgba(0,0,0,0.3)'; for (let i = 0; i < 4; i++) { k.beginPath(); k.arc(0, 0, 4 + i * 3, i, i + 2.5); k.stroke(); } }); },
    54(c, r) { wash(c, '#4a4658', 1); for (let i = 0; i < 1600; i++) { c.fillStyle = `rgba(${150 + r() * 60},${140 + r() * 60},${150 + r() * 60},${0.15 + r() * 0.25})`; c.fillRect(r() * S, r() * S, 2, 2); } scatter(c, r, 14, (k, r) => { k.rotate(r() * 6.3); k.strokeStyle = 'rgba(30,26,40,0.6)'; k.lineWidth = 10; k.beginPath(); k.moveTo(-50, 0); k.lineTo(50, 0); k.stroke(); k.strokeStyle = 'rgba(200,190,220,0.25)'; k.lineWidth = 2; for (let i = -40; i < 50; i += 10) { k.beginPath(); k.moveTo(i, -5); k.lineTo(i, 5); k.stroke(); } }); scatter(c, r, 5, (k) => { for (let i = 0; i < 4; i++) { k.strokeStyle = `rgba(160,120,255,${0.35 - i * 0.07})`; k.lineWidth = 3; k.beginPath(); k.arc(0, 0, 10 + i * 9, i, i + 4); k.stroke(); } }); },
    55(c, r, s) { if (!kaleido(s, c, BASES[55], false)) wash(c, '#204a2a', 1); wash(c, '#1a5a30', 0.35); c.strokeStyle = 'rgba(120,255,160,0.55)'; c.lineWidth = 2; for (let i = 0; i < 40; i++) { let x = ((r() * 16) | 0) * 32, y = ((r() * 16) | 0) * 32; c.beginPath(); c.moveTo(x, y); for (let s2 = 0; s2 < 4; s2++) { if (r() < 0.5) x += (r() < 0.5 ? -32 : 32); else y += (r() < 0.5 ? -32 : 32); c.lineTo(x, y); } c.stroke(); P.ell(c, x, y, 4, 4, '#aaffc0'); } scatter(c, r, 8, (k) => { P.rect(k, -14, -10, 28, 20, '#222', '#6a6', 2, 2); for (let i = -10; i <= 10; i += 5) { k.fillStyle = '#ccc'; k.fillRect(i - 1, -14, 2, 4); k.fillRect(i - 1, 10, 2, 4); } }); },
    56(c, r) { wash(c, '#2a4a30', 1); scatter(c, r, 26, (k, r) => P.ell(k, 0, 0, 30 + r() * 40, 20 + r() * 30, `rgba(40,${80 + r() * 40},70,0.6)`)); c.lineWidth = 12; for (let h = 0; h < 3; h++) { c.strokeStyle = '#2a9a3a'; c.beginPath(); const y0 = r() * S; c.moveTo(-10, y0); for (let x = 0; x <= S + 10; x += 32) c.lineTo(x, y0 + Math.sin(x / 50 + h * 2) * 60); c.stroke(); c.strokeStyle = 'rgba(160,255,160,0.4)'; c.lineWidth = 3; c.stroke(); c.lineWidth = 12; } scatter(c, r, 18, (k, r) => { P.ell(k, 0, 0, 10, 8, '#4a7a30'); P.ell(k, 3, -2, 2, 2, '#ff8'); }); },
    57(c, r, s) { if (!kaleido(s, c, BASES[57])) wash(c, '#401060', 1); wash(c, '#200830', 0.25); scatter(c, r, 22, (k, r) => P.glow(k, 0, 0, 20 + r() * 30, `rgba(${r() < 0.5 ? '255,60,200' : '60,255,220'},0.45)`)); scatter(c, r, 30, (k, r) => P.ell(k, 0, 0, 3 + r() * 4, 3 + r() * 4, 'rgba(255,255,255,0.35)', 'rgba(200,120,255,0.8)', 1)); },
    58(c, r, s) { if (!kaleido(s, c, BASES[58], false)) { wash(c, '#603080', 1); } c.globalCompositeOperation = 'saturation'; wash(c, 'hsl(0,100%,50%)', 0.6); c.globalCompositeOperation = 'source-over'; leadLines(c); scatter(c, r, 7, (k) => { k.strokeStyle = 'rgba(24,20,28,0.9)'; k.lineWidth = 5; k.beginPath(); k.arc(0, 0, 28, 0, Math.PI * 2); k.stroke(); for (let i = 0; i < 8; i++) { k.beginPath(); k.moveTo(0, 0); k.lineTo(Math.cos(i * 0.785) * 28, Math.sin(i * 0.785) * 28); k.stroke(); } }); P.glow(c, S / 2, S / 2, 260, 'rgba(255,240,200,0.18)'); },
    59(c, r, s) { if (!kaleido(s, c, BASES[59])) wash(c, '#d89040', 1); wash(c, '#e0a050', 0.4); for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(110,60,20,0.45)'; c.beginPath(); const y = i * 37; c.moveTo(0, y); for (let x = 0; x <= S; x += 16) c.lineTo(x, y + Math.sin(x / 40 + i) * 10); for (let x = S; x >= 0; x -= 16) c.lineTo(x, y + 12 + Math.sin(x / 40 + i) * 10 + Math.cos(x / 23) * 4); c.fill(); } scatter(c, r, 8, (k) => P.ell(k, 0, 0, 6, 4, 'rgba(70,40,10,0.6)')); },
    60(c, r, s) { if (!kaleido(s, c, BASES[60])) wash(c, '#050818', 1); wash(c, '#0a0420', 0.3); for (let i = 0; i < 260; i++) P.ell(c, r() * S, r() * S, 0.6 + r() * 1.4, 0.6 + r() * 1.4, `rgba(255,255,${200 + r() * 55},${0.4 + r() * 0.6})`); scatter(c, r, 14, (k, r) => { k.rotate(r() * 6.3); P.rect(k, -6, -6, 12, 12, 'rgba(210,200,180,0.8)', 'rgba(255,255,255,0.4)', 1, 3); }); scatter(c, r, 3, (k) => P.glow(k, 0, 0, 70, 'rgba(140,80,255,0.3)')); },
    61(c, r) { wash(c, '#3a6a2a', 1); for (let y = 0; y < S; y += 32) { c.fillStyle = 'rgba(80,50,20,0.55)'; c.fillRect(0, y + 20, S, 10); } scatter(c, r, 36, (k, r) => { k.rotate((r() - 0.5) * 0.8); P.rect(k, -6, -18, 12, 36, '#5aba40', '#0a2a08', 2, 6); P.ell(k, -2, -8, 1.4, 1.4, '#e0f8b0'); P.ell(k, 2, 4, 1.4, 1.4, '#e0f8b0'); }); scatter(c, r, 20, (k, r) => { k.rotate(r() * 6.3); P.ell(k, 0, 0, 10, 4, '#7ad050'); }); },
    62(c, r, s) { if (!kaleido(s, c, BASES[62])) wash(c, '#100828', 1); wash(c, '#140a30', 0.3); scatter(c, r, 6, (k, r) => { const col = ['#ff6a9a', '#6ac0ff', '#ffd060'][(r() * 3) | 0]; k.strokeStyle = col; k.lineWidth = 2; k.globalAlpha = 0.7; k.beginPath(); for (let t = 0; t < 12; t += 0.1) { const rr = t * 3; t ? k.lineTo(Math.cos(t) * rr, Math.sin(t) * rr) : k.moveTo(0, 0); } k.stroke(); k.globalAlpha = 1; P.ell(k, 0, 0, 8, 8, col); }); },
    63(c, r, s) { if (!kaleido(s, c, BASES[63])) wash(c, '#601010', 1); wash(c, '#ff5020', 0.15); c.strokeStyle = 'rgba(255,220,120,0.45)'; c.lineWidth = 4; for (let i = 1; i < 5; i++) { c.beginPath(); c.arc(S / 2, S / 2, i * 60, 0, Math.PI * 2); c.stroke(); } P.glow(c, S / 2, S / 2, 120, 'rgba(255,240,180,0.6)'); scatter(c, r, 10, (k) => { P.rect(k, -10, -10, 20, 20, '#333', '#ffb040', 2, 3); P.ell(k, 0, 0, 5, 5, '#ffb040'); }); },
    64(c, r, s) { if (!kaleido(s, c, BASES[64], false)) wash(c, '#605040', 1); wash(c, '#5a4a3a', 0.4); for (let i = 0; i < S; i += 64) { c.fillStyle = 'rgba(40,36,34,0.85)'; c.fillRect(i, 0, 14, S); c.fillRect(0, i, S, 14); } scatter(c, r, 18, (k, r) => { const col = ['#8a4a2a', '#a02020', '#4a6aa0'][(r() * 3) | 0]; P.rect(k, -16, -14, 32, 28, col, '#1a0a05', 2, 2); P.poly(k, [[-18, -12], [0, -24], [18, -12]], '#3a2a20'); P.ell(k, 0, 6, 5, 6, '#1a0a05'); }); },
  };
  function ensureTerrain(scene, biome) {
    if (!scene || !scene.textures || !biome || !(biome.index >= FIRST)) return false;
    const key = biome.terrainKey;
    if (scene.textures.exists(key)) return true;
    const painter = TERRAIN[biome.index];
    canvasTex(scene, key, S, S, (c) => { if (painter) painter(c, rng(biome.index * 7919), scene); else wash(c, '#446', 1); });
    return true;
  }
  const PROFILES = {
    51: { weather: 'leaves', amb: 'wind' }, 52: { weather: 'bubbles', amb: 'surf' }, 53: { weather: 'leaves', amb: 'wind' },
    54: { weather: 'sand', amb: 'hum' }, 55: { weather: 'motes', amb: 'hum' }, 56: { weather: 'rain', amb: 'rain' },
    57: { weather: 'motes', amb: 'marsh', night: true }, 58: { weather: 'motes', amb: 'wind' }, 59: { weather: 'sand', amb: 'sand' },
    60: { weather: 'stars', amb: 'space', night: true }, 61: { weather: 'leaves', amb: 'wind' }, 62: { weather: 'stars', amb: 'space', night: true },
    63: { weather: 'embers', amb: 'fire' }, 64: { weather: 'rain', amb: 'storm', lightning: true },
  };
  function profileFor(biome) {
    const p = biome && PROFILES[biome.index];
    return p ? Object.assign({ weather: 'none', amb: 'wind', lightning: false, night: false }, p) : null;
  }

  // ------------------------------------------------------------ spawn hooks
  const angTo = (x1, y1, x2, y2) => Math.atan2(y2 - y1, x2 - x1);
  const sectorOf = (scene) => { const b = scene && scene.currentBiome; return b ? b.index : 0; };
  function airKeyFor(scene, tier, wave, sector) {
    if (!(sector > 32) || !scene || !scene.textures) return null;
    if (!texturesReady) ensureTextures(scene);
    const kern = K();
    const mix = (kern.legion_mix_x100 ? kern.legion_mix_x100(sector) : (sector > 50 ? 80 : 15)) / 100;
    if (Math.random() >= mix) return null;
    const list = AIR_BY_TIER[tier] || AIR_BY_TIER.low;
    return list[(Math.random() * list.length) | 0];
  }
  function intBossKeyFor(wave, sector) {
    const kern = K();
    const v = kern.miniboss_variant ? kern.miniboss_variant(sector) : (sector > 50 ? ((sector - 51) % 6) + 1 : 0);
    return v ? BOSSES[v - 1].key : null;
  }
  function groundKeyFor(scene, tier) {
    const s = sectorOf(scene);
    if (!(s > 32)) return null;
    if (!texturesReady) ensureTextures(scene);
    if (Math.random() >= (s > 50 ? 0.7 : 0.2)) return null;
    const list = GROUND[tier] || GROUND.low;
    return list[(Math.random() * list.length) | 0].key;
  }
  const airIndex = (key) => (typeof key === 'string' && key.indexOf('cgx_air') === 0 ? parseInt(key.slice(7), 10) : 0);
  function onAirSpawn(scene, e) {
    if (!e || !e.texture) return;
    const i = airIndex(e.texture.key); if (!i) return;
    const a = AIR[i - 1];
    e.setScale(e.scaleX * 3.05).setBlendMode(0).setData('cgxType', i).setData('cgxName', a.name);
    if (a.tier === 'ace') e.setTint(0xffeeaa); else if (a.tier === 'elite') e.setTint(0xffd8ff); else e.clearTint();
    if (a.name === 'BATH BOMB' || a.name === 'DOORBELL DRONE') scene.tweens.add({ targets: e, angle: e.angle + 360, duration: 2400, repeat: -1 });
  }
  function onGroundSpawn(scene, gt) {
    if (!gt || !gt.texture || String(gt.texture.key).indexOf('cgx_g_') !== 0) return;
    const hi = gt.width > 200;
    gt.setBlendMode(0).setScale(hi ? 1.5 : 0.8).setData('cgx', true);
    try { const r = 40; gt.body.setCircle(r, gt.width / 2 - r, gt.height / 2 - r); } catch (e) {}
  }

  // ------------------------------------------------------------ minibosses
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
    spiral: { delay: 150, fire(s, ib, st) { st.a = (st.a || 0) + 0.32; [0, Math.PI].forEach((o) => shoot(s, ib.x, ib.y + 30, st.a + o, 170 + s.wave, null, 1.3, 0xc080ff)); } },
    vines: { delay: 1000, fire(s, ib) { const n = 9; for (let i = 0; i < n; i++) { const b = shoot(s, ib.x + (i - 4) * 26, ib.y + 40, Math.PI / 2 + (i - 4) * 0.09, 120 + Math.random() * 60, 'cgx_vine', 1.2); if (b) b.body.setAccelerationY(60); } } },
    mist: { delay: 1100, fire(s, ib) { const p = s.player; const aim = angTo(ib.x, ib.y, p.x, p.y); sfx('spray', s); for (let i = 0; i < 14; i++) shoot(s, ib.x, ib.y + 40, aim + rand(-0.45, 0.45), rand(150, 270), 'cgx_drop', 0.9); } },
    letters: { delay: 1300, fire(s, ib) { for (let k = 0; k < 3; k++) s.time.delayedCall(k * 140, () => { if (!ib.active || !alive(s)) return; const aim = angTo(ib.x, ib.y, s.player.x, s.player.y); [-0.18, 0, 0.18].forEach((o) => shoot(s, ib.x, ib.y + 40, aim + o, 260, 'cgx_letter', 1.1)); }); } },
    bubbles: { delay: 1400, fire(s, ib, st) { st.a = (st.a || 0) + 0.2; for (let i = 0; i < 12; i++) shoot(s, ib.x, ib.y, st.a + i * Math.PI / 6, 110, 'cgx_bubble', 1.2); sfx('boing', s); } },
    bones: { delay: 1500, fire(s, ib) { const aim = angTo(ib.x, ib.y, s.player.x, s.player.y); [-0.3, 0.3].forEach((o) => { const b = shoot(s, ib.x, ib.y + 40, aim + o, 150, 'cgx_bone', 1.6); if (!b) return; s.tweens.add({ targets: b, angle: 720, duration: 750 }); s.time.delayedCall(750, () => { if (!b.active || !alive(s)) return; for (let i = 0; i < 6; i++) shoot(s, b.x, b.y, i * Math.PI / 3, 170, 'cgx_bone', 1); b.destroy(); }); }); } },
  };
  function onIntBossSpawn(scene, ib) {
    if (!ib || !ib.texture) return;
    const key = String(ib.texture.key); if (key.indexOf('cgx_boss') !== 0) return;
    const def = BOSSES[parseInt(key.slice(8), 10) - 1]; if (!def) return;
    ib.setBlendMode(0).setScale(ib.scaleX * 2.8).setData('cgxBoss', def.name);
    if (ib.body && ib.setImmovable) ib.setImmovable(true);
    // larger art: settle lower than the legacy y=21 patrol line so the whole hull reads
    scene.time.delayedCall(1850, () => { if (ib.active) scene.tweens.add({ targets: ib, y: 104, duration: 1100, ease: 'Sine.easeOut' }); });
    const old = ib.getData('shootTimer'); if (old) old.remove();
    const pat = PATTERNS[def.pattern], pst = {};
    const t = scene.time.addEvent({ delay: Math.max(110, pat.delay - Math.max(0, sectorOf(scene) - 51) * 12), loop: true, callback: () => { if (ib.active && ib.y > 40 && alive(scene)) pat.fire(scene, ib, pst); } });
    ib.setData('shootTimer', t);
    const [W] = dims(scene);
    const lbl = scene.add.text(W / 2, 118, def.name, { fontFamily: FONT, fontSize: '18px', fill: '#' + def.tint.toString(16).padStart(6, '0'), stroke: '#000', strokeThickness: 5 }).setOrigin(0.5).setDepth(220).setScale(2).setAlpha(0);
    scene.tweens.add({ targets: lbl, scale: 1, alpha: 1, duration: 300, ease: 'Back.easeOut', yoyo: true, hold: 1700, onComplete: () => lbl.destroy() });
    sfx('siren', scene);
    if (fxLevel() >= 2 && ib.preFX) { try { ib.preFX.addGlow(def.tint, 3, 0, false, 0.1, 10); } catch (e) {} }
    const st = scene._enc2; if (st) st.bosses.push(ib);
  }
  function tickBosses(scene) {
    const st = scene._enc2; if (!st) return;
    st.bosses = st.bosses.filter((ib) => {
      const o = ib._cgx || (ib._cgx = {});
      if (!ib.active) { if (o.crack) o.crack.destroy(); if (o.crack2) o.crack2.destroy(); return false; }
      const f = ib.maxHealth ? ib.health / ib.maxHealth : 1;
      const sc = ib.displayWidth / 128;
      if (f < 0.66 && !o.crack) { o.crack = scene.add.image(ib.x, ib.y, 'cgx_crack').setDepth(ib.depth + 0.1).setAlpha(0.85); sfx('crack', scene); ENC() && ENC().burst(scene, ib.x, ib.y, 0.5); }
      if (f < 0.33 && !o.crack2) { o.crack2 = scene.add.image(ib.x, ib.y, 'cgx_crack').setDepth(ib.depth + 0.1).setAlpha(0.9).setAngle(130); sfx('crack', scene); }
      if (o.crack) o.crack.setPosition(ib.x, ib.y).setScale(sc * 0.55);
      if (o.crack2) o.crack2.setPosition(ib.x + 10, ib.y - 8).setScale(sc * 0.45);
      if (f < 0.33 && Math.random() < 0.25 && scene._enc && scene._enc.smoke) scene._enc.smoke.explode(1, ib.x + rand(-40, 40), ib.y + rand(-30, 30));
      return true;
    });
  }

  // ------------------------------------------------------------ hazards 4-6
  const HAZARD_NAMES = { 4: 'SPRINKLER SWEEPS', 5: 'VACUUM VORTEX', 6: 'CUCUMBER SCARES' };
  const hit = (scene) => { const S2 = STG(); if (S2) S2.hazardHit(scene); };
  function sprinkler(scene, sector) {
    const [W, H] = dims(scene), st = scene._enc2;
    const left = Math.random() < 0.5, x = left ? 18 : W - 18, y = rand(H * 0.3, H * 0.75);
    const warn = scene.add.image(x + (left ? 30 : -30), y, 'cgx_warn').setScale(0.6).setDepth(58);
    scene.tweens.add({ targets: warn, alpha: { from: 1, to: 0.2 }, duration: 120, yoyo: true, repeat: 3 });
    const head = scene.add.image(x, y, 'cgx_g_sprinkler').setScale(0.5).setDepth(56);
    scene.time.delayedCall(900, () => {
      warn.destroy();
      if (!alive(scene)) { head.destroy(); return; }
      sfx('spray', scene);
      const n = 26 + Math.min(14, sector - 51), a0 = left ? -1.2 : Math.PI + 1.2, dir = left ? 1 : -1;
      for (let i = 0; i < n; i++) scene.time.delayedCall(i * 55, () => {
        if (!scene._enc2) return;
        const a = a0 + dir * (i / n) * 2.4;
        [0, 0.12].forEach((o) => st.drops.push({ img: scene.add.image(x, y, 'cgx_drop').setDepth(56).setRotation(a + o - Math.PI / 2), vx: Math.cos(a + o) * 300, vy: Math.sin(a + o) * 300, life: 2.6 }));
        head.setRotation(a);
      });
      scene.time.delayedCall(n * 55 + 300, () => scene.tweens.add({ targets: head, alpha: 0, duration: 300, onComplete: () => head.destroy() }));
    });
  }
  function vortex(scene, sector) {
    const [W, H] = dims(scene), st = scene._enc2;
    const x = rand(W * 0.2, W * 0.8), y = rand(H * 0.18, H * 0.5);
    const img = scene.add.image(x, y, 'cgx_vortex').setDepth(55).setBlendMode(1).setScale(0.1).setAlpha(0);
    scene.tweens.add({ targets: img, scale: 0.75, alpha: 0.9, duration: 700, ease: 'Back.easeOut' });
    sfx('vortex', scene);
    st.vortices.push({ img, x, y, life: 4.5 + Math.min(2.5, (sector - 51) * 0.2), pull: 110 + (sector - 51) * 6 });
  }
  function cucumbers(scene, sector) {
    const [W] = dims(scene), st = scene._enc2;
    const n = 2 + Math.min(3, ((sector - 51) / 4) | 0);
    for (let i = 0; i < n; i++) {
      const x = clamp(scene.player.x + rand(-W * 0.35, W * 0.35), 30, W - 30);
      const warn = scene.add.image(x, 40, 'cgx_warn').setScale(0.55).setDepth(58);
      scene.tweens.add({ targets: warn, alpha: { from: 1, to: 0.2 }, duration: 110, yoyo: true, repeat: 3 });
      scene.time.delayedCall(850 + i * 160, () => {
        warn.destroy();
        if (!alive(scene) || !scene._enc2) return;
        sfx('boing', scene);
        st.cukes.push({ img: scene.add.image(x, -50, 'cgx_cuke').setDepth(57).setScale(1.1), vy: 230 + (sector - 51) * 8, spin: rand(-3, 3), hp: 2 });
      });
    }
  }
  function hazard(scene, b) {
    if (!scene || !scene._enc2 || !b || !alive(scene)) return;
    if (b.hazard === 4) sprinkler(scene, b.index); else if (b.hazard === 5) vortex(scene, b.index); else if (b.hazard === 6) cucumbers(scene, b.index);
  }
  function tickHazards(scene, dt) {
    const st = scene._enc2, p = scene.player, [W, H] = dims(scene);
    const live = alive(scene);
    st.drops = st.drops.filter((d) => {
      d.img.x += d.vx * dt; d.img.y += d.vy * dt; d.vy += 140 * dt; d.life -= dt;
      if (live && Math.hypot(p.x - d.img.x, p.y - d.img.y) < 18) { hit(scene); d.life = 0; }
      if (d.life <= 0 || d.img.x < -30 || d.img.x > W + 30 || d.img.y > H + 30) { d.img.destroy(); return false; }
      return true;
    });
    st.vortices = st.vortices.filter((v) => {
      v.life -= dt; v.img.rotation -= dt * 5;
      if (live && v.life > 0.4) {
        const dx = v.x - p.x, dy = v.y - p.y, d = Math.max(1, Math.hypot(dx, dy));
        if (d < 340) { const f = v.pull * (1 - d / 340) * dt; p.x = clamp(p.x + (dx / d) * f, 20, W - 20); p.y = clamp(p.y + (dy / d) * f, 20, H - 20); }
        if (d < 34) hit(scene);
        scene.enemyBullets.children.each((b) => { if (b.active && Math.hypot(b.x - v.x, b.y - v.y) < 70) { if (scene._enc) scene._enc.sparks.explode(2, b.x, b.y); b.destroy(); } });
      }
      if (v.life <= 0) { scene.tweens.add({ targets: v.img, scale: 0, alpha: 0, duration: 300, onComplete: () => v.img.destroy() }); return false; }
      return true;
    });
    const shots = [].concat(scene.bullets ? scene.bullets.getChildren() : [], scene.optionBullets ? scene.optionBullets.getChildren() : []);
    st.cukes = st.cukes.filter((c) => {
      c.img.y += c.vy * dt; c.img.rotation += c.spin * dt;
      for (const s of shots) if (s.active && Math.abs(s.x - c.img.x) < 22 && Math.abs(s.y - c.img.y) < 46) { s.destroy(); c.hp--; c.img.setTintFill(0xffffff); scene.time.delayedCall(60, () => c.img.active && c.img.clearTint()); if (c.hp <= 0) break; }
      if (c.hp <= 0) {
        scene.score += 250; if (scene.updateHighScoreText) scene.updateHighScoreText();
        if (scene.displayScore) { try { scene.displayScore(c.img.x, c.img.y, 250, { fontSize: '18px' }); } catch (e) {} }
        ENC() && ENC().burst(scene, c.img.x, c.img.y, 0.4); sfx('boing', scene); st.cukesShot = (st.cukesShot || 0) + 1;
        c.img.destroy(); return false;
      }
      if (live && Math.abs(p.x - c.img.x) < 20 && Math.abs(p.y - c.img.y) < 42) hit(scene);
      if (c.img.y > H + 60) { c.img.destroy(); return false; }
      return true;
    });
  }

  // ------------------------------------------------------------ sector card + clouds
  function onSector(scene, b) {
    const st = scene._enc2; if (!st || !b) return;
    if (!(b.index >= FIRST)) return;
    const [W] = dims(scene);
    sfx('stinger', scene, b.index);
    const c = scene.add.container(W / 2, 214).setDepth(181).setAlpha(0);
    const w = 520, h = 44, bg = scene.add.rectangle(0, 0, w, h, 0x000000, 0.55);
    const gfx = scene.add.graphics();
    const txt = scene.add.text(0, 0, 'ENCORE II  -  SECTOR ' + b.index + ' / ' + LAST, { fontFamily: FONT, fontSize: '11px', fill: '#aaffee', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    c.add([bg, gfx, txt]);
    const draw = (ph) => { gfx.clear(); const per = 2 * (w + h); for (let i = 0; i < 24; i++) { let d = ((i / 24) * per + ph) % per, x, y; if (d < w) { x = -w / 2 + d; y = -h / 2; } else if ((d -= w) < h) { x = w / 2; y = -h / 2 + d; } else if ((d -= h) < w) { x = w / 2 - d; y = h / 2; } else { x = -w / 2; y = h / 2 - (d - w); } gfx.fillStyle(hslInt(i * 15 + ph), 1).fillRect(x - 3, y - 3, 6, 6); } };
    const o = { ph: 0 };
    scene.tweens.add({ targets: o, ph: 600, duration: 3200, onUpdate: () => draw(o.ph) });
    scene.tweens.add({ targets: c, alpha: 1, duration: 350, yoyo: true, hold: 2400, delay: 400, onComplete: () => c.destroy() });
  }
  function hslInt(h) { const s = 1, l = 0.6, k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return (Math.round(f(0) * 255) << 16) | (Math.round(f(8) * 255) << 8) | Math.round(f(4) * 255); }

  // ------------------------------------------------------------ attach / tick
  function attach(scene) {
    if (!scene || !scene.add) return;
    ensureTextures(scene);
    const [W, H] = dims(scene);
    const st = scene._enc2 = { bosses: [], drops: [], vortices: [], cukes: [], lastT: scene.time.now, cukesShot: 0 };
    st.clouds = scene.add.tileSprite(W / 2, H / 2, W, H, 'cgx_clouds').setDepth(54).setAlpha(0.3).setBlendMode(1);
    scene.events.once('shutdown', () => { scene._enc2 = null; });
  }
  function tick(scene, t) {
    const st = scene._enc2; if (!st) return;
    const dt = Math.min(0.05, Math.max(0, (t - st.lastT) / 1000)); st.lastT = t;
    const fx = fxLevel();
    if (st.clouds) { st.clouds.setVisible(fx >= 2); if (fx >= 2) { st.clouds.tilePositionY -= 2.4; st.clouds.tilePositionX += 0.15; } }
    tickBosses(scene);
    tickHazards(scene, dt);
    if (scene.enemyBullets && (t | 0) % 6 === 0) { const [W, H] = dims(scene); scene.enemyBullets.children.each((b) => { if (b.active && (b.y < -80 || b.x < -80 || b.x > W + 80 || b.y > H + 80)) b.destroy(); }); }
  }

  g.CATTIER_ENCORE_II = {
    VERSION, FIRST, LAST, AIR, BOSSES, GROUND, HAZARD_NAMES,
    attach, tick, preload, ensureTextures, ensureTerrain, profileFor,
    airKeyFor, intBossKeyFor, groundKeyFor, onAirSpawn, onGroundSpawn, onIntBossSpawn, onSector, hazard,
  };
})(typeof window !== 'undefined' ? window : globalThis);
