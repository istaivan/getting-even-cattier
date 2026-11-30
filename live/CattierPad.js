// CattierPad.js — Getting Even Cattier! v3.18 gamepad layer.
// Polls the Gamepad API in its own rAF loop and turns pad input into the same
// keyboard events the game already understands, so every verb is reachable on a
// controller without touching the game's input code. On-screen control hints
// follow the most recently used device (keyboard or pad).
//   Stick / D-pad -> arrows    A -> SPACE in play, ENTER in menus    B -> X (missile)
//   X -> SPACE                 START -> P in play, ENTER in menus    LB -> G (FX)   RB -> N (ambience)
(function (g) {
  if (typeof g.addEventListener !== 'function') return;
  const FONT = "'Press Start 2P'";
  const KC = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, SPACE: 32, ENTER: 13, X: 88, P: 80, G: 71, N: 78 };
  const NAMES = { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 32: ' ', 13: 'Enter', 88: 'x', 80: 'p', 71: 'g', 78: 'n' };
  const CODES = { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 32: 'Space', 13: 'Enter', 88: 'KeyX', 80: 'KeyP', 71: 'KeyG', 78: 'KeyN' };
  const DEAD = 0.4;
  let last = 'kb', scene = null, hintText = null, connected = false;
  const held = new Map(); // logical slot -> keyCode currently held down

  function send(type, code) {
    let ev;
    try { ev = new KeyboardEvent(type, { key: NAMES[code], code: CODES[code], bubbles: true, cancelable: true }); } catch (e) { return; }
    try { Object.defineProperty(ev, 'keyCode', { get: () => code }); Object.defineProperty(ev, 'which', { get: () => code }); } catch (e) {}
    ev._cattierPad = true;
    g.dispatchEvent(ev);
  }
  function setSlot(slot, code) {
    const cur = held.get(slot);
    if (cur === code) return;
    if (cur != null) send('keyup', cur);
    if (code != null) { send('keydown', code); held.set(slot, code); } else held.delete(slot);
  }
  const inPlay = () => !!(scene && scene.sys && scene.sys.isActive() && !scene.gameOver && !scene.isEnteringInitials && scene._enc);

  function setLast(kind) {
    if (last === kind) return;
    last = kind;
    showHint();
    if (kind === 'pad' && g.CATTIER_ACH) g.CATTIER_ACH.notePad();
  }
  function showHint() {
    const s = scene;
    if (!s || !s.sys || !s.sys.isActive() || !s.add) return;
    const msg = last === 'pad' ? 'A FIRE   B MISSILE   START PAUSE   LB FX   RB AMBIENCE' : 'SPACE FIRE   X MISSILE   P PAUSE   G FX   N AMBIENCE';
    try {
      if (hintText && hintText.active) hintText.destroy();
      const W = s.sys.game.config.width, H = s.sys.game.config.height;
      hintText = s.add.text(W / 2, H - 18, msg, { fontFamily: FONT, fontSize: '9px', fill: last === 'pad' ? '#88ffcc' : '#ffd88a', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(215);
      s.tweens.add({ targets: hintText, alpha: 0, delay: 3500, duration: 600, onComplete: () => { if (hintText) hintText.destroy(); hintText = null; } });
    } catch (e) {}
  }

  const pressed = (b) => !!(b && (b.pressed || b.value > 0.5));
  function poll() {
    let pads = [];
    try { pads = (navigator.getGamepads && navigator.getGamepads()) || []; } catch (e) {}
    const p = Array.prototype.find.call(pads, (x) => x && x.connected);
    if (p) {
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0, b = p.buttons;
      const left = ax < -DEAD || pressed(b[14]), right = ax > DEAD || pressed(b[15]);
      const up = ay < -DEAD || pressed(b[12]), down = ay > DEAD || pressed(b[13]);
      const btnA = pressed(b[0]), btnB = pressed(b[1]), btnX = pressed(b[2]), start = pressed(b[9]), lb = pressed(b[4]), rb = pressed(b[5]);
      if (left || right || up || down || btnA || btnB || btnX || start || lb || rb) setLast('pad');
      const play = inPlay();
      setSlot('h', left ? KC.LEFT : right ? KC.RIGHT : null);
      setSlot('v', up ? KC.UP : down ? KC.DOWN : null);
      // A keeps the key it pressed with until released, so a held fire never flips to ENTER mid-press
      if (btnA) { if (!held.has('a')) setSlot('a', play ? KC.SPACE : KC.ENTER); } else setSlot('a', null);
      setSlot('x', btnX && play ? KC.SPACE : null);
      setSlot('b', btnB ? KC.X : null);
      if (start) { if (!held.has('st')) setSlot('st', play ? KC.P : KC.ENTER); } else setSlot('st', null);
      setSlot('lb', lb ? KC.G : null);
      setSlot('rb', rb ? KC.N : null);
    } else if (held.size) { Array.from(held.keys()).forEach((k) => setSlot(k, null)); }
    g.requestAnimationFrame(poll);
  }

  g.addEventListener('keydown', (e) => { if (!e._cattierPad && e.isTrusted) setLast('kb'); }, true);
  g.addEventListener('gamepadconnected', () => {
    connected = true; last = 'pad';
    const s = scene;
    try { if (g.CATTIER_ENCORE) g.CATTIER_ENCORE.sfx('pad', s); if (s && s._enc && g.CATTIER_ENCORE) g.CATTIER_ENCORE.toast(s, 'GAMEPAD CONNECTED', '#88ffcc'); } catch (e) {}
    showHint();
  });
  g.addEventListener('gamepaddisconnected', () => { connected = false; Array.from(held.keys()).forEach((k) => setSlot(k, null)); });
  if (g.requestAnimationFrame) g.requestAnimationFrame(poll);

  g.CATTIER_PAD = {
    bind(s) { scene = s; if (last === 'pad') showHint(); },
    lastInput: () => last,
    connected: () => connected,
  };
})(typeof window !== 'undefined' ? window : globalThis);
