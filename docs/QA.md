# QA record — The Clockmaker’s Study

Built 21 Dec 2026 after the bounty opened (21:30 IST), for the make.fun
“Make the best escape room game” bounty
(best-escape-room-game-20261221-1600).

## Automated checks

- `node --test tests/state.test.mjs` — 9/9 pass:
  full playthrough to the win state; out-of-order shortcuts refused;
  wrong clock time, wrong book order (dial resets), keypad without the
  painting lit, wrong keypad digits, wire colour mismatches, duplicate
  wire joins, key assembly without power/fragments, hint staging and
  score penalties.
- `node --check` on `game/src/main.js`, `game/src/state.js`,
  `game/src/audio.js` — syntax OK.
- Offline check: no `http://`, `https://`, `fetch(`, `XMLHttpRequest` or
  `WebSocket` references anywhere under `game/`; every asset is inline
  SVG/CSS or synthesized WebAudio. The game plays from `game/index.html`
  with no network request.
- Dossier caps by construction: game source ≈54 KB (cap 160 KiB of
  dossier text), 5 game files, screenshots 1280px long side, each
  ≤256 KiB.

## Manual playthrough (state machine replay)

Clock 7:20 → drawer (UV torch + fragment I) → books crimson/gold/teal/
violet → safe (fuse + fragment II) → UV painting 4·1·9 → keypad 419 →
cabinet (fragment III) → fit fuse → wires amber/teal/violet → power →
assemble key → unlock door → win screen with time/hints/mistakes/score.
Restart resets state, timer and overlays. Every hotspot is a real
`<button>` (Tab reachable, visible focus), digits type on the open
keypad, Esc closes close-ups, H requests a hint.
