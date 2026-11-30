// CattierEncore.js — Cat Blaster II v3.18 "Encore" layer (+ Encore II hooks).
// Additive only: main.js calls these hooks via optional chaining, so if this file
// is absent the v2.50 game runs exactly as before. Visuals use generated textures
// (CattierEncoreArt.js); sounds are synthesized (CattierEncoreAudio.js); hazards and
// the Catnip Bonus Run live in CattierEncoreStages.js; sectors 51-64 content lives in
// CattierEncoreII.js; achievements in CattierAchievements.js. Music is never altered.
(function (g) {
  const VERSION = '4.32';
  const ADD = 1;
  const AUD = () => g.CATTIER_ENCORE_AUDIO;
  const ART = () => g.CATTIER_ENCORE_ART;
  const STG = () => g.CATTIER_ENCORE_STAGES;
  const E2 = () => g.CATTIER_ENCORE_II;
  const ACH = () => g.CATTIER_ACH;
  const ach = (fn, ...a) => { try { const A = ACH(); if (A && A[fn]) A[fn](...a); } catch (e) { if (g.console) console.warn('[ach]', fn, e); } };
  const K = () => g.CATTIER_KERNEL || {};
  const FONT = "'Press Start 2P'";
  const FX_NAMES = ['CLASSIC', 'LITE', 'FULL'];

  const prefs = (function () {
    try {
      const o = JSON.parse(g.localStorage.getItem('cattierEncorePrefs') || '{}');
      return { fx: o.fx == null ? 2 : Math.max(0, Math.min(2, o.fx | 0)), amb: o.amb !== false };
    } catch (e) { return { fx: 2, amb: true }; }
  })();
  function savePrefs() { try { g.localStorage.setItem('cattierEncorePrefs', JSON.stringify(prefs)); } catch (e) {} }

  function sfx(name, scene, a, b) { try { const S = AUD() && AUD().SFX; if (S && S[name]) S[name](scene, a, b); } catch (e) {} }
  function dims(s) { return [s.sys.game.config.width, s.sys.game.config.height]; }
  const rand = (a, b) => a + Math.random() * (b - a);

  // ------------------------------------------------------------------ weather
  function weatherConfig(kind, W, H) {
    switch (kind) {
      case 'rain': return ['enc_drop', { x: { min: -40, max: W + 90 }, y: -30, speedY: { min: 650, max: 850 }, speedX: { min: -90, max: -60 }, lifespan: 1100, frequency: 16, quantity: 2, alpha: { min: 0.25, max: 0.55 }, scaleY: { min: 0.8, max: 1.4 }, rotate: 6 }, true];
      case 'snow': return ['enc_flake', { x: { min: -20, max: W + 20 }, y: -20, speedY: { min: 50, max: 130 }, speedX: { min: -35, max: 35 }, lifespan: 8000, frequency: 70, scale: { min: 0.3, max: 0.9 }, alpha: { min: 0.5, max: 0.9 }, rotate: { start: 0, end: 360 } }, true];
      case 'embers': return ['enc_spark', { x: { min: 0, max: W }, y: H + 10, speedY: { min: -170, max: -60 }, speedX: { min: -40, max: 40 }, lifespan: 5000, frequency: 70, scale: { start: 0.6, end: 0.1 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', tint: [0xffaa33, 0xff5500, 0xffdd66] }, true];
      case 'sand': return ['enc_spark', { x: -20, y: { min: 0, max: H }, speedX: { min: 260, max: 420 }, speedY: { min: 30, max: 80 }, lifespan: 3200, frequency: 22, scale: { min: 0.2, max: 0.45 }, alpha: { min: 0.25, max: 0.55 }, tint: 0xe0c890 }, true];
      case 'motes': return ['enc_glow', { x: { min: 0, max: W }, y: { min: 0, max: H }, speedY: { min: 10, max: 50 }, speedX: { min: -15, max: 15 }, lifespan: 5000, frequency: 160, scale: { start: 0.05, end: 0.22 }, alpha: { start: 0.8, end: 0 }, blendMode: 'ADD', tint: [0x00ffff, 0xff00ff, 0x66ff99] }, true];
      case 'stars': return ['enc_spark', { x: { min: 0, max: W }, y: -10, speedY: { min: 140, max: 260 }, lifespan: 4500, frequency: 45, scale: { min: 0.15, max: 0.45 }, alpha: { min: 0.4, max: 0.9 }, blendMode: 'ADD', tint: [0xffffff, 0xbbddff, 0xffccff] }, true];
      case 'fireflies': return ['enc_glow', { x: { min: 0, max: W }, y: { min: 60, max: H }, speedY: { min: -25, max: 25 }, speedX: { min: -25, max: 25 }, lifespan: 4000, frequency: 220, scale: { min: 0.06, max: 0.14 }, alpha: { start: 0.95, end: 0 }, blendMode: 'ADD', tint: 0xccff66 }, true];
      case 'bubbles': return ['enc_ring', { x: { min: 0, max: W }, y: H + 20, speedY: { min: -130, max: -60 }, speedX: { min: -15, max: 15 }, lifespan: 6000, frequency: 180, scale: { min: 0.06, max: 0.16 }, alpha: { start: 0.5, end: 0.1 } }, true];
      case 'fog': return ['enc_cloud', { x: { min: -60, max: W + 60 }, y: -150, speedY: { min: 50, max: 90 }, lifespan: 12000, frequency: 1300, scale: { min: 3, max: 5 }, alpha: 0.13, rotate: { min: 0, max: 360 } }, true];
      case 'leaves': return ['enc_leaf', { x: { min: 0, max: W }, y: -10, speedY: { min: 70, max: 150 }, speedX: { min: -70, max: 40 }, rotate: { start: 0, end: 540 }, lifespan: 6500, frequency: 200, tint: [0x6b8e23, 0xd2691e, 0xdaa520, 0x8fbc8f] }, true];
      default: return null;
    }
  }

  function setWeather(scene, kind) {
    const st = scene._enc; if (!st) return;
    if (st.weather) {
      const old = st.weather; old.stop();
      scene.time.delayedCall(9000, () => { try { old.destroy(); } catch (e) {} });
      st.weather = null;
    }
    st.weatherKind = kind;
    if (prefs.fx < 1) return;
    const [W, H] = dims(scene);
    const wc = weatherConfig(kind, W, H);
    if (!wc) return;
    st.weather = scene.add.particles(0, 0, wc[0], wc[1]).setDepth(50);
    if (wc[2]) { try { st.weather.fastForward(4000); } catch (e) {} }
  }

  // --------------------------------------------------------------- attach
  function attach(scene) {
    if (!scene || !scene.add || !ART()) return;
    ART().ensureTextures(scene);
    const [W, H] = dims(scene);
    const now = scene.time.now;
    const st = scene._enc = {
      kills: 0, sectorKills: 0, sectorT0: now, combo: 0, bestCombo: 0, sectorBestCombo: 0, lastKill: 0,
      weather: null, weatherKind: 'none', hazards: [], hazardNext: 0, hazardGrace: 0, bonus: null,
      nextLightning: 0, profile: null, biome: null, lastT: now,
    };
    st.sparks = scene.add.particles(0, 0, 'enc_spark', { emitting: false, speed: { min: 120, max: 420 }, angle: { min: 0, max: 360 }, lifespan: { min: 250, max: 650 }, scale: { start: 0.8, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', tint: [0xffffff, 0xffe066, 0xff9933, 0xff5522] }).setDepth(62);
    st.smoke = scene.add.particles(0, 0, 'enc_smoke', { emitting: false, speed: { min: 15, max: 70 }, angle: { min: 0, max: 360 }, lifespan: { min: 900, max: 1500 }, scale: { start: 0.35, end: 1.3 }, alpha: { start: 0.45, end: 0 }, rotate: { min: 0, max: 360 }, tint: 0x3a3a3a }).setDepth(58);
    st.shards = scene.add.particles(0, 0, 'enc_shard', { emitting: false, speed: { min: 160, max: 520 }, angle: { min: 0, max: 360 }, lifespan: { min: 700, max: 1300 }, rotate: { start: 0, end: 720 }, alpha: { start: 1, end: 0 }, tint: [0xcccccc, 0x888888, 0xffcc88] }).setDepth(61);
    st.trail = scene.add.particles(0, 0, 'enc_spark', { speedY: { min: 120, max: 220 }, speedX: { min: -20, max: 20 }, lifespan: 260, frequency: 28, scale: { start: 0.7, end: 0 }, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD', tint: [0x66ccff, 0xffaa33, 0xffffff] }).setDepth(0.9);
    if (scene.player) st.trail.startFollow(scene.player, 0, 42);
    st.glow = scene.add.image(0, -100, 'enc_glow').setBlendMode(ADD).setTint(0x66ccff).setDepth(0.95).setAlpha(0.7);
    st.cloudShadows = scene.add.particles(0, 0, 'enc_cloud', { x: { min: -60, max: W + 60 }, y: -220, speedY: { min: 80, max: 120 }, lifespan: 12000, frequency: 2600, scale: { min: 2.4, max: 4.2 }, alpha: 0.2, tint: 0x000000, rotate: { min: 0, max: 360 } }).setDepth(-1.2);
    st.highClouds = scene.add.particles(0, 0, 'enc_cloud', { x: { min: -60, max: W + 60 }, y: -240, speedY: { min: 220, max: 300 }, lifespan: 5000, frequency: 4200, scale: { min: 2.5, max: 4 }, alpha: 0.12, rotate: { min: 0, max: 360 } }).setDepth(56);
    try { st.cloudShadows.fastForward(9000); st.highClouds.fastForward(4000); } catch (e) {}
    st.night = scene.add.rectangle(W / 2, H / 2, W, H, 0x000022, 1).setAlpha(0).setDepth(-0.5);
    st.vignette = scene.add.image(W / 2, H / 2, 'enc_vignette').setDepth(92);
    st.flash = scene.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 1).setAlpha(0).setDepth(95);
    const kb = scene.input && scene.input.keyboard;
    if (kb) {
      kb.on('keydown-P', () => openPause(scene));
      kb.on('keydown-G', () => { if (!blocked(scene)) cycleFx(scene); });
      kb.on('keydown-N', () => { if (!blocked(scene)) toggleAmbience(scene); });
    }
    scene.events.once('shutdown', () => detach(scene));
    applyFx(scene);
    if (E2()) { try { E2().attach(scene); } catch (e) { if (g.console) console.warn('[encore2] attach', e); } }
    ach('attach', scene);
    if (g.CATTIER_PAD) g.CATTIER_PAD.bind(scene);
    const pend = scene._encPendingSector; scene._encPendingSector = null;
    if (pend) onSector(scene, pend.b, pend.wave);
  }

  function detach(scene) {
    try { AUD() && AUD().stopAmbience(scene, 0.2); } catch (e) {}
    scene._enc = null;
    scene.encoreBonusActive = false;
  }

  const blocked = (scene) => !scene._enc || scene.gameOver || !!scene.commandReferenceScreen;

  function applyFx(scene) {
    const st = scene._enc; if (!st) return;
    const f = prefs.fx;
    st.trail.setVisible(f >= 1); st.trail.emitting = f >= 1;
    st.glow.setVisible(f >= 1);
    st.vignette.setVisible(f >= 1);
    st.cloudShadows.setVisible(f >= 2); st.cloudShadows.emitting = f >= 2;
    st.highClouds.setVisible(f >= 2); st.highClouds.emitting = f >= 2;
    if (f < 1) st.night.setAlpha(0); else if (st.profile) st.night.setAlpha(st.profile.night ? 0.3 : 0);
    setWeather(scene, st.weatherKind);
    const boss = scene.boss;
    if (boss && boss.preFX && f < 2 && boss._encGlow) { try { boss.preFX.remove(boss._encGlow); } catch (e) {} boss._encGlow = null; }
  }

  function toast(scene, msg, color) {
    const [W] = dims(scene);
    const t = scene.add.text(W / 2, 190, msg, { fontFamily: FONT, fontSize: '14px', fill: color || '#00ffcc', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(210);
    scene.tweens.add({ targets: t, alpha: 0, y: 170, delay: 900, duration: 500, onComplete: () => t.destroy() });
  }

  function cycleFx(scene) {
    prefs.fx = (prefs.fx + 2) % 3; savePrefs(); applyFx(scene);
    sfx('blip', scene, true);
    toast(scene, 'FX: ' + FX_NAMES[prefs.fx]);
  }

  function toggleAmbience(scene) {
    prefs.amb = !prefs.amb; savePrefs();
    const st = scene._enc;
    if (prefs.amb && st && st.profile) AUD().startAmbience(scene, st.profile.amb); else AUD().stopAmbience(scene, 0.4);
    sfx('blip', scene, prefs.amb);
    toast(scene, 'AMBIENCE: ' + (prefs.amb ? 'ON' : 'OFF'));
  }

  // --------------------------------------------------------------- sectors
  const HAZARD_NAMES = ['', 'LASER SWEEPS', 'METEOR SHOWERS', 'HAIRBALL MINES', 'SPRINKLER SWEEPS', 'VACUUM VORTEX', 'CUCUMBER SCARES', 'FETCH BALL RICOCHETS', 'BARK RINGS', 'DOG STAR FLARES', 'HOWL WAVES', 'LUNAR ECLIPSE', 'PACK CHARGES', 'GRAVITY WELLS', 'EVENT HORIZON', 'SPAGHETTI STREAMS'];

  function onSector(scene, b, wave) {
    if (!scene._enc) { scene._encPendingSector = { b, wave }; return; }
    const st = scene._enc;
    st.biome = b; st.profile = ART().profileFor(b);
    st.sectorKills = 0; st.sectorBestCombo = 0; st.sectorT0 = scene.time.now;
    st.hazardNext = scene.time.now + 3500;
    st.nextLightning = st.profile.lightning ? scene.time.now + rand(2500, 6000) : 0;
    setWeather(scene, st.profile.weather);
    scene.tweens.add({ targets: st.night, alpha: prefs.fx >= 1 && st.profile.night ? 0.3 : 0, duration: 1200 });
    if (prefs.amb) AUD().startAmbience(scene, st.profile.amb); else AUD().stopAmbience(scene, 0.3);
    if (b.encore) {
      const [W] = dims(scene);
      const sub = scene.add.text(W / 2, 128, (b.index > 92 ? 'ENCORE V POUND SINGULARITY - ' : b.index > 78 ? 'ENCORE IV WOLF MOON - ' : b.index > 64 ? 'ENCORE III DOG STAR - ' : b.index > 50 ? 'ENCORE II FRONTIER - ' : 'ENCORE FRONTIER - ') + (HAZARD_NAMES[b.hazard] || 'HOLD THE LINE'), { fontFamily: FONT, fontSize: '9px', fill: '#ff88cc', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(180).setAlpha(0);
      scene.tweens.add({ targets: sub, alpha: 1, duration: 450, yoyo: true, hold: 1800, delay: 250, onComplete: () => sub.destroy() });
    }
    if (E2()) { try { E2().onSector(scene, b); } catch (e) {} }
    ach('onSector', scene, b);
  }

  function onSectorClear(scene, cleared) {
    const st = scene._enc; if (!st || scene.gameOver) return;
    const [W, H] = dims(scene);
    sfx('fanfare', scene);
    scene.time.delayedCall(750, () => sfx('meow', scene, 1.15));
    const secs = Math.max(0, Math.round((scene.time.now - st.sectorT0) / 1000));
    const mmss = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
    const c = scene.add.container(W / 2, H * 0.4).setDepth(205).setScale(0.6).setAlpha(0);
    const bg = scene.add.rectangle(0, 0, 560, 96, 0x000000, 0.62).setStrokeStyle(3, 0xffd700);
    const t1 = scene.add.text(0, -18, 'SECTOR ' + cleared + ' SECURED!', { fontFamily: FONT, fontSize: '18px', fill: '#ffd700', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    const t2 = scene.add.text(0, 18, 'KILLS ' + st.sectorKills + '   TIME ' + mmss + '   BEST COMBO x' + st.sectorBestCombo, { fontFamily: FONT, fontSize: '10px', fill: '#ffffff' }).setOrigin(0.5);
    c.add([bg, t1, t2]);
    scene.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 350, ease: 'Back.easeOut', yoyo: true, hold: 2000, onComplete: () => c.destroy() });
    ach('onSectorClear', scene, cleared, st.biome);
    const kern = K();
    const due = kern.bonus_run_due ? kern.bonus_run_due(cleared) : (cleared > 0 && cleared % 5 === 0 && cleared < 50 ? 1 : 0);
    if (due && STG()) scene.time.delayedCall(2800, () => { if (scene._enc && !scene.gameOver) STG().startBonus(scene); });
  }

  // ------------------------------------------------------------- effects
  function burst(scene, x, y, mag) {
    const st = scene._enc; if (!st) return;
    const m = Math.max(0.1, Math.min(1.5, mag));
    st.sparks.explode(Math.round(8 + m * 22), x, y);
    if (prefs.fx >= 1) st.smoke.explode(Math.round(2 + m * 6), x, y);
    if (m > 0.5) st.shards.explode(Math.round(m * 12), x, y);
    const ring = scene.add.image(x, y, 'enc_ring').setDepth(60).setBlendMode(ADD).setScale(0.1).setAlpha(0.9).setTint(0xffcc66);
    scene.tweens.add({ targets: ring, scale: 0.5 + m * 1.3, alpha: 0, duration: 320 + m * 300, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    const fl = scene.add.image(x, y, 'enc_glow').setDepth(61).setBlendMode(ADD).setScale(0.6 + m * 1.2).setAlpha(0.95).setTint(0xfff0c0);
    scene.tweens.add({ targets: fl, scale: fl.scale * 1.6, alpha: 0, duration: 260, onComplete: () => fl.destroy() });
    if (m >= 0.45) scene.cameras.main.shake(90 + m * 180, 0.002 + m * 0.005);
  }

  function sparkle(scene, x, y, tint) {
    const st = scene._enc; if (!st) return;
    st.sparks.explode(10, x, y);
    const ring = scene.add.image(x, y, 'enc_ring').setDepth(60).setBlendMode(ADD).setScale(0.1).setTint(tint || 0x88ffcc);
    scene.tweens.add({ targets: ring, scale: 0.7, alpha: 0, duration: 380, onComplete: () => ring.destroy() });
  }

  function flash(scene, color, alpha, ms) {
    const st = scene._enc; if (!st) return;
    st.flash.setFillStyle(color, 1).setAlpha(alpha);
    scene.tweens.killTweensOf(st.flash);
    scene.tweens.add({ targets: st.flash, alpha: 0, duration: ms || 300 });
  }

  function onHit(scene, e) {
    if (!scene._enc || !e) return;
    scene._enc.sparks.explode(3, e.x, e.y);
    sfx('tick', scene);
  }

  function onKill(scene, e, score) {
    const st = scene._enc; if (!st || !e) return;
    const s = Math.max(10, score || 10);
    const mag = Math.max(0.15, Math.min(1, (Math.log10(s) - 1) / 3));
    burst(scene, e.x, e.y, mag);
    sfx('thump', scene, mag);
    const now = scene.time.now;
    st.combo = now - st.lastKill < 1600 ? st.combo + 1 : 1;
    st.lastKill = now; st.kills++; st.sectorKills++;
    st.bestCombo = Math.max(st.bestCombo, st.combo);
    st.sectorBestCombo = Math.max(st.sectorBestCombo, st.combo);
    ach('onKill', scene, e, st.combo, st.kills);
    if (st.combo >= 3) {
      const kern = K();
      const bonus = kern.combo_bonus ? kern.combo_bonus(st.combo, scene.wave) : Math.min(st.combo, 20) * Math.min(st.combo, 20) * 5 * Math.max(1, scene.wave);
      scene.score += bonus;
      if (scene.updateHighScoreText) scene.updateHighScoreText();
      showCombo(scene, st.combo, bonus);
      sfx('chime', scene, st.combo);
    }
  }

  function showCombo(scene, n, bonus) {
    const st = scene._enc; const [W] = dims(scene);
    if (!st.comboText || !st.comboText.active) {
      st.comboText = scene.add.text(W / 2, 160, '', { fontFamily: FONT, fontSize: '14px', fill: '#ffffff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(200);
    }
    const hue = (n * 37) % 360;
    st.comboText.setText('COMBO x' + n + '  +' + bonus).setColor('hsl(' + hue + ',100%,65%)').setAlpha(1).setScale(1.5);
    scene.tweens.killTweensOf(st.comboText);
    scene.tweens.add({ targets: st.comboText, scale: 1, duration: 180, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: st.comboText, alpha: 0, delay: 1300, duration: 400 });
  }

  function onPlayerHit(scene) {
    const st = scene._enc; if (!st) return;
    st.combo = 0;
    ach('onPlayerHit', scene);
    flash(scene, 0xff0022, 0.32, 350);
    scene.cameras.main.shake(200, 0.008);
    sfx('hiss', scene);
  }

  function onPowerUp(scene, type) {
    const p = scene.player; if (!scene._enc || !p) return;
    const tint = { W: 0x66ff66, H: 0xff66ff, O: 0x66ccff, S: 0xffdd44 }[type] || 0xffffff;
    sparkle(scene, p.x, p.y, tint);
    sfx('powerUp', scene, type);
    ach('onPowerUp', scene, type);
  }

  function onExtend(scene) {
    if (!scene._enc) return;
    ach('unlock', 'ACH_EXTEND');
    sfx('meow', scene, 1.0);
    scene.time.delayedCall(330, () => sfx('meow', scene, 1.3));
    flash(scene, 0x7fffd4, 0.25, 500);
  }

  function onBossSpawn(scene) {
    const st = scene._enc; if (!st) return;
    ach('onBossSpawn', scene);
    sfx('klaxon', scene);
    st.flash.setFillStyle(0xff0000, 1).setAlpha(0);
    scene.tweens.killTweensOf(st.flash);
    scene.tweens.add({ targets: st.flash, alpha: 0.18, duration: 200, yoyo: true, repeat: 2 });
    const boss = scene.boss;
    if (prefs.fx >= 2 && boss && boss.preFX && !boss._encGlow) {
      try { boss._encGlow = boss.preFX.addGlow(scene.isDogShipWave ? 0x66ff66 : 0xff3355, 4, 0, false, 0.1, 12); } catch (e) {}
    }
  }

  function onBossKill(scene, x, y) {
    const st = scene._enc; if (!st) return;
    ach('onBossKill', scene);
    for (let i = 0; i < 6; i++) {
      scene.time.delayedCall(i * 130, () => { burst(scene, x + rand(-70, 70), y + rand(-50, 50), 0.9); sfx('thump', scene, 1.2); });
    }
    st.shards.explode(40, x, y);
    flash(scene, 0xffffff, 0.7, 700);
    scene.cameras.main.shake(700, 0.012);
  }

  function onIntBossKill(scene, x, y, ib) {
    if (!scene._enc) return;
    ach('onIntBossKill', scene, ib);
    burst(scene, x, y, 1.1);
    scene.time.delayedCall(150, () => burst(scene, x + rand(-30, 30), y + rand(-20, 20), 0.7));
    sfx('thump', scene, 1.1);
  }

  function onGroundKill(scene, gt) { if (scene._enc) ach('onGroundKill', scene, gt); }
  function onGameOver(scene, won) { ach('onGameOver', scene, won); }

  // ------------------------------------------------------------- tick
  function tick(scene, t) {
    const st = scene._enc; if (!st) return;
    const p = scene.player;
    if (p && st.glow.visible) st.glow.setPosition(p.x, p.y + 44).setScale(0.55 + Math.random() * 0.15).setAlpha(0.55 + Math.random() * 0.25);
    if (st.nextLightning && t >= st.nextLightning && prefs.fx >= 1) {
      st.nextLightning = t + rand(4000, 9000);
      flash(scene, 0xeef4ff, 0.55, 180);
      scene.time.delayedCall(230, () => flash(scene, 0xeef4ff, 0.35, 420));
      sfx('thunder', scene);
    }
    if (!blocked(scene) && STG()) STG().tick(scene, t);
    if (!blocked(scene) && E2()) E2().tick(scene, t);
    st.lastT = t;
  }

  // ------------------------------------------------------------- pause
  function makePauseClass(Base) {
    return class EncorePause extends Base {
      constructor() { super({ key: 'EncorePause' }); }
      create(data) {
        const gs = this.scene.get(data.from);
        const W = this.sys.game.config.width, H = this.sys.game.config.height;
        this.add.rectangle(W / 2, H / 2, W, H, 0x000010, 0.66);
        this.add.text(W / 2, 140, 'PAUSED', { fontFamily: FONT, fontSize: '44px', fill: '#ffd700', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5);
        const label = (i) => [
          'RESUME',
          'FX: ' + FX_NAMES[prefs.fx],
          'AMBIENCE: ' + (prefs.amb ? 'ON' : 'OFF'),
          'ACHIEVEMENTS' + (ACH() ? ' ' + ACH().count() + '/' + ACH().total() : ''),
          'HOW THIS WAS MADE',
          'QUIT TO TITLE',
        ][i];
        const N = 6;
        this.sel = 0;
        this.rows = [0, 1, 2, 3, 4, 5].map((i) => this.add.text(W / 2, 240 + i * 46, label(i), { fontFamily: FONT, fontSize: '18px', fill: '#fff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5));
        this.add.text(W / 2, H - 60, 'UP/DOWN + ENTER    P or ESC: RESUME', { fontFamily: FONT, fontSize: '10px', fill: '#88ccff' }).setOrigin(0.5);
        const render = () => this.rows.forEach((r, i) => r.setText((i === this.sel ? '> ' : '  ') + label(i) + (i === this.sel ? ' <' : '  ')).setColor(i === this.sel ? '#00ff88' : '#ffffff'));
        render();
        const resume = () => {
          if (this.achPanel) { this.achPanel.destroy(); this.achPanel = null; return; }
          this.sound.resumeAll();
          if (gs && gs._enc && prefs.amb) AUD().duckAmbience(gs, false);
          this.scene.resume(data.from);
          if (gs && gs.input && gs.input.keyboard) gs.input.keyboard.resetKeys();
          this.scene.stop();
        };
        const kb = this.input.keyboard;
        kb.on('keydown-UP', () => { if (this.achPanel) return this.achPanel.scroll(-1); this.sel = (this.sel + N - 1) % N; render(); sfx('blip', gs); });
        kb.on('keydown-DOWN', () => { if (this.achPanel) return this.achPanel.scroll(1); this.sel = (this.sel + 1) % N; render(); sfx('blip', gs); });
        kb.on('keydown-P', resume);
        kb.on('keydown-ESC', resume);
        kb.on('keydown-ENTER', () => {
          sfx('blip', gs, true);
          if (this.achPanel) { this.achPanel.destroy(); this.achPanel = null; return; }
          if (this.sel === 0) resume();
          else if (this.sel === 1) { prefs.fx = (prefs.fx + 2) % 3; savePrefs(); if (gs) applyFx(gs); render(); }
          else if (this.sel === 2) { prefs.amb = !prefs.amb; savePrefs(); if (gs && !prefs.amb) AUD().stopAmbience(gs, 0.1); else if (gs && gs._enc && gs._enc.profile) { AUD().startAmbience(gs, gs._enc.profile.amb); AUD().duckAmbience(gs, true); } render(); }
          else if (this.sel === 3) { if (ACH()) this.achPanel = ACH().panel(this); }
          else if (this.sel === 4) { if (g.CATTIER_POLY) this.achPanel = g.CATTIER_POLY.panel(this); }
          else {
            this.sound.stopAll();
            if (gs) AUD().stopAmbience(gs, 0.1);
            this.scene.stop(data.from);
            this.scene.start('SplashScreen');
          }
        });
      }
    };
  }

  function openPause(scene) {
    if (blocked(scene) || scene.isEnteringInitials) return;
    const mgr = scene.sys.game.scene;
    if (!mgr.getScene('EncorePause')) mgr.add('EncorePause', makePauseClass(Object.getPrototypeOf(scene.constructor)), false);
    if (scene.scene.isActive('EncorePause')) return;
    scene.sound.pauseAll();
    AUD().duckAmbience(scene, true);
    sfx('blip', scene, true);
    scene.scene.launch('EncorePause', { from: scene.sys.settings.key });
    scene.scene.pause();
  }

  // ------------------------------------------------------------- splash
  function attachSplash(scene) {
    if (!scene || !ART()) return;
    try {
      ART().ensureTextures(scene);
      const [W, H] = dims(scene);
      scene.add.particles(0, 0, 'enc_spark', { x: { min: 0, max: W }, y: { min: 0, max: H }, lifespan: 1400, frequency: 110, scale: { start: 0.9, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', tint: [0xffffff, 0xffee88, 0xff88ff, 0x88ffff] }).setDepth(5);
      const shadows = scene.add.particles(0, 0, 'enc_cloud', { x: { min: -60, max: W + 60 }, y: -220, speedY: { min: 60, max: 90 }, lifespan: 14000, frequency: 3000, scale: { min: 2.4, max: 4 }, alpha: 0.18, tint: 0x000000 }).setDepth(-1);
      try { shadows.fastForward(10000); } catch (e) {}
      scene.add.image(W / 2, H / 2, 'enc_vignette').setDepth(90);
      scene.add.rectangle(W / 2, 12, W, 22, 0x000000, 0.55).setDepth(150);
      const msg = 'NEW IN v' + VERSION + ' ENCORE V  --  THE POUND SINGULARITY: 14 NEW SECTORS 93-106  --  10 NEW VOID CRAFT, 5 NAMED BOSSES, 6 NEW GROUND TARGETS  --  GRAVITY WELLS, EVENT HORIZON, SPAGHETTI STREAMS  --  GRAVITY + INFALL SPIRALS IN HAND-WRITTEN WEBASSEMBLY  --  ENCORE IV: WOLF PACKS FLOWN BY GO  --  72 ACHIEVEMENTS  --  WOLF CALLSIGNS  --  PAUSE: HOW THIS WAS MADE  --  GAMEPAD SUPPORT  --  P: PAUSE   G: FX LEVEL   N: AMBIENCE  --';
      const tk = scene.add.text(W + 10, 12, msg, { fontFamily: FONT, fontSize: '10px', fill: '#ffd700' }).setOrigin(0, 0.5).setDepth(151);
      scene.tweens.add({ targets: tk, x: -tk.width - 10, duration: (tk.width + W) * 11, repeat: -1 });
      scene.input.keyboard.once('keydown-ENTER', () => { sfx('meow', scene, 1.1); });
    } catch (e) { if (g.console) console.warn('[encore] splash', e); }
  }

  g.CATTIER_ENCORE = {
    VERSION, prefs, attach, detach, tick, onSector, onSectorClear, onHit, onKill, onPlayerHit,
    onPowerUp, onExtend, onBossSpawn, onBossKill, onIntBossKill, onGroundKill, onGameOver, burst, sparkle, flash, toast,
    openPause, attachSplash, cycleFx, toggleAmbience,
    ensureTerrain: (scene, b) => ART() && ART().ensureTerrain(scene, b),
    sfx,
  };
})(typeof window !== 'undefined' ? window : globalThis);
