// CattierEncoreStages.js — Cat Blaster II v2.84 "Encore" stage content.
// Sector hazards for the Encore frontier (33-50) and the Catnip Bonus Run that
// follows every 5th sector cleared. All damage goes through the game's own
// loseLife(), so shields, invulnerability (I) and extend rules are respected.
(function (g) {
  const ENC = () => g.CATTIER_ENCORE;
  const K = () => g.CATTIER_KERNEL || {};
  const FONT = "'Press Start 2P'";
  const ADD = 1;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dims = (s) => [s.sys.game.config.width, s.sys.game.config.height];
  const sfx = (n, s, a) => { const E = ENC(); if (E) E.sfx(n, s, a); };
  const alive = (scene) => !!(scene._enc && scene.sys && scene.sys.isActive() && !scene.gameOver);

  function hazardHit(scene) {
    const st = scene._enc;
    if (!st || scene.invulnerable || scene.gameOver) return;
    const now = scene.time.now;
    if (now < st.hazardGrace) return;
    st.hazardGrace = now + 1400;
    try { scene.loseLife(scene.player, null); } catch (e) {}
  }

  function addScore(scene, pts, x, y) {
    scene.score += pts;
    if (scene.updateHighScoreText) scene.updateHighScoreText();
    if (x != null && scene.displayScore) { try { scene.displayScore(x, y, pts, { fontSize: '20px' }); } catch (e) {} }
  }

  // ---------------------------------------------------------------- hazards
  function laser(scene) {
    const [W, H] = dims(scene), p = scene.player;
    const horiz = Math.random() < 0.6;
    const pos = horiz ? clamp(p.y + rand(-60, 60), 150, H - 40) : clamp(p.x + rand(-80, 80), 30, W - 30);
    const cx = horiz ? W / 2 : pos, cy = horiz ? pos : H / 2;
    const tele = scene.add.rectangle(cx, cy, horiz ? W : 3, horiz ? 3 : H, 0xff2244, 0.6).setDepth(57);
    scene.tweens.add({ targets: tele, alpha: { from: 0.15, to: 0.75 }, duration: 110, yoyo: true, repeat: 4 });
    // the laser-pointer dot traces the line it is about to fire along
    const dot = scene.add.image(horiz ? 0 : pos, horiz ? pos : 0, 'enc_glow').setTint(0xff2244).setBlendMode(ADD).setScale(0.45).setDepth(58);
    scene.tweens.add({ targets: dot, x: horiz ? W : pos, y: horiz ? pos : H, duration: 1050, ease: 'Sine.easeInOut' });
    sfx('charge', scene);
    scene.time.delayedCall(1100, () => {
      tele.destroy(); dot.destroy();
      if (!alive(scene)) return;
      const beam = scene.add.rectangle(cx, cy, horiz ? W : 26, horiz ? 26 : H, 0xff3355, 0.8).setDepth(57).setBlendMode(ADD);
      const core = scene.add.rectangle(cx, cy, horiz ? W : 8, horiz ? 8 : H, 0xffffff, 0.95).setDepth(58);
      sfx('zap', scene);
      scene.cameras.main.shake(150, 0.004);
      const check = () => {
        const pp = scene.player; if (!alive(scene) || !pp || !pp.active) return;
        if ((horiz ? Math.abs(pp.y - pos) : Math.abs(pp.x - pos)) < 24) hazardHit(scene);
      };
      check(); scene.time.delayedCall(140, check); scene.time.delayedCall(280, check);
      scene.tweens.add({ targets: [beam, core], alpha: 0, duration: 380, delay: 120, onComplete: () => { beam.destroy(); core.destroy(); } });
    });
  }

  function meteor(scene, sector) {
    const [W, H] = dims(scene);
    const n = 1 + (sector >= 42 ? 1 : 0) + (sector >= 48 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      scene.time.delayedCall(i * 380, () => {
        if (!alive(scene)) return;
        const p = scene.player;
        const x = clamp(p.x + rand(-140, 140), 30, W - 30), y = clamp(p.y + rand(-100, 60), 150, H - 30);
        const shadow = scene.add.ellipse(x, y, 22, 14, 0x000000, 0.45).setDepth(0.8);
        const ring = scene.add.image(x, y, 'enc_ring').setTint(0xff6633).setScale(0.42).setAlpha(0.75).setDepth(57);
        scene.tweens.add({ targets: shadow, scale: 3.4, duration: 1000 });
        scene.tweens.add({ targets: ring, alpha: 0.2, duration: 160, yoyo: true, repeat: 3 });
        const rock = scene.add.image(x + 140, y - 440, 'enc_meteor').setDepth(59);
        const trail = scene.add.particles(0, 0, 'enc_spark', { speed: { min: 10, max: 40 }, lifespan: 380, frequency: 18, scale: { start: 1, end: 0 }, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD', tint: [0xffaa33, 0xff5500] }).setDepth(58);
        trail.startFollow(rock);
        sfx('whistle', scene);
        scene.tweens.add({
          targets: rock, x, y, angle: 360, duration: 1000, ease: 'Quad.easeIn',
          onComplete: () => {
            shadow.destroy(); ring.destroy(); rock.destroy(); trail.stop();
            scene.time.delayedCall(420, () => trail.destroy());
            if (!alive(scene)) return;
            ENC().burst(scene, x, y, 0.75);
            sfx('thump', scene, 0.9);
            const pp = scene.player;
            if (pp && Math.hypot(pp.x - x, pp.y - y) < 52) hazardHit(scene);
          },
        });
      });
    }
  }

  function mines(scene, sector) {
    const [W] = dims(scene), st = scene._enc;
    const n = 2 + (sector >= 45 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const x0 = rand(50, W - 50);
      const m = scene.add.image(x0, -30 - i * 60, 'enc_hairball').setDepth(55);
      m.setData('x0', x0); m.setData('vy', rand(60, 110)); m.setData('ph', rand(0, 6.28));
      st.hazards.push(m);
    }
    sfx('pop', scene);
  }

  function popMine(scene, m) {
    ENC().sparkle(scene, m.x, m.y, 0xff3355);
    sfx('pop', scene);
    m.destroy();
  }

  function tickMines(scene, t, dt) {
    const st = scene._enc;
    if (!st.hazards.length) return;
    const [, H] = dims(scene);
    const p = scene.player;
    const bullets = scene.bullets ? scene.bullets.getChildren() : [];
    st.hazards = st.hazards.filter((m) => {
      if (!m.active) return false;
      m.y += m.getData('vy') * dt;
      m.x = m.getData('x0') + Math.sin(t / 500 + m.getData('ph')) * 40;
      m.angle += 120 * dt;
      m.setScale(1 + Math.sin(t / 120) * 0.06);
      if (m.y > H + 40) { m.destroy(); return false; }
      for (let i = 0; i < bullets.length; i++) {
        const b = bullets[i];
        if (b.active && Math.abs(b.x - m.x) < 22 && Math.abs(b.y - m.y) < 22) {
          b.destroy();
          addScore(scene, 50 * Math.max(1, scene.wave), m.x, m.y);
          popMine(scene, m);
          return false;
        }
      }
      if (p && p.active && Math.hypot(p.x - m.x, p.y - m.y) < 28) {
        popMine(scene, m);
        hazardHit(scene);
        return false;
      }
      return true;
    });
  }

  // ------------------------------------------------------------- bonus run
  function startBonus(scene) {
    const st = scene._enc;
    if (!st || scene.gameOver || st.bonus) return;
    const [W] = dims(scene);
    scene.encoreBonusActive = true;
    st.hazards.forEach((m) => m.destroy()); st.hazards = [];
    const now = scene.time.now;
    st.bonus = { end: now + 20000, next: now + 900, treats: [], caught: 0, spawned: 0, streak: 0, points: 0 };
    const title = scene.add.text(W / 2, 250, 'CATNIP BONUS RUN!', { fontFamily: FONT, fontSize: '26px', fill: '#aaff66', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setDepth(205).setScale(0.3);
    const sub = scene.add.text(W / 2, 290, 'CATCH THE TREATS - NO ENEMIES!', { fontFamily: FONT, fontSize: '11px', fill: '#ffffff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(205).setAlpha(0);
    scene.tweens.add({ targets: title, scale: 1, duration: 400, ease: 'Back.easeOut', yoyo: true, hold: 1600, onComplete: () => title.destroy() });
    scene.tweens.add({ targets: sub, alpha: 1, duration: 300, yoyo: true, hold: 1800, onComplete: () => sub.destroy() });
    st.bonus.timer = scene.add.text(W / 2, 150, '', { fontFamily: FONT, fontSize: '14px', fill: '#aaff66', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(200);
    st.bonus.sky = scene.add.rectangle(W / 2, dims(scene)[1] / 2, W, dims(scene)[1], 0x550066, 1).setAlpha(0).setDepth(-0.4);
    scene.tweens.add({ targets: st.bonus.sky, alpha: 0.22, duration: 800 });
    sfx('jingle', scene);
    scene.time.delayedCall(700, () => sfx('meow', scene, 1.35));
  }

  function spawnTreat(scene, bo) {
    const [W] = dims(scene);
    const r = Math.random();
    const golden = r < 0.06, fish = !golden && r < 0.46;
    const img = scene.add.image(rand(40, W - 40), -20, golden || fish ? 'enc_fish' : 'enc_treat').setDepth(54).setAngle(golden || fish ? 90 : 0);
    if (golden) img.setTint(0xffd700).setScale(1.25);
    img.setData({ x0: img.x, vy: rand(150, 230), amp: rand(0, 70), ph: rand(0, 6.28), golden, spin: golden || fish ? 0 : rand(-200, 200) });
    bo.treats.push(img);
    bo.spawned++;
  }

  function tickBonus(scene, t, dt) {
    const st = scene._enc, bo = st.bonus;
    if (!bo) return;
    const [, H] = dims(scene);
    if (t < bo.end - 1500 && t >= bo.next) { bo.next = t + 280; spawnTreat(scene, bo); }
    bo.timer.setText('BONUS ' + Math.max(0, Math.ceil((bo.end - t) / 1000)) + '   TREATS ' + bo.caught + '/' + bo.spawned);
    const p = scene.player;
    bo.treats = bo.treats.filter((tr) => {
      if (!tr.active) return false;
      tr.y += tr.getData('vy') * dt;
      tr.x = tr.getData('x0') + Math.sin(t / 400 + tr.getData('ph')) * tr.getData('amp');
      tr.angle += tr.getData('spin') * dt;
      if (tr.y > H + 30) { bo.streak = 0; tr.destroy(); return false; }
      if (p && p.active && Math.hypot(p.x - tr.x, p.y - tr.y) < 36) {
        const golden = tr.getData('golden');
        const kern = K();
        const pts = kern.treat_score ? kern.treat_score(scene.wave, golden ? 1 : 0) : (100 + scene.wave * 20) * (golden ? 5 : 1);
        bo.caught++; bo.streak++; bo.points += pts;
        addScore(scene, pts, null);
        ENC().sparkle(scene, tr.x, tr.y, golden ? 0xffd700 : 0xaaff66);
        sfx('treat', scene, bo.streak);
        if (g.CATTIER_ACH) g.CATTIER_ACH.onTreat(scene);
        if (bo.streak > 0 && bo.streak % 10 === 0) ENC().toast(scene, 'PURRFECT STREAK x' + bo.streak, '#ffd700');
        tr.destroy();
        return false;
      }
      return true;
    });
    if (t >= bo.end && (bo.treats.length === 0 || t >= bo.end + 3000)) endBonus(scene, false);
  }

  function endBonus(scene, aborted) {
    const st = scene._enc, bo = st && st.bonus;
    if (!bo) return;
    bo.treats.forEach((tr) => tr.destroy());
    bo.timer.destroy();
    scene.tweens.add({ targets: bo.sky, alpha: 0, duration: 800, onComplete: () => bo.sky.destroy() });
    st.bonus = null;
    scene.encoreBonusActive = false;
    st.hazardNext = scene.time.now + 4000;
    if (aborted || scene.gameOver) return;
    const [W, H] = dims(scene);
    const perfect = bo.spawned > 0 && bo.caught >= bo.spawned;
    if (g.CATTIER_ACH) g.CATTIER_ACH.onBonusEnd(scene, perfect);
    const lines = ['BONUS RUN COMPLETE', 'TREATS ' + bo.caught + '/' + bo.spawned + '   +' + bo.points];
    if (perfect) {
      lines.push('PURRFECT! +1 LIFE');
      scene.lives++;
      if (scene.livesIcons) {
        scene.livesIcons.create(0, 0, 'hero-ship1').setOrigin(0.5, 0.2).setScale(0.2).setAngle(90).setDepth(100);
        if (scene.updateLivesIcons) scene.updateLivesIcons();
      }
    }
    const c = scene.add.container(W / 2, H * 0.42).setDepth(205).setAlpha(0);
    c.add(scene.add.rectangle(0, 0, 520, perfect ? 120 : 92, 0x000000, 0.62).setStrokeStyle(3, 0xaaff66));
    lines.forEach((l, i) => c.add(scene.add.text(0, (i - (lines.length - 1) / 2) * 30, l, { fontFamily: FONT, fontSize: i ? '11px' : '16px', fill: i === 2 ? '#ffd700' : (i ? '#ffffff' : '#aaff66'), stroke: '#000', strokeThickness: 3 }).setOrigin(0.5)));
    scene.tweens.add({ targets: c, alpha: 1, duration: 300, yoyo: true, hold: 2200, onComplete: () => c.destroy() });
    sfx('fanfare', scene);
    if (perfect) scene.time.delayedCall(600, () => sfx('meow', scene, 1.5));
  }

  // ---------------------------------------------------------------- tick
  function tick(scene, t) {
    const st = scene._enc; if (!st) return;
    const dt = Math.min(0.05, Math.max(0, (t - st.lastT) / 1000));
    tickMines(scene, t, dt);
    tickBonus(scene, t, dt);
    const b = st.biome;
    if (!b || !b.hazard || scene.encoreBonusActive || !scene.player) return;
    if (!st.hazardNext) st.hazardNext = t + 3500;
    if (t < st.hazardNext) return;
    const kern = K();
    const iv = kern.hazard_interval_ms ? kern.hazard_interval_ms(b.index) : Math.max(2400, 5600 - (b.index - 33) * 150);
    st.hazardNext = t + iv * rand(0.8, 1.2) * (scene.bossSpawned ? 1.6 : 1);
    if (b.hazard === 1) laser(scene);
    else if (b.hazard === 2) meteor(scene, b.index);
    else if (b.hazard === 3) mines(scene, b.index);
    else if (g.CATTIER_ENCORE_II) g.CATTIER_ENCORE_II.hazard(scene, b);
  }

  g.CATTIER_ENCORE_STAGES = { tick, startBonus, endBonus, hazardHit, laser, meteor, mines };
})(typeof window !== 'undefined' ? window : globalThis);
