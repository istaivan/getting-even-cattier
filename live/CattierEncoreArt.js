// CattierEncoreArt.js — Cat Blaster II v2.84 "Encore" generated art.
// Seed-and-expand: every FX texture and all 18 new sector terrains (33-50) are
// painted at runtime on canvases — no new files, no new network footprint.
(function (g) {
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
    if (scene.textures.exists(key)) return;
    const ct = scene.textures.createCanvas(key, w, h);
    if (!ct) return;
    paint(ct.getContext(), w, h);
    ct.refresh();
  }

  function radial(ctx, w, h, stops) {
    const gr = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) / 2);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
  }

  function ensureTextures(scene) {
    if (!scene || !scene.textures) return;
    const W = scene.sys.game.config.width, H = scene.sys.game.config.height;
    canvasTex(scene, 'enc_glow', 64, 64, (c, w, h) => radial(c, w, h, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]));
    canvasTex(scene, 'enc_spark', 16, 16, (c, w, h) => radial(c, w, h, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]));
    canvasTex(scene, 'enc_smoke', 64, 64, (c, w, h) => radial(c, w, h, [[0, 'rgba(255,255,255,0.55)'], [0.6, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']]));
    canvasTex(scene, 'enc_cloud', 128, 128, (c, w, h) => {
      const r = rng(77);
      for (let i = 0; i < 9; i++) {
        const x = 30 + r() * 68, y = 30 + r() * 68, rad = 18 + r() * 26;
        const gr = c.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gr; c.fillRect(0, 0, w, h);
      }
    });
    canvasTex(scene, 'enc_ring', 128, 128, (c) => {
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 56, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 12; c.beginPath(); c.arc(64, 64, 50, 0, Math.PI * 2); c.stroke();
    });
    canvasTex(scene, 'enc_shard', 12, 6, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 3); c.lineTo(12, 0); c.lineTo(9, 6); c.closePath(); c.fill(); });
    canvasTex(scene, 'enc_drop', 3, 22, (c) => { const gr = c.createLinearGradient(0, 0, 0, 22); gr.addColorStop(0, 'rgba(200,220,255,0)'); gr.addColorStop(1, 'rgba(220,235,255,0.9)'); c.fillStyle = gr; c.fillRect(0, 0, 3, 22); });
    canvasTex(scene, 'enc_flake', 16, 16, (c) => {
      c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.translate(8, 8);
      for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(-7, 0); c.lineTo(7, 0); c.stroke(); }
    });
    canvasTex(scene, 'enc_leaf', 14, 8, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(7, 4, 6.5, 3.5, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.moveTo(1, 4); c.lineTo(13, 4); c.stroke(); });
    canvasTex(scene, 'enc_fish', 36, 18, (c) => {
      c.fillStyle = '#9fd8ff'; c.beginPath(); c.ellipse(15, 9, 13, 7, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(26, 9); c.lineTo(35, 2); c.lineTo(35, 16); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.fillRect(8, 5, 3, 3); c.fillStyle = '#123'; c.fillRect(9, 6, 2, 2);
      c.strokeStyle = 'rgba(30,80,140,0.6)'; c.lineWidth = 1; c.beginPath(); c.arc(17, 9, 5, -1, 1); c.stroke();
    });
    canvasTex(scene, 'enc_treat', 22, 22, (c) => {
      c.fillStyle = '#c8783a'; c.translate(11, 11); c.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 4.5 : 10; const a = (i / 10) * Math.PI * 2 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.fill(); c.fillStyle = 'rgba(255,230,180,0.7)'; c.beginPath(); c.arc(-2, -2, 3, 0, Math.PI * 2); c.fill();
    });
    canvasTex(scene, 'enc_hairball', 40, 40, (c) => {
      const r = rng(9); c.translate(20, 20);
      for (let i = 0; i < 70; i++) {
        c.strokeStyle = `rgba(${120 + (r() * 60) | 0},${90 + (r() * 50) | 0},${70 + (r() * 40) | 0},0.85)`;
        c.lineWidth = 1 + r(); c.beginPath(); const a = r() * Math.PI * 2, d = r() * 12;
        c.moveTo(Math.cos(a) * d, Math.sin(a) * d); c.quadraticCurveTo(r() * 30 - 15, r() * 30 - 15, Math.cos(a + 2) * (8 + r() * 10), Math.sin(a + 2) * (8 + r() * 10)); c.stroke();
      }
      c.fillStyle = '#ff3355'; c.beginPath(); c.arc(0, 0, 3, 0, Math.PI * 2); c.fill();
    });
    canvasTex(scene, 'enc_meteor', 48, 48, (c) => {
      const gr = c.createRadialGradient(20, 20, 2, 24, 24, 22); gr.addColorStop(0, '#ffdca0'); gr.addColorStop(0.35, '#b0602a'); gr.addColorStop(1, '#3a1a0a');
      c.fillStyle = gr; c.beginPath(); c.arc(24, 24, 21, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.35)'; [[16, 28, 5], [30, 18, 4], [30, 32, 3]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); });
    });
    canvasTex(scene, 'enc_vignette', W, H, (c, w, h) => {
      const gr = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    });
  }

  // ---------------- procedural sector terrains (33-50) ----------------
  const S = 512;
  function stamp(c, x, y, r, fn) {
    for (let dx = -S; dx <= S; dx += S) for (let dy = -S; dy <= S; dy += S) {
      const X = x + dx, Y = y + dy;
      if (X < -r || X > S + r || Y < -r || Y > S + r) continue;
      c.save(); c.translate(X, Y); fn(c); c.restore();
    }
  }
  const hsl = (h, s, l, a) => `hsla(${h},${s}%,${l}%,${a == null ? 1 : a})`;
  function base(c, r, h, s, l, spread) {
    c.fillStyle = hsl(h, s, l); c.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) {
      const x = r() * S, y = r() * S, rad = 40 + r() * 110, dl = (r() - 0.5) * spread;
      stamp(c, x, y, rad, (k) => { const gr = k.createRadialGradient(0, 0, 0, 0, 0, rad); gr.addColorStop(0, hsl(h + (r() - 0.5) * 12, s, l + dl, 0.55)); gr.addColorStop(1, hsl(h, s, l + dl, 0)); k.fillStyle = gr; k.fillRect(-rad, -rad, rad * 2, rad * 2); });
    }
    for (let i = 0; i < 2600; i++) { c.fillStyle = hsl(h, s, l + (r() - 0.5) * spread * 1.4, 0.35); c.fillRect(r() * S, r() * S, 2, 2); }
  }
  function river(c, r, color, width, amp) {
    const x0 = 60 + r() * 390, ph = r() * 6.28, k = 2 * Math.PI / S;
    [-S, 0, S].forEach((dx) => {
      c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.beginPath();
      for (let y = -10; y <= S + 10; y += 8) { const x = x0 + dx + Math.sin(y * k + ph) * amp + Math.sin(y * k * 3 + ph) * amp * 0.3; if (y === -10) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
    });
  }
  function scatter(c, r, n, rad, fn) { for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S; stamp(c, x, y, rad, (k) => fn(k, r)); } }
  function paw(k, col) { k.fillStyle = col; k.beginPath(); k.ellipse(0, 4, 5, 4, 0, 0, 6.3); k.fill(); [[-5, -3], [-2, -6], [2, -6], [5, -3]].forEach(([x, y]) => { k.beginPath(); k.arc(x, y, 1.8, 0, 6.3); k.fill(); }); }

  const PAINTERS = {
    33(c, r) { base(c, r, 115, 45, 24, 14); river(c, r, hsl(190, 55, 38), 16, 60);
      scatter(c, r, 160, 20, (k, r) => { k.rotate(r() * 6.3); k.fillStyle = hsl(95 + r() * 40, 55, 22 + r() * 22, 0.9); for (let j = 0; j < 5; j++) { k.rotate(1.25); k.beginPath(); k.ellipse(8, 0, 9, 3.5, 0, 0, 6.3); k.fill(); } }); },
    34(c, r) { base(c, r, 18, 55, 38, 16);
      for (let i = 0; i < 9; i++) { c.strokeStyle = hsl(15, 50, 18, 0.7); c.lineWidth = 3 + r() * 5; c.beginPath(); let x = r() * S, y = r() * S; c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 120; c.lineTo(x, y); } c.stroke(); }
      scatter(c, r, 26, 22, (k, r) => { const col = [hsl(330, 70, 60), hsl(200, 70, 55), hsl(50, 80, 58)][(r() * 3) | 0]; k.fillStyle = col; k.beginPath(); k.arc(0, 0, 12 + r() * 6, 0, 6.3); k.fill(); k.strokeStyle = 'rgba(0,0,0,0.3)'; for (let j = 0; j < 5; j++) { k.beginPath(); k.arc(r() * 6 - 3, r() * 6 - 3, 6 + j * 2, r() * 6, r() * 6 + 2); k.stroke(); } k.strokeStyle = col; k.lineWidth = 2; k.beginPath(); k.moveTo(10, 4); k.bezierCurveTo(30, 10, 10, 40, 40, 50); k.stroke(); }); },
    35(c, r) { base(c, r, 40, 35, 72, 10);
      for (let y = 0; y < S; y += 14) { c.strokeStyle = hsl(38, 30, 60, 0.5); c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= S; x += 8) c.lineTo(x, y + Math.sin(x * 2 * Math.PI / S * 3 + y * 0.05) * 5); c.stroke(); }
      scatter(c, r, 30, 16, (k, r) => { k.fillStyle = hsl(30, 8, 55 + r() * 10, 0.9); k.beginPath(); k.ellipse(0, 0, 8 + r() * 8, 6 + r() * 5, r() * 3, 0, 6.3); k.fill(); });
      scatter(c, r, 22, 10, (k, r) => { k.rotate(r() * 6.3); paw(k, hsl(35, 30, 55, 0.8)); }); },
    36(c, r) { base(c, r, 95, 30, 30, 12);
      scatter(c, r, 70, 26, (k, r) => { const rad = 12 + r() * 14; k.fillStyle = hsl(110 + r() * 30, 40, 18 + r() * 12); k.beginPath(); k.arc(0, 0, rad, 0, 6.3); k.fill(); k.fillStyle = hsl(110, 40, 40, 0.35); k.beginPath(); k.arc(-rad * 0.3, -rad * 0.3, rad * 0.5, 0, 6.3); k.fill(); });
      scatter(c, r, 14, 16, (k) => { k.fillStyle = '#c9a36b'; k.beginPath(); k.arc(0, 0, 13, 0, 6.3); k.fill(); k.strokeStyle = '#8b6a3e'; k.lineWidth = 1.5; for (let j = 4; j < 13; j += 3) { k.beginPath(); k.arc(0, 0, j, 0, 6.3); k.stroke(); } k.fillStyle = '#6b4c2a'; k.fillRect(-15, -15, 30, 4); }); },
    37(c, r) { base(c, r, 185, 65, 42, 16);
      scatter(c, r, 40, 26, (k, r) => { k.fillStyle = hsl([350, 20, 290][(r() * 3) | 0], 70, 60, 0.85); for (let j = 0; j < 6; j++) { k.beginPath(); k.arc(r() * 30 - 15, r() * 30 - 15, 4 + r() * 7, 0, 6.3); k.fill(); } });
      scatter(c, r, 20, 14, (k, r) => { k.rotate(r() * 6.3); k.fillStyle = 'rgba(10,40,70,0.45)'; k.beginPath(); k.ellipse(0, 0, 10, 4, 0, 0, 6.3); k.fill(); k.beginPath(); k.moveTo(9, 0); k.lineTo(15, -4); k.lineTo(15, 4); k.fill(); }); },
    38(c, r) { base(c, r, 265, 25, 18, 8);
      c.strokeStyle = 'rgba(255,60,90,0.18)'; c.lineWidth = 1; for (let i = 0; i <= S; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, S); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(S, i); c.stroke(); }
      scatter(c, r, 24, 20, (k) => { const gr = k.createRadialGradient(0, 0, 0, 0, 0, 18); gr.addColorStop(0, 'rgba(255,40,60,1)'); gr.addColorStop(0.2, 'rgba(255,40,60,0.7)'); gr.addColorStop(1, 'rgba(255,40,60,0)'); k.fillStyle = gr; k.fillRect(-18, -18, 36, 36); }); },
    39(c, r) { base(c, r, 70, 30, 26, 12);
      scatter(c, r, 22, 50, (k, r) => { k.fillStyle = hsl(150, 35, 16, 0.75); k.beginPath(); k.ellipse(0, 0, 20 + r() * 30, 14 + r() * 20, r() * 3, 0, 6.3); k.fill(); });
      scatter(c, r, 60, 12, (k, r) => { k.strokeStyle = hsl(25, 20, 45 + r() * 15, 0.8); k.lineWidth = 1; for (let j = 0; j < 8; j++) { k.beginPath(); k.moveTo(r() * 8 - 4, r() * 8 - 4); k.quadraticCurveTo(r() * 20 - 10, r() * 20 - 10, r() * 16 - 8, r() * 16 - 8); k.stroke(); } }); },
    40(c, r) { base(c, r, 33, 45, 55, 8);
      for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, w = 40 + r() * 70, h = 30 + r() * 60;
        stamp(c, x, y, Math.max(w, h), (k) => { k.fillStyle = hsl(32, 45, 48 + r() * 12); k.fillRect(-w / 2, -h / 2, w, h); k.strokeStyle = hsl(30, 40, 30, 0.7); k.lineWidth = 2; k.strokeRect(-w / 2, -h / 2, w, h); k.beginPath(); k.moveTo(-w / 2, 0); k.lineTo(w / 2, 0); k.stroke(); k.fillStyle = 'rgba(200,190,150,0.55)'; k.fillRect(-4, -h / 2, 8, h); }); } },
    41(c, r) { base(c, r, 100, 40, 36, 12);
      for (let i = 0; i < 3; i++) river(c, r, 'rgba(250,250,245,0.92)', 14 - i * 4, 40 + i * 30);
      scatter(c, r, 40, 8, (k, r) => { k.fillStyle = hsl(100, 50, 25, 0.7); k.beginPath(); k.arc(0, 0, 3 + r() * 5, 0, 6.3); k.fill(); }); },
    42(c, r) { base(c, r, 75, 55, 50, 12);
      c.fillStyle = 'rgba(255,250,200,0.13)'; for (let i = -S; i < S * 2; i += 96) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 40, 0); c.lineTo(i + 40 + S * 0.4, S); c.lineTo(i + S * 0.4, S); c.fill(); }
      scatter(c, r, 220, 5, (k, r) => { k.fillStyle = hsl([0, 50, 300, 200][(r() * 4) | 0], 80, 70); k.beginPath(); k.arc(0, 0, 2 + r() * 2, 0, 6.3); k.fill(); }); },
    43(c, r) { base(c, r, 250, 8, 20, 8);
      scatter(c, r, 44, 16, (k, r) => { k.fillStyle = hsl(240, 5, 45 + r() * 15); k.beginPath(); k.moveTo(-9, 12); k.lineTo(-9, -4); k.arc(0, -4, 9, Math.PI, 0); k.lineTo(9, 12); k.fill(); k.fillStyle = 'rgba(0,0,0,0.4)'; k.font = 'bold 10px monospace'; k.fillText('9', -3, 5); });
      scatter(c, r, 18, 12, (k, r) => { k.rotate(r() * 6.3); k.strokeStyle = 'rgba(230,230,210,0.6)'; k.lineWidth = 1.5; k.beginPath(); k.moveTo(-10, 0); k.lineTo(10, 0); for (let j = -6; j <= 6; j += 4) { k.moveTo(j, -4); k.lineTo(j, 4); } k.stroke(); }); },
    44(c, r) { base(c, r, 200, 45, 85, 10);
      for (let i = 0; i < 16; i++) { const x = r() * S, y = r() * S, a = (r() - 0.5) * 0.8; stamp(c, x, y, 140, (k) => { k.rotate(a); k.strokeStyle = hsl(205, 40, 35, 0.55); k.lineWidth = 1.5 + r() * 2; k.beginPath(); k.moveTo(-130, 0); k.quadraticCurveTo(0, (r() - 0.5) * 40, 130, (r() - 0.5) * 20); k.stroke(); }); } },
    45(c, r) { base(c, r, 235, 55, 10, 8);
      scatter(c, r, 8, 120, (k, r) => { const rad = 80 + r() * 60; const gr = k.createRadialGradient(0, 0, 0, 0, 0, rad); gr.addColorStop(0, hsl(r() < 0.5 ? 300 : 185, 80, 55, 0.3)); gr.addColorStop(1, hsl(260, 80, 40, 0)); k.fillStyle = gr; k.fillRect(-rad, -rad, rad * 2, rad * 2); });
      scatter(c, r, 260, 3, (k, r) => { k.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`; k.fillRect(0, 0, 1 + (r() < 0.1), 1 + (r() < 0.1)); }); },
    46(c, r) { base(c, r, 35, 55, 45, 12);
      for (let i = 0; i < 5; i++) { const x = r() * S, y = r() * S; stamp(c, x, y, 150, (k) => { for (let j = 140; j > 10; j -= 18) { k.strokeStyle = hsl(30, 45, 30 + j / 8, 0.6); k.lineWidth = 3; k.beginPath(); k.arc(0, 0, j, 0, 6.3); k.stroke(); } }); }
      scatter(c, r, 120, 6, (k, r) => { k.fillStyle = hsl(22, 60, 28 + r() * 12); k.beginPath(); k.arc(0, 0, 3 + r() * 3, 0, 6.3); k.fill(); }); },
    47(c, r) { base(c, r, 270, 30, 60, 16);
      scatter(c, r, 14, 60, (k, r) => { const s = 30 + r() * 30; k.fillStyle = hsl(265, 25, 40, 0.55); k.beginPath(); k.moveTo(0, -s); k.lineTo(s, s * 0.6); k.lineTo(-s, s * 0.6); k.fill(); k.fillStyle = 'rgba(255,255,255,0.55)'; k.beginPath(); k.moveTo(0, -s); k.lineTo(s * 0.3, -s * 0.45); k.lineTo(-s * 0.3, -s * 0.45); k.fill(); });
      scatter(c, r, 18, 20, (k, r) => { k.rotate(r() * 6.3); k.fillStyle = hsl([330, 190, 50][(r() * 3) | 0], 80, 65, 0.9); k.beginPath(); k.ellipse(0, 0, 16, 5, 0, 0, 6.3); k.fill(); k.strokeStyle = 'rgba(255,255,255,0.8)'; k.beginPath(); k.moveTo(-18, 0); k.lineTo(16, 0); k.stroke(); }); },
    48(c, r) { base(c, r, 225, 35, 14, 6);
      for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) { const h = 225 + (r() - 0.5) * 20; c.fillStyle = hsl(h, 25, 20 + r() * 10); c.fillRect(x + 4, y + 4, 56, 56); c.strokeStyle = hsl(h, 20, 32); c.lineWidth = 2; c.beginPath(); c.moveTo(x + 4, y + 32); c.lineTo(x + 60, y + 32); c.stroke();
        if (r() < 0.5) { c.fillStyle = '#5a3a2a'; c.fillRect(x + 40, y + 10, 10, 10); } if (r() < 0.6) { c.fillStyle = 'rgba(255,220,120,0.9)'; c.fillRect(x + 10 + r() * 30, y + 40 + r() * 10, 6, 5); } } },
    49(c, r) { base(c, r, 30, 8, 22, 6);
      for (let y = 0; y < S; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < S; x += 32) { c.fillStyle = hsl(30, 6, 20 + r() * 12); c.fillRect(x + 1, y + 1, 30, 14); }
      scatter(c, r, 14, 34, (k) => { const gr = k.createRadialGradient(0, 0, 0, 0, 0, 32); gr.addColorStop(0, 'rgba(255,190,80,0.85)'); gr.addColorStop(0.25, 'rgba(255,120,30,0.45)'); gr.addColorStop(1, 'rgba(255,90,0,0)'); k.fillStyle = gr; k.fillRect(-32, -32, 64, 64); }); },
    50(c, r) { base(c, r, 60, 30, 28, 14);
      scatter(c, r, 30, 20, (k, r) => { k.fillStyle = hsl(25, 40, 16, 0.8); k.beginPath(); k.ellipse(0, 0, 10 + r() * 8, 7 + r() * 5, r() * 3, 0, 6.3); k.fill(); });
      scatter(c, r, 12, 30, (k, r) => { k.rotate(((r() * 4) | 0) * Math.PI / 2); k.fillStyle = '#8a2a1a'; k.fillRect(-20, -16, 40, 32); k.fillStyle = '#b8402a'; k.fillRect(-20, -16, 40, 15); k.strokeStyle = '#3a120a'; k.lineWidth = 2; k.beginPath(); k.moveTo(-20, 0); k.lineTo(20, 0); k.stroke(); k.fillStyle = '#1a0a05'; k.fillRect(-7, 10, 14, 6); });
      scatter(c, r, 26, 10, (k, r) => { k.rotate(r() * 6.3); k.fillStyle = '#eee8d8'; k.fillRect(-7, -1.5, 14, 3); [[-7, -2], [-7, 2], [7, -2], [7, 2]].forEach(([x, y]) => { k.beginPath(); k.arc(x, y, 2.4, 0, 6.3); k.fill(); }); }); },
  };

  function ensureTerrain(scene, biome) {
    if (!scene || !scene.textures || !biome || !biome.encore) return;
    const E2 = g.CATTIER_ENCORE_II;
    if (E2 && biome.index > 50 && E2.ensureTerrain(scene, biome)) return;
    const key = biome.terrainKey;
    if (scene.textures.exists(key)) return;
    const painter = PAINTERS[biome.index];
    canvasTex(scene, key, S, S, (c) => { if (painter) painter(c, rng(biome.index * 7919)); else { c.fillStyle = '#446'; c.fillRect(0, 0, S, S); } });
  }

  // Weather/ambience/night profile per sector (by name keyword, 50 sectors).
  const RULES = [
    [/doghouse|thorn coast/, { weather: 'rain', amb: 'storm', lightning: true }],
    [/fen|wetland|gulf|causeway|jungle|tide/, { weather: 'rain', amb: 'rain' }],
    [/frozen|glacier|taiga|ivory/, { weather: 'snow', amb: 'snow' }],
    [/volcanic|ash|crimson|obsidian|catacomb/, { weather: 'embers', amb: 'fire' }],
    [/dust|salt|dunes|saffron|steppe|amber|golden|kibble|cardboard|rust/, { weather: 'sand', amb: 'sand' }],
    [/neon|chrome|mercury|cobalt|laser|eclipse/, { weather: 'motes', amb: 'hum' }],
    [/nebula|onyx/, { weather: 'stars', amb: 'space', night: true }],
    [/night|moonlit|necropolis/, { weather: 'fireflies', amb: 'wind', night: true }],
    [/reef|atoll|milk|quay/, { weather: 'bubbles', amb: 'surf' }],
    [/mist|marsh|hairball|iron/, { weather: 'fog', amb: 'marsh' }],
    [/pine|orchard|bracken|scratchpost|catnip|sunbeam|feather|yarn/, { weather: 'leaves', amb: 'wind' }],
  ];
  function profileFor(biome) {
    const E2 = g.CATTIER_ENCORE_II, p2 = E2 && E2.profileFor(biome);
    if (p2) return p2;
    const n = String((biome && biome.name) || '').toLowerCase();
    for (const [re, p] of RULES) if (re.test(n)) return Object.assign({ weather: 'none', amb: 'wind', lightning: false, night: false }, p);
    return { weather: 'none', amb: 'wind', lightning: false, night: false };
  }

  g.CATTIER_ENCORE_ART = { ensureTextures, ensureTerrain, profileFor, rng };
})(typeof window !== 'undefined' ? window : globalThis);
