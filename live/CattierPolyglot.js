// CattierPolyglot.js — Getting Even Cattier! v3.56 polyitch adoption layer (v3.94: + Go packs, Rust wolves; v4.32: + hand-written WAT gravity).
// The generated live/polyitch/polyitch_glue.js loads the Wasm modules; this file
// ADOPTS window.polyitch.modules.* and keeps a JS twin for every export, so the
// game plays identically when a module is late, missing or disagrees.
//   cattier_kernel (C, clang)  -> sector rules: hazard, cadence, miniboss, legion mix
//   zig_module     (Zig)       -> Dog Star route chart on the Encore III sector card
//   cattier_callsigns (Rust)   -> ace callsigns + K9 tags over Dog Star aces and bosses;
//                                 wolf pack callsigns over the Wolf Moon packs (v3.94)
//   go_module         (Go)     -> Wolf Moon pack formations (TinyGo, v3.94)
//   singularity       (WAT)    -> Pound Singularity gravity pull + infall spirals,
//                                 hand-written WebAssembly that also arbitrates the
//                                 C kernel's well_pull_x100 (v4.32)
// A module is adopted only after it agrees with its twin on a probe grid: the
// twin is the oracle. Tallies feed the pause menu's HOW THIS WAS MADE page.
(function (g) {
  const FONT = "'Press Start 2P'";
  const tally = { kernel: { wasm: 0, twin: 0 }, chart: { wasm: 0, twin: 0 }, callsign: { wasm: 0, twin: 0 }, pack: { wasm: 0, twin: 0 }, well: { wasm: 0, twin: 0 } };
  const state = { glue: false, kernel: 'waiting', chart: 'waiting', callsign: 'waiting', pack: 'waiting', well: 'waiting', probes: 0 };

  const xs = (s) => { s >>>= 0; s = (s ^ (s << 13)) >>> 0; s = (s ^ (s >>> 17)) >>> 0; s = (s ^ (s << 5)) >>> 0; return s; };

  // ---------------------------------------------------------------- twins
  function chartTwin(seed) {
    const N = 14, sx = [], sy = [], mag = [], edges = [];
    let s = ((seed >>> 0) ^ 0x2545F491) >>> 0; if (s === 0) s = 1;
    let y = 500;
    for (let i = 0; i < N; i++) {
      s = xs(s); sx[i] = 50 + i * 65 + (s % 31) - 15;
      s = xs(s); y = Math.max(120, Math.min(880, y + (s % 261) - 130)); sy[i] = y;
      s = xs(s); mag[i] = 1 + (s % 4);
    }
    mag[N - 1] = 6;
    for (let p = 0; p < 2; p++) for (let k = 1; k < N - 1; k++) { const avg = Math.trunc((sy[k - 1] + sy[k + 1]) / 2); sy[k] = Math.trunc((sy[k] * 3 + avg) / 4); }
    for (let r = 0; r + 1 < N; r++) edges.push([r, r + 1]);
    outer: for (let a = 0; a < N; a++) for (let b = a + 2; b < N; b++) {
      if (edges.length >= 24) break outer;
      const dx = sx[b] - sx[a], dy = sy[b] - sy[a];
      if (dx * dx + dy * dy < 22500) edges.push([a, b]);
    }
    return { stars: sx.map((x, i) => ({ x, y: sy[i], mag: mag[i] })), edges };
  }
  const PREFIX = ['REX', 'FIDO', 'SPOT', 'DUKE', 'BISCUIT', 'ROVER', 'BRUNO', 'MAX', 'PEPPER', 'ZEUS', 'BINGO', 'SCOUT', 'MOOSE', 'WAFFLES', 'TANK', 'COOKIE'];
  const HANDLE = ['THE SNIFFER', 'GOODBOY', 'TAILSPIN', 'SQUEAKS', 'FETCHMASTER', 'WAGGLES', 'IRONPAW', 'DROOL', 'HOWLER', 'BARKSTAR', 'SIT-STAY', 'ZOOMIES'];
  function callsignTwin(seed) {
    let s = ((seed >>> 0) ^ 0x9E3779B9) >>> 0; if (s === 0) s = 1;
    s = xs(s); const p = PREFIX[s % 16];
    s = xs(s); const h = HANDLE[s % 12];
    s = xs(s); const n = 2 + (s % 98);
    return p + '-' + n + ' "' + h + '"';
  }
  const WOLF = ['LUPA', 'FANG', 'GREYMANE', 'SKOLL', 'HATI', 'AKELA', 'RAKSHA', 'LOBO', 'SHADOW', 'TUNDRA', 'ASH', 'NIGHTPAW'];
  const RANK = ['ALPHA', 'BETA', 'SCOUT', 'HUNTER', 'TRACKER', 'HOWLER', 'RUNT', 'ELDER'];
  function wolfCallsignTwin(seed) {
    let s = ((seed >>> 0) ^ 0x0F00D1E5) >>> 0; if (s === 0) s = 1;
    s = xs(s); const r = RANK[s % 8];
    s = xs(s); const w = WOLF[s % 12];
    s = xs(s);
    return r + ' ' + w + '-' + (1 + (s % 9));
  }
  // Twin of go/main.go: integer pack geometry, 16-step fixed-point cosine table.
  const COS16 = [1000, 924, 707, 383, 0, -383, -707, -924, -1000, -924, -707, -383, 0, 383, 707, 924];
  const SIN16 = (k) => COS16[(k + 12) % 16];
  const T = Math.trunc;
  function packTwin(kind, n, seed) {
    kind |= 0; n |= 0;
    if (n < 1) n = 1; if (n > 12) n = 12; if (kind < 0 || kind > 5) kind = 0;
    let s = ((seed >>> 0) ^ 0x7F4A7C15) >>> 0; if (s === 0) s = 1;
    const out = [];
    for (let i = 0; i < n; i++) {
      let x, y;
      if (kind === 0) { const rank = T((i + 1) / 2), side = i % 2 === 1 ? -1 : 1; x = side * rank * 38; y = -rank * 30; }
      else if (kind === 1) { let r = 0, left = i; while (left > r) { left -= r + 1; r++; } x = (2 * left - r) * 24; y = -r * 32; }
      else if (kind === 2) { const k = n > 1 ? T(i * 8 / (n - 1)) : 4; x = T(COS16[k] * 96 / 1000); y = -T(SIN16(k) * 48 / 1000); }
      else if (kind === 3) { const side = i % 2 === 1 ? 1 : -1, row = T(i / 2); x = side * (110 - row * 14); y = -row * 34; }
      else if (kind === 4) { const k = T(i * 16 / n); x = T(COS16[k] * 70 / 1000); y = T(SIN16(k) * 44 / 1000) - 40; }
      else { x = i * 34 - (n - 1) * 17; y = -i * 22; }
      s = xs(s); x += (s % 9) - 4;
      s = xs(s); y += (s % 9) - 4;
      out.push({ x, y });
    }
    return out;
  }
  function kennelTagTwin(seed) {
    let s = ((seed >>> 0) ^ 0x00C0FFEE) >>> 0; if (s === 0) s = 1;
    s = xs(xs(s));
    return 'K9-' + (1000 + (s % 9000));
  }

  // Twin of wat/singularity.wat: i32 gravity and infall spirals (v4.32 Encore V); same COS16 table as the Go twin.
  function watMix(seed, i) {
    let h = Math.imul(seed ^ 0x85EBCA6B, (i << 1) | 1);
    h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12;
    return h >>> 0;
  }
  const watN = (n) => { n |= 0; return n < 1 ? 1 : (n > 12 ? 12 : n); };
  const watSlot = (i, n) => { i |= 0; return i < 0 ? 0 : (i >= n ? n - 1 : i); };
  const watAng = (i, s) => (i * 5 + (s & 15)) & 15;
  const watRad = (i, n) => 132 - ((i * 96 / n) | 0);
  const wellTwin = {
    well_pull_x100(s) { s >>>= 0; if (s <= 92) return 0; const p = 6000 + (s - 93) * 900; return p > 16000 ? 16000 : p; },
    infall(dx, dy, st) {
      st |= 0; dx |= 0; dy |= 0;
      if (st <= 0) return 0;
      if (st > 16000) st = 16000;
      dx = dx > 2000 ? 2000 : (dx < -2000 ? -2000 : dx);
      dy = dy > 2000 ? 2000 : (dy < -2000 ? -2000 : dy);
      return Math.trunc(st * 1000 / (((dx * dx + dy * dy) >> 6) + 1000));
    },
    spiral_x(i, n, s) { n = watN(n); i = watSlot(i, n); s |= 0; return Math.trunc(COS16[watAng(i, s)] * watRad(i, n) / 1000) + ((watMix(s, i) >>> 28) - 8); },
    spiral_y(i, n, s) { n = watN(n); i = watSlot(i, n); s |= 0; return Math.trunc(COS16[(watAng(i, s) + 12) & 15] * watRad(i, n) * 5 / 8000) - 30 + (((watMix(s, i) >>> 24) & 15) - 8); },
  };

  // ---------------------------------------------------------------- adoption
  const mod = (...names) => { const p = g.polyitch; if (!p || !p.modules) return null; for (const n of names) if (p.modules[n]) return p.modules[n]; return null; };
  const KFN = ['sector_count', 'sector_index', 'hazard_code', 'hazard_interval_ms', 'legion_mix_x100', 'miniboss_variant', 'bonus_run_due', 'pack_size', 'well_pull_x100'];
  let zig = null, rust = null, gom = null, wat = null;
  function goPack(m, kind, n, seed) {
    const c = m.pack_build(kind | 0, n | 0, seed >>> 0) | 0, out = [];
    for (let i = 0; i < c; i++) out.push({ x: m.pack_x(i) | 0, y: m.pack_y(i) | 0 });
    return out;
  }

  function zigChart(m, seed) {
    const ne = m.chart_build(seed >>> 0) >>> 0, n = m.chart_count() >>> 0, stars = [], edges = [];
    for (let i = 0; i < n; i++) stars.push({ x: m.chart_x(i) | 0, y: m.chart_y(i) | 0, mag: m.chart_mag(i) >>> 0 });
    for (let k = 0; k < ne; k++) edges.push([m.chart_edge_a(k) >>> 0, m.chart_edge_b(k) >>> 0]);
    return { stars, edges };
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function adoptKernel() {
    const m = mod('cattier_kernel'), K = g.CATTIER_KERNEL;
    if (!K) { state.kernel = 'twin (no kernel)'; return; }
    if (!m) { state.kernel = 'twin (module absent)'; return; }
    if (K.__poly) return;
    const twin = {};
    for (const f of KFN) {
      if (typeof K[f] !== 'function' || typeof m['cattier_' + f] !== 'function') { state.kernel = 'twin (export ' + f + ' missing)'; return; }
      twin[f] = K[f];
    }
    for (let s = 0; s <= 160; s++) for (const f of KFN) {
      state.probes++;
      if ((m['cattier_' + f](s) >>> 0) !== (twin[f](s) >>> 0)) { state.kernel = 'twin (wasm disagreed on ' + f + '(' + s + '))'; return; }
    }
    for (const f of KFN) {
      K[f] = function (a) {
        try { const v = m['cattier_' + f](a >>> 0) >>> 0; tally.kernel.wasm++; return v; } catch (e) { tally.kernel.twin++; return twin[f](a); }
      };
    }
    K.__poly = { twin };
    state.kernel = 'wasm';
  }
  function adoptZig() {
    const m = mod('zig_module');
    if (!m || typeof m.chart_build !== 'function') { state.chart = 'twin (module absent)'; return; }
    for (const seed of [1, 65, 78, 1234567, 0xDEADBEEF]) { state.probes++; if (!same(zigChart(m, seed), chartTwin(seed))) { state.chart = 'twin (zig disagreed, seed ' + seed + ')'; return; } }
    zig = m; state.chart = 'wasm';
  }
  function adoptRust() {
    const m = mod('cattier_callsigns', 'cattier-callsigns');
    if (!m || typeof m.callsign !== 'function') { state.callsign = 'twin (module absent)'; return; }
    if (typeof m.wolf_callsign !== 'function') { state.callsign = 'twin (export wolf_callsign missing)'; return; }
    for (let seed = 0; seed < 64; seed++) { state.probes++; const k = seed * 2654435761 >>> 0; if (m.callsign(k) !== callsignTwin(k) || m.kennel_tag(seed) !== kennelTagTwin(seed) || m.wolf_callsign(k) !== wolfCallsignTwin(k)) { state.callsign = 'twin (rust disagreed, seed ' + seed + ')'; return; } }
    rust = m; state.callsign = 'wasm';
  }
  function adoptGo() {
    const m = mod('go_module');
    if (!m || typeof m.pack_build !== 'function') { state.pack = 'twin (module absent)'; return; }
    for (let kind = 0; kind < 6; kind++) for (let n = 1; n <= 12; n++) for (const seed of [1, 79, 92, 0xDEADBEEF]) {
      state.probes++;
      if (!same(goPack(m, kind, n, seed), packTwin(kind, n, seed))) { state.pack = 'twin (go disagreed, kind ' + kind + ' n ' + n + ')'; return; }
    }
    gom = m; state.pack = 'wasm';
  }
  function adoptWat() {
    const m = mod('singularity');
    if (!m || typeof m.infall !== 'function' || typeof m.spiral_x !== 'function') { state.well = 'twin (module absent)'; return; }
    // Arbitration: the hand-written WAT, the JS twin and (when adopted) the C kernel must agree.
    const K = g.CATTIER_KERNEL;
    for (let s = 0; s <= 160; s++) {
      state.probes++;
      const w = m.well_pull_x100(s) | 0;
      if (w !== wellTwin.well_pull_x100(s) || (K && K.well_pull_x100 && (K.well_pull_x100(s) | 0) !== w)) { state.well = 'twin (wat arbitration failed at sector ' + s + ')'; return; }
    }
    for (const dx of [-2600, -700, -1, 0, 5, 120, 900, 2400]) for (const dy of [-2100, -40, 0, 9, 300, 2000]) for (const st of [-1, 0, 6000, 16000, 19000]) {
      state.probes++;
      if ((m.infall(dx, dy, st) | 0) !== wellTwin.infall(dx, dy, st)) { state.well = 'twin (wat infall disagreed)'; return; }
    }
    for (const seed of [0, 93, 106, 0xDEADBEEF | 0, -1]) for (let n = 1; n <= 12; n++) for (let i = 0; i < n; i++) {
      state.probes++;
      if ((m.spiral_x(i, n, seed) | 0) !== wellTwin.spiral_x(i, n, seed) || (m.spiral_y(i, n, seed) | 0) !== wellTwin.spiral_y(i, n, seed)) { state.well = 'twin (wat spiral disagreed, n ' + n + ')'; return; }
    }
    wat = m; state.well = 'wasm';
  }
  function adoptAll() {
    state.glue = !!g.polyitch;
    try { adoptKernel(); } catch (e) { state.kernel = 'twin (' + e.message + ')'; }
    try { adoptZig(); } catch (e) { state.chart = 'twin (' + e.message + ')'; }
    try { adoptRust(); } catch (e) { state.callsign = 'twin (' + e.message + ')'; }
    try { adoptGo(); } catch (e) { state.pack = 'twin (' + e.message + ')'; }
    try { adoptWat(); } catch (e) { state.well = 'twin (' + e.message + ')'; }
    if (g.console) console.log('[cattier-poly] kernel:', state.kernel, ' chart:', state.chart, ' callsign:', state.callsign, ' pack:', state.pack, ' well:', state.well);
  }
  // The glue is a module script and finishes after the classic scripts: wait for it.
  let waited = 0;
  const poll = () => {
    if (g.polyitch) return adoptAll();
    waited += 200;
    if (waited >= 12000) { state.kernel = state.chart = state.callsign = state.pack = state.well = 'twin (no polyitch glue)'; return; }
    setTimeout(poll, 200);
  };
  if (typeof setTimeout === 'function' && typeof document !== 'undefined') setTimeout(poll, 0);

  // ---------------------------------------------------------------- public answers
  function chart(seed) {
    if (zig) { try { const c = zigChart(zig, seed); tally.chart.wasm++; return c; } catch (e) { zig = null; state.chart = 'twin (zig threw)'; } }
    tally.chart.twin++; return chartTwin(seed);
  }
  function callsign(seed) {
    if (rust) { try { const c = rust.callsign(seed >>> 0); tally.callsign.wasm++; return c; } catch (e) { rust = null; state.callsign = 'twin (rust threw)'; } }
    tally.callsign.twin++; return callsignTwin(seed);
  }
  function kennelTag(seed) {
    if (rust) { try { const c = rust.kennel_tag(seed >>> 0); tally.callsign.wasm++; return c; } catch (e) { rust = null; } }
    tally.callsign.twin++; return kennelTagTwin(seed);
  }

  function wolfCallsign(seed) {
    if (rust && rust.wolf_callsign) { try { const c = rust.wolf_callsign(seed >>> 0); tally.callsign.wasm++; return c; } catch (e) { rust = null; state.callsign = 'twin (rust threw)'; } }
    tally.callsign.twin++; return wolfCallsignTwin(seed);
  }
  function pack(kind, n, seed) {
    if (gom) { try { const p = goPack(gom, kind, n, seed); tally.pack.wasm++; return p; } catch (e) { gom = null; state.pack = 'twin (go threw)'; } }
    tally.pack.twin++; return packTwin(kind, n, seed);
  }
  function infall(dx, dy, st) {
    if (wat) { try { const v = wat.infall(dx | 0, dy | 0, st | 0) | 0; tally.well.wasm++; return v; } catch (e) { wat = null; state.well = 'twin (wat threw)'; } }
    tally.well.twin++; return wellTwin.infall(dx, dy, st);
  }
  function spiral(n, seed) {
    const out = [];
    n = watN(n);
    if (wat) {
      try { for (let i = 0; i < n; i++) out.push({ x: wat.spiral_x(i, n, seed | 0) | 0, y: wat.spiral_y(i, n, seed | 0) | 0 }); tally.well.wasm++; return out; } catch (e) { wat = null; state.well = 'twin (wat threw)'; out.length = 0; }
    }
    for (let i = 0; i < n; i++) out.push({ x: wellTwin.spiral_x(i, n, seed), y: wellTwin.spiral_y(i, n, seed) });
    tally.well.twin++; return out;
  }

  // ---------------------------------------------------------------- HOW THIS WAS MADE
  function panel(ps) {
    const W = ps.sys.game.config.width, H = ps.sys.game.config.height;
    const c = ps.add.container(0, 0).setDepth(500);
    c.add(ps.add.rectangle(W / 2, H / 2, W - 40, H - 60, 0x050a18, 0.96).setStrokeStyle(3, 0x88ccff));
    c.add(ps.add.text(W / 2, 54, 'HOW THIS WAS MADE', { fontFamily: FONT, fontSize: '16px', fill: '#88ccff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5));
    const who = (s) => (s === 'wasm' ? 'WASM ANSWERED THIS BOOT' : 'JS TWIN ANSWERED: ' + String(s).replace(/^twin ?/, '').replace(/[()]/g, '').toUpperCase());
    const lines = [
      ['THE GAME', 'JavaScript + Phaser 3. Every sprite, terrain and sound', 'effect after sector 32 is painted or synthesised at runtime.'],
      ['SECTOR RULES', 'C kernel, clang -> wasm32. Hazard, cadence, miniboss.', who(state.kernel) + '   calls ' + tally.kernel.wasm + ' / twin ' + tally.kernel.twin],
      ['DOG STAR CHART', 'Zig, wasm32-freestanding. Lays out the route on the', 'sector card.  ' + who(state.chart) + '   charts ' + (tally.chart.wasm + tally.chart.twin)],
      ['ACE CALLSIGNS', 'Rust + wasm-bindgen. Names the aces, K9 tags and wolves.', who(state.callsign) + '   names ' + (tally.callsign.wasm + tally.callsign.twin)],
      ['WOLF PACKS', 'Go, TinyGo -> wasm. Flies the Wolf Moon pack shapes.', who(state.pack) + '   packs ' + (tally.pack.wasm + tally.pack.twin)],
      ['SINGULARITY GRAVITY', 'Hand-written WebAssembly text, wat2wasm. Pulls you in.', who(state.well) + '   pulls ' + (tally.well.wasm + tally.well.twin)],
      ['TERRAIN BASES', 'polyasset stills (algorithmic), kaleido-mirrored.', 'Art by Rosebud AI before sector 33.'],
      ['DESKTOP', 'Electron wrap of the same page. Saves are atomic.', 'Each language has a JS twin; the game plays the same without it.'],
    ];
    lines.forEach((l, i) => {
      const y = 88 + i * 52;
      c.add(ps.add.text(44, y, l[0], { fontFamily: FONT, fontSize: '11px', fill: '#ffd700' }));
      c.add(ps.add.text(44, y + 18, l[1], { fontFamily: FONT, fontSize: '8px', fill: '#ffffff' }));
      c.add(ps.add.text(44, y + 32, l[2], { fontFamily: FONT, fontSize: '8px', fill: /WASM ANSWERED/.test(l[2]) ? '#66ff99' : '#88aacc' }));
    });
    c.add(ps.add.text(W / 2, H - 46, 'ENTER / ESC: BACK', { fontFamily: FONT, fontSize: '9px', fill: '#88ccff' }).setOrigin(0.5));
    c.scroll = () => {};
    return c;
  }

  g.CATTIER_POLY = {
    VERSION: '4.32', state, tally, chart, callsign, kennelTag, wolfCallsign, pack, infall, spiral, panel, adoptAll,
    twins: { chartTwin, callsignTwin, kennelTagTwin, wolfCallsignTwin, packTwin, wellTwin },
  };
})(typeof window !== 'undefined' ? window : globalThis);
