# JEV PREPREP — Rosebud Cat Blaster II 2025-11-02

*2026-09-19 18:47 · 4 files, 4,070 lines under the web root · model claude-sonnet-5 · cap $5.00 a sweep · ZERO spent (this is analysis)*

A slice is one function, one bounded question, one JSON answer, one additive file with a deterministic
twin. Ranked by how decision-shaped the code is (branches, listed options, rolls). The PROMPT under each
is the form polyjev will put to Jev at sweep time; STATE and OPTIONS are filled from the running game then.

## The slices

### 1. `decide:CattierFronts.pickAirTier` — score 5.55 · worst $0.0121

- **where:** `live/CattierFronts.js` line 40, `pickAirTier` · 3 branches, 0 listed options, 1 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~421 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js

  function pickAirTier(wave) {
    const w = wave >>> 0;
    const roll = Math.random();
    if (w >= 12 && roll < 0.10) return 'ace';
    if (w >= 7 && roll < 0.18) return 'elite';
    if (w >= 3 && roll < 0.38) return 'mid';
    return 'low';
  }
```

</details>

## Learnings for polyjev (recursive — read back before the next game)

- 1 candidate places across 4 files: decide 1
- 1 decisions are ROLLED (rng inside) — the cheapest, safest slices: Jev replaces a coin, the coin stays as the fallback. First candidates: decide:CattierFronts.pickAirTier
- worst case per question at claude-sonnet-5: $0.0121–$0.0121; a $5 sweep buys 413+ questions of the dearest shape
