// CattierAchievements.js — Getting Even Cattier! v4.32 achievements.
// 72 shmup achievements with stable Steam-style API names (ACH_*). Progress is
// kept in localStorage 'cattierAchievements' (mirrored to atomic save files by
// the desktop build). A Steam bridge is called only if the desktop preload has
// exposed one (window.dpsSteam) — inactive until a real AppID exists.
(function (g) {
  const FONT = "'Press Start 2P'";
  const KEY = 'cattierAchievements';
  const ENC = () => g.CATTIER_ENCORE;
  const LIST = [
    ['ACH_FIRST_BLOOD', 'FIRST SCRATCH', 'Destroy your first enemy.'],
    ['ACH_SECTOR_1', 'OUT OF THE LITTER BOX', 'Secure sector 1.'],
    ['ACH_SECTOR_10', 'TEN LIVES', 'Secure sector 10.'],
    ['ACH_SECTOR_32', 'THE ORIGINAL FRONT', 'Secure sector 32 and finish the legacy campaign.'],
    ['ACH_SECTOR_50', 'ENCORE!', 'Secure sector 50 and finish the Encore frontier.'],
    ['ACH_SECTOR_64', 'KENNEL CAPITAL FALLS', 'Secure sector 64 and finish Encore II.'],
    ['ACH_FIRST_BOSS', 'TOP CAT', 'Defeat a sector boss.'],
    ['ACH_BOSS_10', 'BOSS HUNTER', 'Defeat 10 sector bosses (lifetime).'],
    ['ACH_FIRST_MINIBOSS', 'MIDDLE MANAGEMENT', 'Defeat an intermediate boss.'],
    ['ACH_ALL_MINIBOSSES', 'HOUSEHOLD APPLIANCES', 'Defeat all 6 named Encore II minibosses.'],
    ['ACH_COMBO_10', 'CHAIN REACTION', 'Reach a x10 combo.'],
    ['ACH_COMBO_25', 'CAT-ASTROPHIC', 'Reach a x25 combo.'],
    ['ACH_KILLS_1K', 'THOUSAND-YARD STARE', 'Destroy 1,000 enemies (lifetime).'],
    ['ACH_KILLS_10K', 'APEX PREDATOR', 'Destroy 10,000 enemies (lifetime).'],
    ['ACH_SCORE_1M', 'MILLIONAIRE MOUSER', 'Score 1,000,000 points in one run.'],
    ['ACH_SCORE_10M', 'FAT CAT', 'Score 10,000,000 points in one run.'],
    ['ACH_NO_HIT_SECTOR', 'UNTOUCHABLE', 'Secure a sector without taking a hit.'],
    ['ACH_FLAWLESS_BOSS', 'NOT A SCRATCH', 'Defeat a sector boss without taking a hit during the fight.'],
    ['ACH_PERFECT_BONUS', 'CATNIP CONNOISSEUR', 'Catch every treat in a Catnip Bonus Run.'],
    ['ACH_TREATS_500', 'TREAT HOARDER', 'Catch 500 bonus-run treats (lifetime).'],
    ['ACH_POWER_W5', 'SPREAD YOUR WHISKERS', 'Collect 5 wide-shot power-ups in one run.'],
    ['ACH_POWER_O5', 'KITTEN SQUADRON', 'Collect 5 option power-ups in one run.'],
    ['ACH_POWER_H8', 'HEAT-SEEKING PAWS', 'Max out homing missiles.'],
    ['ACH_POWER_S3', 'NINE-LIVES INSURANCE', 'Collect 3 shields in one run.'],
    ['ACH_HAZARD_LASER', 'RED DOT REFLEXES', 'Secure a sector with laser sweeps.'],
    ['ACH_HAZARD_METEOR', 'SKY IS FALLING', 'Secure a sector with meteor showers.'],
    ['ACH_HAZARD_MINES', 'HAIRBALL DISPOSAL', 'Secure a sector with hairball mines.'],
    ['ACH_HAZARD_SPRINKLER', 'STAYING DRY', 'Secure a sector with sprinkler sweeps.'],
    ['ACH_HAZARD_VORTEX', 'NOT TODAY, VACUUM', 'Secure a sector with a vacuum vortex.'],
    ['ACH_HAZARD_CUCUMBER', 'COOL AS A CUCUMBER', 'Secure a sector with cucumber scares.'],
    ['ACH_GROUND_100', 'GROUND CONTROL', 'Destroy 100 ground targets (lifetime).'],
    ['ACH_LEGION_ALL', 'KNOW YOUR ENEMY', 'Destroy all 12 kinds of Encore II enemy craft.'],
    ['ACH_EXTEND', 'EXTRA LIFE', 'Earn an extend.'],
    ['ACH_GAME_OVER', 'CURIOSITY', 'See the game over screen.'],
    ['ACH_PAD_SECTOR', 'CONTROLLER CAT', 'Secure a sector using a gamepad.'],
    ['ACH_SECTOR_65', 'FOLLOW THE LEASH', 'Secure sector 65 and enter the Dog Star run.'],
    ['ACH_SECTOR_70', 'HALFWAY TO SIRIUS', 'Secure sector 70.'],
    ['ACH_SECTOR_78', 'THE DOG STAR', 'Secure sector 78 and finish Encore III.'],
    ['ACH_E3_LEGION', 'WHO LET THEM OUT', 'Destroy all 10 kinds of Encore III enemy craft.'],
    ['ACH_E3_BOSSES', 'BEST IN SHOW', 'Defeat all 5 named Encore III bosses.'],
    ['ACH_SIRIUS', 'SIRIUSLY', 'Defeat Sirius, the Dog Star.'],
    ['ACH_ACE_NAMED', 'NAME, RANK AND KIBBLE', 'Destroy a named Dog Star ace.'],
    ['ACH_BALLS_10', 'GOOD CATCH', 'Shoot down 10 fetch balls (lifetime).'],
    ['ACH_HAZARD_FETCH', 'NOT PLAYING FETCH', 'Secure a sector with fetch ball ricochets.'],
    ['ACH_HAZARD_BARK', 'ALL BARK', 'Secure a sector with bark rings.'],
    ['ACH_HAZARD_FLARE', 'SUNSCREEN', 'Secure a sector with Dog Star flares.'],
    ['ACH_NO_HIT_E3', 'TEFLON TABBY', 'Secure an Encore III sector without taking a hit.'],
    ['ACH_SECTOR_79', 'HOWL AT THE MOON', 'Secure sector 79 and enter the Wolf Moon run.'],
    ['ACH_SECTOR_85', 'WOLFSBANE', 'Secure sector 85.'],
    ['ACH_SECTOR_92', 'THE WOLF MOON', 'Secure sector 92 and finish Encore IV.'],
    ['ACH_E4_LEGION', 'PACK MENTALITY', 'Destroy all 10 kinds of Encore IV enemy craft.'],
    ['ACH_E4_BOSSES', 'LEADER OF THE PACK', 'Defeat all 5 named Encore IV bosses.'],
    ['ACH_FENRIR', 'UNCHAINED NO MORE', 'Defeat Fenrir, the Wolf Moon.'],
    ['ACH_WOLF_NAMED', 'KNOWN BY NAME', 'Destroy a named pack wolf.'],
    ['ACH_WOLVES_50', 'CRY WOLF', 'Destroy 50 pack-formation wolves (lifetime).'],
    ['ACH_HAZARD_HOWL', 'EARMUFFS', 'Secure a sector with howl waves.'],
    ['ACH_HAZARD_ECLIPSE', 'NIGHT VISION', 'Secure a sector with a lunar eclipse.'],
    ['ACH_HAZARD_CHARGE', 'STAMPEDE DODGER', 'Secure a sector with pack charges.'],
    ['ACH_NO_HIT_E4', 'SILVER BULLET', 'Secure an Encore IV sector without taking a hit.'],
    ['ACH_SECTOR_93', 'PAST THE EVENT HORIZON', 'Secure sector 93 and fall into the Pound Singularity run.'],
    ['ACH_SECTOR_99', 'DARK POUND', 'Secure sector 99.'],
    ['ACH_SECTOR_106', 'THE POUND SINGULARITY', 'Secure sector 106 and finish Encore V.'],
    ['ACH_E5_LEGION', 'STRAYS OF THE VOID', 'Destroy all 10 kinds of Encore V enemy craft.'],
    ['ACH_E5_BOSSES', 'POUND BREAKER', 'Defeat all 5 named Encore V bosses.'],
    ['ACH_SINGULARITY', 'NAKED SINGULARITY', 'Defeat the Pound Singularity.'],
    ['ACH_SPIRAL_50', 'DEATH SPIRAL', 'Destroy 50 infall-spiral strays (lifetime).'],
    ['ACH_HAZARD_WELL', 'ESCAPE VELOCITY', 'Secure a sector with gravity wells.'],
    ['ACH_HAZARD_HORIZON', 'MIND THE GAP', 'Secure a sector with event horizons.'],
    ['ACH_HAZARD_SPAGHETTI', 'AL DENTE', 'Secure a sector with spaghetti streams.'],
    ['ACH_NO_HIT_E5', 'HAWKING RADIATION', 'Secure an Encore V sector without taking a hit.'],
    ['ACH_DEBRIS_25', 'NOODLE SNIPER', 'Shoot 25 pieces of spaghetti debris (lifetime).'],
    ['ACH_META', 'GETTING EVEN CATTIER', 'Unlock every other achievement.'],
  ].map(([id, name, desc]) => ({ id, name, desc }));
  const BY_ID = {}; LIST.forEach((a) => { BY_ID[a.id] = a; });

  const data = (function () {
    try {
      const o = JSON.parse(g.localStorage.getItem(KEY) || '{}');
      return { unlocked: o.unlocked || {}, stats: Object.assign({ kills: 0, treats: 0, ground: 0, bosses: 0, legion: [], minis: [], legion3: [], bosses3: [], balls: 0, legion4: [], bosses4: [], wolves: 0, legion5: [], bosses5: [], spirals: 0, debris: 0 }, o.stats || {}) };
    } catch (e) { return { unlocked: {}, stats: { kills: 0, treats: 0, ground: 0, bosses: 0, legion: [], minis: [], legion3: [], bosses3: [], balls: 0, legion4: [], bosses4: [], wolves: 0, legion5: [], bosses5: [], spirals: 0, debris: 0 } }; }
  })();
  let dirty = false, saveAt = 0;
  function save(now) { try { g.localStorage.setItem(KEY, JSON.stringify(data)); dirty = false; } catch (e) {} }
  function touch() { dirty = true; const n = Date.now(); if (n - saveAt > 3000) { saveAt = n; save(); } }

  let scene = null, run = null, queue = [], showing = false;
  const count = () => Object.keys(data.unlocked).filter((k) => BY_ID[k]).length;
  const total = () => LIST.length;
  const has = (id) => !!data.unlocked[id];

  function unlock(id) {
    if (!BY_ID[id] || data.unlocked[id]) return false;
    data.unlocked[id] = Date.now(); save();
    try { if (g.dpsSteam && g.dpsSteam.setAchievement) g.dpsSteam.setAchievement(id); } catch (e) {}
    queue.push(BY_ID[id]); pump();
    if (id !== 'ACH_META' && count() === total() - 1) unlock('ACH_META');
    return true;
  }
  function pump() {
    if (showing || !queue.length || !scene || !scene.sys || !scene.sys.isActive()) return;
    const a = queue.shift(); showing = true;
    const W = scene.sys.game.config.width;
    const c = scene.add.container(W - 12, 64).setDepth(230);
    const bg = scene.add.rectangle(0, 0, 330, 58, 0x101828, 0.92).setOrigin(1, 0.5).setStrokeStyle(2, 0xffd700);
    const icon = scene.add.text(-306, 0, '\u2605', { fontFamily: 'Arial', fontSize: '30px', fill: '#ffd700' }).setOrigin(0.5);
    const t1 = scene.add.text(-284, -12, 'ACHIEVEMENT UNLOCKED', { fontFamily: FONT, fontSize: '8px', fill: '#88ccff' }).setOrigin(0, 0.5);
    const t2 = scene.add.text(-284, 8, a.name, { fontFamily: FONT, fontSize: '10px', fill: '#ffffff' }).setOrigin(0, 0.5);
    c.add([bg, icon, t1, t2]); c.x = W + 340;
    try { const E = ENC(); if (E && E.sfx) E.sfx('achieve', scene); } catch (e) {}
    scene.tweens.add({ targets: c, x: W - 12, duration: 320, ease: 'Back.easeOut', yoyo: true, hold: 2600, onComplete: () => { c.destroy(); showing = false; pump(); } });
  }

  // ---------------------------------------------------------------- hooks
  function attach(s) {
    scene = s; showing = false;
    run = { sectorHit: false, bossHit: false, pow: { W: 0, O: 0, H: 0, S: 0 }, pad: false };
    if (s && s.events) s.events.once('shutdown', () => { if (dirty) save(); if (scene === s) scene = null; });
    pump();
  }
  function checkScore(s) { const sc = s && s.score || 0; if (sc >= 1e6) unlock('ACH_SCORE_1M'); if (sc >= 1e7) unlock('ACH_SCORE_10M'); }
  function onKill(s, e, combo) {
    const st = data.stats; st.kills++; touch();
    unlock('ACH_FIRST_BLOOD');
    if (combo >= 10) unlock('ACH_COMBO_10');
    if (combo >= 25) unlock('ACH_COMBO_25');
    if (st.kills >= 1000) unlock('ACH_KILLS_1K');
    if (st.kills >= 10000) unlock('ACH_KILLS_10K');
    const t = e && e.getData && e.getData('cgxType');
    if (t && st.legion.indexOf(t) < 0) { st.legion.push(t); save(); if (st.legion.length >= 12) unlock('ACH_LEGION_ALL'); }
    const t3 = e && e.getData && e.getData('cg3Type');
    if (t3 && st.legion3.indexOf(t3) < 0) { st.legion3.push(t3); save(); if (st.legion3.length >= 10) unlock('ACH_E3_LEGION'); }
    if (e && e.getData && e.getData('cg3Callsign')) unlock('ACH_ACE_NAMED');
    const t4 = e && e.getData && e.getData('cg4Type');
    if (t4) { st.legion4 = st.legion4 || []; if (st.legion4.indexOf(t4) < 0) { st.legion4.push(t4); save(); if (st.legion4.length >= 10) unlock('ACH_E4_LEGION'); } }
    if (e && e.getData && e.getData('cg4Callsign')) unlock('ACH_WOLF_NAMED');
    if (e && e.getData && e.getData('cg4Pack')) { st.wolves = (st.wolves || 0) + 1; if (st.wolves >= 50) unlock('ACH_WOLVES_50'); }
    const t5 = e && e.getData && e.getData('cg5Type');
    if (t5) { st.legion5 = st.legion5 || []; if (st.legion5.indexOf(t5) < 0) { st.legion5.push(t5); save(); if (st.legion5.length >= 10) unlock('ACH_E5_LEGION'); } }
    if (e && e.getData && e.getData('cg5Spiral')) { st.spirals = (st.spirals || 0) + 1; if (st.spirals >= 50) unlock('ACH_SPIRAL_50'); }
    checkScore(s);
  }
  function onSector() { if (run) { run.sectorHit = false; run.pad = isPad(); } }
  const HZ = { 1: 'ACH_HAZARD_LASER', 2: 'ACH_HAZARD_METEOR', 3: 'ACH_HAZARD_MINES', 4: 'ACH_HAZARD_SPRINKLER', 5: 'ACH_HAZARD_VORTEX', 6: 'ACH_HAZARD_CUCUMBER', 7: 'ACH_HAZARD_FETCH', 8: 'ACH_HAZARD_BARK', 9: 'ACH_HAZARD_FLARE', 10: 'ACH_HAZARD_HOWL', 11: 'ACH_HAZARD_ECLIPSE', 12: 'ACH_HAZARD_CHARGE', 13: 'ACH_HAZARD_WELL', 14: 'ACH_HAZARD_HORIZON', 15: 'ACH_HAZARD_SPAGHETTI' };
  function onSectorClear(s, cleared, b) {
    if (cleared >= 1) unlock('ACH_SECTOR_1');
    if (cleared >= 10) unlock('ACH_SECTOR_10');
    if (cleared >= 32) unlock('ACH_SECTOR_32');
    if (cleared >= 50) unlock('ACH_SECTOR_50');
    if (cleared >= 64) unlock('ACH_SECTOR_64');
    if (cleared >= 65) unlock('ACH_SECTOR_65');
    if (cleared >= 70) unlock('ACH_SECTOR_70');
    if (cleared >= 78) unlock('ACH_SECTOR_78');
    if (cleared >= 79) unlock('ACH_SECTOR_79');
    if (cleared >= 85) unlock('ACH_SECTOR_85');
    if (cleared >= 92) unlock('ACH_SECTOR_92');
    if (cleared >= 93) unlock('ACH_SECTOR_93');
    if (cleared >= 99) unlock('ACH_SECTOR_99');
    if (cleared >= 106) unlock('ACH_SECTOR_106');
    if (run && !run.sectorHit) unlock('ACH_NO_HIT_SECTOR');
    if (run && !run.sectorHit && b && b.index > 64 && b.index <= 78) unlock('ACH_NO_HIT_E3');
    if (run && !run.sectorHit && b && b.index > 78 && b.index <= 92) unlock('ACH_NO_HIT_E4');
    if (run && !run.sectorHit && b && b.index > 92) unlock('ACH_NO_HIT_E5');
    if (run && (run.pad || isPad())) unlock('ACH_PAD_SECTOR');
    if (b && HZ[b.hazard]) unlock(HZ[b.hazard]);
    if (run) { run.sectorHit = false; run.pad = isPad(); }
    checkScore(s);
  }
  function onPlayerHit() { if (run) { run.sectorHit = true; run.bossHit = true; } }
  function onBossSpawn() { if (run) run.bossHit = false; }
  function onBossKill(s) {
    data.stats.bosses++; touch();
    unlock('ACH_FIRST_BOSS');
    if (data.stats.bosses >= 10) unlock('ACH_BOSS_10');
    if (run && !run.bossHit) unlock('ACH_FLAWLESS_BOSS');
    checkScore(s);
  }
  function onIntBossKill(s, ib) {
    unlock('ACH_FIRST_MINIBOSS');
    const n = ib && ib.getData && ib.getData('cgxBoss');
    if (n && data.stats.minis.indexOf(n) < 0) { data.stats.minis.push(n); save(); }
    if (data.stats.minis.length >= 6) unlock('ACH_ALL_MINIBOSSES');
    const n3 = ib && ib.getData && ib.getData('cg3Boss');
    if (n3 && data.stats.bosses3.indexOf(n3) < 0) { data.stats.bosses3.push(n3); save(); }
    if (n3 === 'SIRIUS, THE DOG STAR') unlock('ACH_SIRIUS');
    if (data.stats.bosses3.length >= 5) unlock('ACH_E3_BOSSES');
    const n4 = ib && ib.getData && ib.getData('cg4Boss');
    if (n4) { data.stats.bosses4 = data.stats.bosses4 || []; if (data.stats.bosses4.indexOf(n4) < 0) { data.stats.bosses4.push(n4); save(); } }
    if (n4 === 'FENRIR, THE WOLF MOON') unlock('ACH_FENRIR');
    if ((data.stats.bosses4 || []).length >= 5) unlock('ACH_E4_BOSSES');
    const n5 = ib && ib.getData && ib.getData('cg5Boss');
    if (n5) { data.stats.bosses5 = data.stats.bosses5 || []; if (data.stats.bosses5.indexOf(n5) < 0) { data.stats.bosses5.push(n5); save(); } }
    if (n5 === 'THE POUND SINGULARITY') unlock('ACH_SINGULARITY');
    if ((data.stats.bosses5 || []).length >= 5) unlock('ACH_E5_BOSSES');
  }
  function onDebrisShot() { data.stats.debris = (data.stats.debris || 0) + 1; touch(); if (data.stats.debris >= 25) unlock('ACH_DEBRIS_25'); }
  function onBallShot() { data.stats.balls = (data.stats.balls || 0) + 1; touch(); if (data.stats.balls >= 10) unlock('ACH_BALLS_10'); }
  function onGroundKill() { data.stats.ground++; touch(); if (data.stats.ground >= 100) unlock('ACH_GROUND_100'); }
  function onPowerUp(s, type) {
    if (!run) return;
    run.pow[type] = (run.pow[type] || 0) + 1;
    if (run.pow.W >= 5) unlock('ACH_POWER_W5');
    if (run.pow.O >= 5) unlock('ACH_POWER_O5');
    if (run.pow.S >= 3) unlock('ACH_POWER_S3');
    if (s && s.homingMissileLevel >= 8) unlock('ACH_POWER_H8');
  }
  function onTreat() { data.stats.treats++; touch(); if (data.stats.treats >= 500) unlock('ACH_TREATS_500'); }
  function onBonusEnd(s, perfect) { if (perfect) unlock('ACH_PERFECT_BONUS'); save(); }
  function onGameOver(s, won) {
    checkScore(s);
    if (won && s) { const w = s.wave || 0; if (w >= 50) unlock('ACH_SECTOR_50'); if (w >= 64) unlock('ACH_SECTOR_64'); if (w >= 78) unlock('ACH_SECTOR_78'); if (w >= 92) unlock('ACH_SECTOR_92'); if (w >= 106) unlock('ACH_SECTOR_106'); }
    if (!won) unlock('ACH_GAME_OVER');
    save();
  }
  const isPad = () => !!(g.CATTIER_PAD && g.CATTIER_PAD.lastInput() === 'pad');
  function notePad() { if (run) run.pad = true; }

  // ---------------------------------------------------------------- pause panel
  function panel(ps) {
    const W = ps.sys.game.config.width, H = ps.sys.game.config.height;
    const c = ps.add.container(0, 0).setDepth(500);
    c.add(ps.add.rectangle(W / 2, H / 2, W - 40, H - 60, 0x050a18, 0.96).setStrokeStyle(3, 0xffd700));
    c.add(ps.add.text(W / 2, 54, 'ACHIEVEMENTS  ' + count() + ' / ' + total(), { fontFamily: FONT, fontSize: '16px', fill: '#ffd700', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5));
    const rowsN = Math.max(6, Math.floor((H - 170) / 44));
    const rows = [];
    for (let i = 0; i < rowsN; i++) {
      const y = 96 + i * 44;
      rows.push([ps.add.text(44, y, '', { fontFamily: FONT, fontSize: '11px', fill: '#fff' }), ps.add.text(44, y + 17, '', { fontFamily: FONT, fontSize: '8px', fill: '#88aacc' })]);
      c.add(rows[i]);
    }
    const hint = ps.add.text(W / 2, H - 46, 'UP/DOWN: SCROLL    ENTER / ESC: BACK', { fontFamily: FONT, fontSize: '9px', fill: '#88ccff' }).setOrigin(0.5);
    c.add(hint);
    let top = 0;
    const draw = () => rows.forEach(([a, b], i) => {
      const it = LIST[top + i];
      if (!it) { a.setText(''); b.setText(''); return; }
      const got = has(it.id);
      a.setText((got ? '\u2605 ' : '\u2606 ') + it.name).setColor(got ? '#ffd700' : '#778899');
      b.setText('   ' + it.desc + (it.id === 'ACH_ALL_MINIBOSSES' ? '  (' + data.stats.minis.length + '/6)' : it.id === 'ACH_LEGION_ALL' ? '  (' + data.stats.legion.length + '/12)' : it.id === 'ACH_E3_LEGION' ? '  (' + data.stats.legion3.length + '/10)' : it.id === 'ACH_E3_BOSSES' ? '  (' + data.stats.bosses3.length + '/5)' : it.id === 'ACH_E4_LEGION' ? '  (' + (data.stats.legion4 || []).length + '/10)' : it.id === 'ACH_E4_BOSSES' ? '  (' + (data.stats.bosses4 || []).length + '/5)' : it.id === 'ACH_WOLVES_50' ? '  (' + Math.min(50, data.stats.wolves || 0) + '/50)' : it.id === 'ACH_E5_LEGION' ? '  (' + (data.stats.legion5 || []).length + '/10)' : it.id === 'ACH_E5_BOSSES' ? '  (' + (data.stats.bosses5 || []).length + '/5)' : it.id === 'ACH_SPIRAL_50' ? '  (' + Math.min(50, data.stats.spirals || 0) + '/50)' : it.id === 'ACH_DEBRIS_25' ? '  (' + Math.min(25, data.stats.debris || 0) + '/25)' : it.id === 'ACH_BALLS_10' ? '  (' + Math.min(10, data.stats.balls || 0) + '/10)' : ''));
    });
    draw();
    c.scroll = (d) => { top = Math.max(0, Math.min(LIST.length - rowsN, top + d)); draw(); };
    return c;
  }

  g.CATTIER_ACH = {
    LIST, unlock, has, count, total, attach, panel, notePad,
    onKill, onSector, onSectorClear, onPlayerHit, onBossSpawn, onBossKill, onIntBossKill, onGroundKill,
    onPowerUp, onTreat, onBallShot, onDebrisShot, onBonusEnd, onGameOver, stats: () => data.stats, flush: () => save(),
  };
})(typeof window !== 'undefined' ? window : globalThis);
