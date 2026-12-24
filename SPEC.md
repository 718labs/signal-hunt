# Signal Hunt — Spec

Original 718labs game. Client-only PWA, no server, no account. Modeled on the
Five Dice / Five Letters / Solitaire collection style: mobile-first, responsive,
modern and clean with a gamey feel, unified Pointer Events for mouse, trackpad,
and touch.

## Game
- 7×7 grid, one hidden signal cell, **6 probes** per hunt.
- Probe feedback: distance band by Chebyshev distance (diagonals count as 1) —
  Found 0, Hot 1, Warm 2, Cool 3, Cold 4+ — plus an 8-compass direction arrow.
- Direction noise: hint may be off by one compass step with probability
  45/35/25/15/5/0% across probes 1–6. Last probe direction is exact.
  Confidence label shown (low/medium/high/exact). Noise is seeded in Daily mode
  so every player gets identical feedback for identical probes.
- Possible-squares shading: cells consistent with all distance bands so far
  (direction excluded because it can be noisy). Toggleable.
- Score: found on probe n = 1000 − 150×(n−1). Miss = partial credit by closest
  probe distance. Titles from "Perfect lock" to "Last-probe save" / "Signal lost".

## Modes
- **Daily Hunt:** date-seeded signal, same for everyone; streak + best streak;
  finished daily replays for review without double-counting.
- **Endless Solo:** fresh random signal each hunt.

## Clarity
- "How it works" box at top, first-run 3-step tutorial overlay, full How to
  Play section, per-probe feedback sentence explaining band + arrow + confidence.

## Input
- Tap a square to probe; drag across grid to preview (accent outline), release
  to probe. Pointer capture on board; move/up listeners on window so re-render
  can never strand a pointer. Click fallback deduped. Keyboard arrows + Enter.

## Platform
- Stats/streak/prefs in localStorage. WebAudio beeps pitched by band (mutable).
  Themes: Dark / Light / Sonar. Share via Web Share API with clipboard fallback.
- PWA: manifest (192/512/maskable), service worker precache + network-first
  navigation, skipWaiting/clients.claim, old caches deleted on activate.
  Permanent "Install on your phone" section. Assets versioned `?v=20261224-sh00001`;
  bump version + SW cache together on CSS/JS changes.
- Pure engine in `src/engine.js` (no DOM); tests in `tests/` (`npm test`).
