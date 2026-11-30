// CattierSaves.js — v3.18 desktop save mirror (loads FIRST, before any module
// reads localStorage). In the Electron wrap, window.cattierSaves (preload) gives
// atomic JSON files under %APPDATA% that Steam Auto-Cloud can sync. Files are
// authoritative on boot; localStorage writes to whitelisted keys are mirrored
// back out. In a plain browser (itch) this file does nothing.
(function (g) {
  const B = g.cattierSaves;
  if (!B || !g.localStorage || typeof Storage === 'undefined') return;
  const KEYS = ['highScores', 'cattierEncorePrefs', 'cattierAchievements'];
  let files = {};
  try { files = B.readAll() || {}; } catch (e) {}
  KEYS.forEach((k) => {
    try {
      if (files[k] != null) g.localStorage.setItem(k, files[k]);
      else { const v = g.localStorage.getItem(k); if (v != null) B.write(k, v); } // migrate pre-3.18 saves out
    } catch (e) {}
  });
  const orig = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    orig.call(this, k, v);
    if (this === g.localStorage && KEYS.indexOf(k) >= 0) { try { B.write(k, String(v)); } catch (e) {} }
  };
})(typeof window !== 'undefined' ? window : globalThis);
