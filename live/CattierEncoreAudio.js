// CattierEncoreAudio.js — Cat Blaster II v2.84 "Encore" procedural sound layer.
// Pure WebAudio synthesis routed through Phaser's master mute/volume node, so the
// game's M/mute behaviour still applies. Never touches the music tracks: every
// sound here is an additive SFX/ambience layer generated at runtime (no files).
// v4.32 Encore V: rumble, horizon, spaghetti, hawking, redshift, slurp + the 'void' accretion bed.
(function (g) {
  const BUSES = new WeakMap();
  const last = Object.create(null);

  function bus(scene) {
    const sm = scene && scene.sound;
    const ctx = sm && sm.context;
    if (!ctx || typeof ctx.createGain !== 'function') return null;
    let b = BUSES.get(ctx);
    if (!b) {
      const gain = ctx.createGain();
      gain.gain.value = 0.42;
      gain.connect(sm.destination || sm.masterMuteNode || sm.masterVolumeNode || ctx.destination);
      const len = ctx.sampleRate * 2;
      const noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      b = { ctx, gain, noise };
      BUSES.set(ctx, b);
    }
    if (ctx.state !== 'running') return null;
    return b;
  }

  function gate(name, ms) {
    const now = Date.now();
    if (last[name] && now - last[name] < ms) return false;
    last[name] = now;
    return true;
  }

  function env(ctx, node, t0, a, peak, dur) {
    node.gain.setValueAtTime(0.0001, t0);
    node.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }

  function tone(b, o) {
    const ctx = b.ctx, t0 = ctx.currentTime + (o.at || 0), dur = o.dur || 0.2;
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t0);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + (o.glide || dur));
    const gn = ctx.createGain();
    env(ctx, gn, t0, o.attack || 0.005, o.vol || 0.2, dur);
    let tail = osc;
    if (o.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = o.lp;
      tail.connect(f); tail = f;
    }
    tail.connect(gn); gn.connect(o.dest || b.gain);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
    return osc;
  }

  function noise(b, o) {
    const ctx = b.ctx, t0 = ctx.currentTime + (o.at || 0), dur = o.dur || 0.2;
    const src = ctx.createBufferSource();
    src.buffer = b.noise;
    const f = ctx.createBiquadFilter();
    f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.f0 || 1000, t0);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + dur);
    f.Q.value = o.q || 0.8;
    const gn = ctx.createGain();
    env(ctx, gn, t0, o.attack || 0.004, o.vol || 0.2, dur);
    src.connect(f); f.connect(gn); gn.connect(o.dest || b.gain);
    src.start(t0, Math.random() * 1.5); src.stop(t0 + dur + 0.05);
  }

  const note = (semi) => 440 * Math.pow(2, semi / 12);

  const SFX = {
    // Synth meow: sawtooth through a sweeping formant band-pass.
    meow(scene, pitch) {
      const b = bus(scene); if (!b || !gate('meow', 250)) return;
      const p = pitch || 1, ctx = b.ctx, t0 = ctx.currentTime;
      const osc = ctx.createOscillator(); osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(620 * p, t0);
      osc.frequency.linearRampToValueAtTime(980 * p, t0 + 0.14);
      osc.frequency.exponentialRampToValueAtTime(470 * p, t0 + 0.5);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 5;
      bp.frequency.setValueAtTime(900, t0);
      bp.frequency.linearRampToValueAtTime(2300, t0 + 0.16);
      bp.frequency.exponentialRampToValueAtTime(800, t0 + 0.5);
      const gn = ctx.createGain(); env(ctx, gn, t0, 0.04, 0.5, 0.55);
      osc.connect(bp); bp.connect(gn); gn.connect(b.gain);
      osc.start(t0); osc.stop(t0 + 0.6);
    },
    hiss(scene) {
      const b = bus(scene); if (!b || !gate('hiss', 200)) return;
      noise(b, { filter: 'highpass', f0: 3200, dur: 0.38, vol: 0.18, attack: 0.02 });
    },
    thump(scene, mag) {
      const b = bus(scene); if (!b || !gate('thump', 45)) return;
      const m = Math.max(0.1, Math.min(1.5, mag || 0.3));
      tone(b, { type: 'sine', f0: 160, f1: 34, dur: 0.22 + m * 0.3, vol: 0.2 + m * 0.3 });
      noise(b, { filter: 'lowpass', f0: 1400, f1: 120, dur: 0.25 + m * 0.45, vol: 0.12 + m * 0.2 });
    },
    tick(scene) {
      const b = bus(scene); if (!b || !gate('tick', 35)) return;
      noise(b, { filter: 'bandpass', f0: 4200, q: 3, dur: 0.04, vol: 0.05 });
    },
    powerUp(scene, type) {
      const b = bus(scene); if (!b) return;
      const root = { W: 3, H: 7, O: 5, S: 0 }[type] || 3;
      [0, 4, 7, 12, 16].forEach((s, i) => tone(b, { type: 'triangle', f0: note(root + s + 12), at: i * 0.055, dur: 0.18, vol: 0.14 }));
      tone(b, { type: 'sine', f0: note(root + 31), at: 0.28, dur: 0.4, vol: 0.06 });
    },
    klaxon(scene) {
      const b = bus(scene); if (!b || !gate('klaxon', 2000)) return;
      for (let i = 0; i < 6; i++) {
        tone(b, { type: 'square', f0: i % 2 ? 392 : 523, at: i * 0.2, dur: 0.18, vol: 0.07, lp: 1800 });
      }
    },
    fanfare(scene) {
      const b = bus(scene); if (!b || !gate('fanfare', 1500)) return;
      [0, 4, 7, 12].forEach((s, i) => {
        tone(b, { type: 'square', f0: note(s + 3), at: i * 0.11, dur: 0.16, vol: 0.06, lp: 2400 });
        tone(b, { type: 'triangle', f0: note(s + 3), at: i * 0.11, dur: 0.2, vol: 0.12 });
      });
      [0, 4, 7, 12].forEach((s) => tone(b, { type: 'triangle', f0: note(s + 3), at: 0.48, dur: 1.1, vol: 0.08, attack: 0.03 }));
    },
    chime(scene, combo) {
      const b = bus(scene); if (!b || !gate('chime', 60)) return;
      const f = 880 * Math.pow(2, Math.min(combo || 1, 15) / 12);
      tone(b, { type: 'sine', f0: f, dur: 0.45, vol: 0.1 });
      tone(b, { type: 'sine', f0: f * 2.01, dur: 0.25, vol: 0.04 });
    },
    charge(scene) {
      const b = bus(scene); if (!b) return;
      tone(b, { type: 'sawtooth', f0: 180, f1: 1400, glide: 1.0, dur: 1.05, vol: 0.05, lp: 2200, attack: 0.3 });
    },
    zap(scene) {
      const b = bus(scene); if (!b) return;
      tone(b, { type: 'square', f0: 2200, f1: 160, dur: 0.35, vol: 0.09, lp: 3500 });
      noise(b, { filter: 'bandpass', f0: 2500, f1: 400, q: 2, dur: 0.3, vol: 0.08 });
    },
    whistle(scene) {
      const b = bus(scene); if (!b || !gate('whistle', 300)) return;
      tone(b, { type: 'sine', f0: 1600, f1: 280, dur: 0.95, vol: 0.05, attack: 0.1 });
    },
    pop(scene) {
      const b = bus(scene); if (!b || !gate('pop', 40)) return;
      noise(b, { filter: 'bandpass', f0: 1300, q: 1.5, dur: 0.09, vol: 0.18 });
      tone(b, { type: 'sine', f0: 320, f1: 80, dur: 0.14, vol: 0.14 });
    },
    blip(scene, hi) {
      const b = bus(scene); if (!b || !gate('blip', 50)) return;
      tone(b, { type: 'square', f0: hi ? 1320 : 880, dur: 0.06, vol: 0.05, lp: 3000 });
    },
    thunder(scene) {
      const b = bus(scene); if (!b) return;
      noise(b, { filter: 'lowpass', f0: 520, f1: 60, dur: 2.6, vol: 0.32, attack: 0.05, at: 0.25 + Math.random() * 0.6 });
    },
    treat(scene, streak) {
      const b = bus(scene); if (!b) return;
      const s = Math.min(streak || 0, 12);
      tone(b, { type: 'sine', f0: note(15 + s), dur: 0.1, vol: 0.12 });
      tone(b, { type: 'triangle', f0: note(22 + s), at: 0.06, dur: 0.14, vol: 0.1 });
    },
    jingle(scene) {
      const b = bus(scene); if (!b) return;
      [0, 7, 4, 12, 7, 16, 12, 19].forEach((s, i) => tone(b, { type: 'triangle', f0: note(s + 10), at: i * 0.09, dur: 0.14, vol: 0.12 }));
    },
    // ---- v3.18 Encore II ----
    // Per-sector stinger: a four-note figure whose mode and root follow the sector number.
    stinger(scene, sector) {
      const b = bus(scene); if (!b || !gate('stinger', 1200)) return;
      const n = Math.max(1, sector | 0);
      const MODES = [[0, 4, 7, 11], [0, 3, 7, 10], [0, 5, 7, 12], [0, 4, 9, 14], [0, 2, 7, 9], [0, 3, 8, 15], [0, 7, 12, 16]];
      const m = MODES[n % MODES.length], root = (n * 5) % 12 - 2;
      m.forEach((s, i) => tone(b, { type: i % 2 ? 'triangle' : 'square', f0: note(root + s + 3), at: i * 0.085, dur: 0.22, vol: i % 2 ? 0.1 : 0.05, lp: 2600 }));
      tone(b, { type: 'sine', f0: note(root + m[3] + 15), at: 0.36, dur: 0.7, vol: 0.05, attack: 0.04 });
    },
    // Miniboss warning: rising/falling siren sweep, three cycles.
    siren(scene) {
      const b = bus(scene); if (!b || !gate('siren', 2500)) return;
      for (let i = 0; i < 3; i++) {
        tone(b, { type: 'sawtooth', f0: 420, f1: 980, glide: 0.38, at: i * 0.62, dur: 0.4, vol: 0.05, lp: 2000 });
        tone(b, { type: 'sawtooth', f0: 980, f1: 420, glide: 0.2, at: i * 0.62 + 0.4, dur: 0.22, vol: 0.04, lp: 2000 });
      }
    },
    spray(scene) {
      const b = bus(scene); if (!b || !gate('spray', 120)) return;
      noise(b, { filter: 'highpass', f0: 5200, f1: 2600, dur: 0.22, vol: 0.09, attack: 0.01 });
    },
    vortex(scene) {
      const b = bus(scene); if (!b || !gate('vortex', 800)) return;
      tone(b, { type: 'sawtooth', f0: 55, f1: 220, glide: 1.6, dur: 1.8, vol: 0.07, lp: 600, attack: 0.25 });
      noise(b, { filter: 'bandpass', f0: 300, f1: 1800, q: 1.2, dur: 1.8, vol: 0.1, attack: 0.3 });
    },
    boing(scene) {
      const b = bus(scene); if (!b || !gate('boing', 90)) return;
      tone(b, { type: 'triangle', f0: 660, f1: 140, glide: 0.18, dur: 0.24, vol: 0.12 });
      tone(b, { type: 'sine', f0: 140, f1: 520, glide: 0.2, at: 0.18, dur: 0.22, vol: 0.08 });
    },
    crack(scene) {
      const b = bus(scene); if (!b || !gate('crack', 150)) return;
      noise(b, { filter: 'bandpass', f0: 2600, f1: 700, q: 2.5, dur: 0.16, vol: 0.2 });
      tone(b, { type: 'square', f0: 140, f1: 60, dur: 0.12, vol: 0.06, lp: 900 });
    },
    achieve(scene) {
      const b = bus(scene); if (!b || !gate('achieve', 400)) return;
      [0, 4, 7, 12, 16, 19].forEach((s, i) => tone(b, { type: 'triangle', f0: note(s + 15), at: i * 0.06, dur: 0.26, vol: 0.1 }));
      tone(b, { type: 'sine', f0: note(39), at: 0.36, dur: 0.6, vol: 0.05 });
    },
    pad(scene) {
      const b = bus(scene); if (!b || !gate('pad', 500)) return;
      tone(b, { type: 'square', f0: 660, at: 0, dur: 0.06, vol: 0.05, lp: 2500 });
      tone(b, { type: 'square', f0: 990, at: 0.07, dur: 0.08, vol: 0.05, lp: 2500 });
    },
    // ---- v3.56 Encore III (Dog Star) ----
    // Squeaky toy: two fast pitch-bent sine chirps with a rubbery band-pass squeal.
    squeak(scene) {
      const b = bus(scene); if (!b || !gate('squeak', 110)) return;
      tone(b, { type: 'sine', f0: 1500, f1: 2600, glide: 0.06, dur: 0.09, vol: 0.09 });
      tone(b, { type: 'triangle', f0: 2400, f1: 1300, glide: 0.1, at: 0.08, dur: 0.12, vol: 0.07 });
      noise(b, { filter: 'bandpass', f0: 2900, q: 9, dur: 0.14, vol: 0.05, at: 0.02 });
    },
    // Bark: a low formant burst - saw through a dropping band-pass, with a breathy edge.
    bark(scene, big) {
      const b = bus(scene); if (!b || !gate('bark', 260)) return;
      const ctx = b.ctx, t0 = ctx.currentTime, k = big ? 0.7 : 1;
      const osc = ctx.createOscillator(); osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(330 * k, t0); osc.frequency.exponentialRampToValueAtTime(150 * k, t0 + 0.16);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
      bp.frequency.setValueAtTime(1300 * k, t0); bp.frequency.exponentialRampToValueAtTime(500 * k, t0 + 0.18);
      const gn = ctx.createGain(); env(ctx, gn, t0, 0.01, big ? 0.5 : 0.35, 0.2);
      osc.connect(bp); bp.connect(gn); gn.connect(b.gain); osc.start(t0); osc.stop(t0 + 0.25);
      noise(b, { filter: 'bandpass', f0: 1100 * k, f1: 400, q: 1.5, dur: 0.16, vol: 0.12 });
    },
    ricochet(scene) {
      const b = bus(scene); if (!b || !gate('ricochet', 70)) return;
      tone(b, { type: 'sine', f0: 3800, f1: 1100, glide: 0.22, dur: 0.24, vol: 0.05 });
      noise(b, { filter: 'highpass', f0: 4000, dur: 0.05, vol: 0.06 });
    },
    // Star flare: charging shimmer then a bright filtered blast.
    flare(scene) {
      const b = bus(scene); if (!b || !gate('flare', 600)) return;
      tone(b, { type: 'sine', f0: 600, f1: 2400, glide: 0.75, dur: 0.8, vol: 0.04, attack: 0.3 });
      tone(b, { type: 'sine', f0: 607, f1: 2430, glide: 0.75, dur: 0.8, vol: 0.04, attack: 0.3 });
      noise(b, { filter: 'bandpass', f0: 3000, f1: 300, q: 1, dur: 0.9, vol: 0.18, at: 0.78 });
      tone(b, { type: 'sine', f0: 90, f1: 40, dur: 0.6, vol: 0.18, at: 0.78 });
    },
    ring(scene) {
      const b = bus(scene); if (!b || !gate('ring', 300)) return;
      [0, 7, 12].forEach((s, i) => tone(b, { type: 'sine', f0: note(s - 5), at: i * 0.02, dur: 0.9, vol: 0.06, attack: 0.01 }));
      noise(b, { filter: 'lowpass', f0: 600, f1: 120, dur: 0.5, vol: 0.1 });
    },
    // Warp: sweep down then a bright upward whoosh as the stars streak past.
    warp(scene) {
      const b = bus(scene); if (!b || !gate('warp', 1500)) return;
      tone(b, { type: 'sawtooth', f0: 900, f1: 60, glide: 0.5, dur: 0.55, vol: 0.05, lp: 1800 });
      noise(b, { filter: 'bandpass', f0: 200, f1: 6000, q: 1.5, dur: 1.1, vol: 0.14, attack: 0.25, at: 0.3 });
      tone(b, { type: 'triangle', f0: note(19), at: 1.1, dur: 0.7, vol: 0.06, attack: 0.02 });
    },
    // ---- Encore IV (v3.94): the Wolf Moon ----
    // Howl: a vowel-like rise-hold-fall through two formant band-passes, with vibrato that widens as it holds.
    howl(scene, big) {
      const b = bus(scene); if (!b || !gate('howl', 900)) return;
      const ctx = b.ctx, t0 = ctx.currentTime, k = big ? 0.75 : 1, len = big ? 2.2 : 1.5;
      const osc = ctx.createOscillator(); osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260 * k, t0);
      osc.frequency.exponentialRampToValueAtTime(560 * k, t0 + 0.35);
      osc.frequency.setValueAtTime(560 * k, t0 + len * 0.6);
      osc.frequency.exponentialRampToValueAtTime(300 * k, t0 + len);
      const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5.5;
      vg.gain.setValueAtTime(0, t0); vg.gain.linearRampToValueAtTime(14 * k, t0 + len * 0.7);
      vib.connect(vg); vg.connect(osc.frequency);
      const gn = ctx.createGain(); env(ctx, gn, t0, 0.18, big ? 0.32 : 0.22, len);
      [[800, 6], [1150, 8]].forEach(([fq, q]) => { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fq * k; f.Q.value = q; osc.connect(f); f.connect(gn); });
      gn.connect(b.gain); osc.start(t0); vib.start(t0); osc.stop(t0 + len + 0.1); vib.stop(t0 + len + 0.1);
      noise(b, { filter: 'bandpass', f0: 900 * k, q: 2, dur: len, vol: 0.03, attack: 0.2 });
    },
    growl(scene) {
      const b = bus(scene); if (!b || !gate('growl', 500)) return;
      tone(b, { type: 'sawtooth', f0: 70, f1: 58, dur: 0.6, vol: 0.12, lp: 500, attack: 0.05 });
      noise(b, { filter: 'lowpass', f0: 380, f1: 200, dur: 0.6, vol: 0.14, attack: 0.04 });
    },
    // Eclipse: the light goes out - a falling sine pair and a long dark hush.
    eclipse(scene) {
      const b = bus(scene); if (!b || !gate('eclipse', 3000)) return;
      tone(b, { type: 'sine', f0: note(10), f1: note(-2), glide: 1.4, dur: 1.6, vol: 0.07, attack: 0.1 });
      tone(b, { type: 'sine', f0: note(13), f1: note(1), glide: 1.4, dur: 1.6, vol: 0.05, attack: 0.1 });
      noise(b, { filter: 'lowpass', f0: 1600, f1: 90, dur: 2.2, vol: 0.12, attack: 0.3 });
    },
    // Stampede: rolling paw-drum thuds for the pack charge warning.
    stampede(scene) {
      const b = bus(scene); if (!b || !gate('stampede', 1200)) return;
      for (let i = 0; i < 10; i++) {
        tone(b, { type: 'sine', f0: 110 + (i % 2) * 18, f1: 40, at: i * 0.09, dur: 0.12, vol: 0.12 + i * 0.012 });
        noise(b, { filter: 'lowpass', f0: 700, f1: 150, at: i * 0.09, dur: 0.08, vol: 0.06 });
      }
    },
    moonchime(scene) {
      const b = bus(scene); if (!b || !gate('moonchime', 800)) return;
      [0, 3, 7, 10, 14].forEach((st, i) => tone(b, { type: 'sine', f0: note(st + 12), at: i * 0.09, dur: 1.2, vol: 0.045, attack: 0.01 }));
    },
    chain(scene) {
      const b = bus(scene); if (!b || !gate('chain', 200)) return;
      for (let i = 0; i < 4; i++) noise(b, { filter: 'bandpass', f0: 3400 + i * 500, q: 12, at: i * 0.05, dur: 0.06, vol: 0.09 });
      tone(b, { type: 'square', f0: 1900, f1: 1700, dur: 0.18, vol: 0.02, lp: 4000 });
    },
    // ---- Encore V (v4.32): the Pound Singularity ----
    // Gravity well: two sub-bass sines a few hertz apart dive together, so the beat slows as the pitch falls.
    rumble(scene) {
      const b = bus(scene); if (!b || !gate('rumble', 1400)) return;
      tone(b, { type: 'sine', f0: 92, f1: 31, glide: 1.6, dur: 1.9, vol: 0.2, attack: 0.25 });
      tone(b, { type: 'sine', f0: 97, f1: 33, glide: 1.6, dur: 1.9, vol: 0.16, attack: 0.25 });
      noise(b, { filter: 'lowpass', f0: 260, f1: 60, dur: 1.8, vol: 0.1, attack: 0.4 });
    },
    // Event horizon: a ring of rising fifths that never seems to arrive (two voices an octave apart cross-fading).
    horizon(scene) {
      const b = bus(scene); if (!b || !gate('horizon', 1500)) return;
      [0, 7, 12, 19].forEach((st, i) => {
        tone(b, { type: 'sine', f0: note(st - 12), f1: note(st - 5), glide: 0.9, at: i * 0.16, dur: 0.95, vol: 0.05 - i * 0.008, attack: 0.2 });
        tone(b, { type: 'triangle', f0: note(st), f1: note(st + 7), glide: 0.9, at: i * 0.16, dur: 0.95, vol: 0.012 + i * 0.008, attack: 0.2 });
      });
    },
    // Spaghettification: a narrow comb glissando that stretches downward, with a rubbery tail.
    spaghetti(scene) {
      const b = bus(scene); if (!b || !gate('spaghetti', 700)) return;
      for (let i = 0; i < 6; i++) noise(b, { filter: 'bandpass', f0: 5200 - i * 520, f1: 260 + i * 30, q: 18, at: i * 0.04, dur: 0.7, vol: 0.06 });
      tone(b, { type: 'sawtooth', f0: 1300, f1: 70, glide: 0.75, dur: 0.8, vol: 0.035, lp: 2400 });
    },
    // Hawking evaporation: a scatter of tiny high blips that thin out, for a boss collapsing.
    hawking(scene) {
      const b = bus(scene); if (!b || !gate('hawking', 900)) return;
      for (let i = 0; i < 14; i++) tone(b, { type: 'sine', f0: 2400 + Math.random() * 3600, at: i * (0.03 + i * 0.006), dur: 0.08, vol: 0.05 - i * 0.003 });
      tone(b, { type: 'sine', f0: 60, f1: 30, dur: 0.9, vol: 0.14 });
    },
    // Redshift: a bright chord sliding down as if receding at near light speed.
    redshift(scene) {
      const b = bus(scene); if (!b || !gate('redshift', 800)) return;
      [0, 4, 7, 11].forEach((st, i) => tone(b, { type: 'sine', f0: note(st + 15), f1: note(st + 3), glide: 1.3, at: i * 0.05, dur: 1.4, vol: 0.04, attack: 0.02 }));
    },
    // Slurp: the singularity swallows something - a falling resonant gulp.
    slurp(scene) {
      const b = bus(scene); if (!b || !gate('slurp', 350)) return;
      noise(b, { filter: 'bandpass', f0: 1400, f1: 120, q: 6, dur: 0.32, vol: 0.12 });
      tone(b, { type: 'sine', f0: 420, f1: 50, dur: 0.3, vol: 0.1 });
    },
  };

  // ---- Ambience beds: looping filtered noise, one per sector, crossfaded ----
  const AMB = new WeakMap();

  function stopAmbience(scene, fade) {
    const cur = scene && AMB.get(scene);
    if (!cur) return;
    AMB.delete(scene);
    try {
      const t = cur.ctx.currentTime;
      cur.out.gain.cancelScheduledValues(t);
      cur.out.gain.setValueAtTime(cur.out.gain.value, t);
      cur.out.gain.linearRampToValueAtTime(0, t + (fade == null ? 1.2 : fade));
      cur.nodes.forEach((n) => { try { n.stop(t + (fade == null ? 1.3 : fade + 0.1)); } catch (e) {} });
    } catch (e) {}
  }

  function startAmbience(scene, kind) {
    stopAmbience(scene);
    if (!kind || kind === 'none') return;
    const b = bus(scene); if (!b) return;
    const ctx = b.ctx, t = ctx.currentTime, nodes = [];
    const out = ctx.createGain(); out.gain.setValueAtTime(0, t);
    const level = { rain: 0.10, storm: 0.12, wind: 0.08, sand: 0.08, snow: 0.05, fire: 0.07, surf: 0.09, hum: 0.05, space: 0.06, marsh: 0.06, pulsar: 0.06, lunar: 0.06, void: 0.07 }[kind] || 0.05;
    out.gain.linearRampToValueAtTime(level, t + 2.0);
    out.connect(b.gain);
    const src = ctx.createBufferSource(); src.buffer = b.noise; src.loop = true;
    const f = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
    switch (kind) {
      case 'rain': case 'storm': f.type = 'highpass'; f.frequency.value = 1400; lfo.frequency.value = 0.07; lfoGain.gain.value = 300; break;
      case 'wind': case 'snow': case 'sand': f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.value = kind === 'sand' ? 900 : 420; lfo.frequency.value = 0.11; lfoGain.gain.value = 260; break;
      case 'fire': f.type = 'lowpass'; f.frequency.value = 700; lfo.frequency.value = 3.1; lfoGain.gain.value = 180; break;
      case 'surf': case 'marsh': f.type = 'lowpass'; f.frequency.value = 520; lfo.frequency.value = 0.13; lfoGain.gain.value = 320; break;
      case 'pulsar': f.type = 'bandpass'; f.Q.value = 4; f.frequency.value = 380; lfo.frequency.value = 1.7; lfoGain.gain.value = 300; break;
      case 'lunar': f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.value = 560; lfo.frequency.value = 0.04; lfoGain.gain.value = 220; break;
      case 'void': f.type = 'bandpass'; f.Q.value = 3.5; f.frequency.value = 220; lfo.frequency.value = 0.025; lfoGain.gain.value = 160; break;
      default: f.type = 'lowpass'; f.frequency.value = 240; lfo.frequency.value = 0.05; lfoGain.gain.value = 80;
    }
    lfo.connect(lfoGain); lfoGain.connect(f.frequency);
    src.connect(f); f.connect(out);
    src.start(t, Math.random()); lfo.start(t);
    nodes.push(src, lfo);
    if (kind === 'hum' || kind === 'space' || kind === 'pulsar') {
      [55, 82.4, 110.3].forEach((fr, i) => {
        const o = ctx.createOscillator(); o.type = i === 1 ? 'triangle' : 'sine'; o.frequency.value = fr * (kind === 'space' ? 1.5 : 1);
        o.detune.value = (i - 1) * 7;
        const og = ctx.createGain(); og.gain.value = 0.18; o.connect(og); og.connect(out); o.start(t); nodes.push(o);
      });
    }
    if (kind === 'lunar') {
      // A minor triad drone (A2 C3 E3), each voice breathing on its own slow LFO: night air under a cold moon.
      [110, 130.81, 164.81].forEach((fr, i) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr; o.detune.value = (i - 1) * 4;
        const og = ctx.createGain(); og.gain.value = 0.1;
        const l2 = ctx.createOscillator(), l2g = ctx.createGain(); l2.frequency.value = 0.07 + i * 0.03; l2g.gain.value = 0.08;
        l2.connect(l2g); l2g.connect(og.gain); o.connect(og); og.connect(out); o.start(t); l2.start(t); nodes.push(o, l2);
      });
    }
    if (kind === 'void') {
      // Accretion drone: A0/E1 sub pair beating against a slightly sharp twin, plus a thin high whine that
      // drifts like light bending round the hole.
      [[27.5, 0.22], [27.9, 0.18], [41.2, 0.14], [1760, 0.012]].forEach(([fr, gv], i) => {
        const o = ctx.createOscillator(); o.type = i < 3 ? 'sine' : 'triangle'; o.frequency.value = fr;
        const og = ctx.createGain(); og.gain.value = gv; o.connect(og); og.connect(out); o.start(t); nodes.push(o);
        if (i === 3) { const l2 = ctx.createOscillator(), l2g = ctx.createGain(); l2.frequency.value = 0.05; l2g.gain.value = 60; l2.connect(l2g); l2g.connect(o.frequency); l2.start(t); nodes.push(l2); }
      });
    }
    AMB.set(scene, { ctx, out, nodes, kind, level });
  }

  function duckAmbience(scene, on) {
    const cur = AMB.get(scene); if (!cur) return;
    const t = cur.ctx.currentTime;
    cur.out.gain.cancelScheduledValues(t);
    cur.out.gain.setValueAtTime(cur.out.gain.value, t);
    cur.out.gain.linearRampToValueAtTime(on ? 0 : cur.level, t + 0.3);
  }

  g.CATTIER_ENCORE_AUDIO = { SFX, startAmbience, stopAmbience, duckAmbience, bus };
})(typeof window !== 'undefined' ? window : globalThis);
