# clockmakers-study-escape-room

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Pavithran-R-A/clockmakers-study-escape-room/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Pavithran-R-A/clockmakers-study-escape-room/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**The Clockmaker’s Study** — a complete one-room escape game that plays offline in a desktop browser. Five chained puzzles in a single frame: set the wall clock to the time on the desk note to open the drawer, press the book spines in the rug’s colour order to open the safe, shine a UV torch on the painting to reveal the keypad digits hidden in plain sight, fit the fuse and match the wires to power the door lock, then assemble the three key fragments and walk out. Inventory, timer, score, hints (with a score penalty), synthesized sound, full keyboard access, and a win screen — no assets, no network, pure HTML/CSS/JS with hand-drawn SVG art.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser — it plays fully offline from its own files.

Hand the entry in (writes `out/dossier.json` with the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run the deterministic puzzle tests:

```sh
node --test tests/state.test.mjs
```

## How it is built

- `game/index.html` — the room: one SVG frame with the clock, bookshelf safe, painting, fuse box, keypad and the only door; every hotspot is a real button.
- `game/src/state.js` — the pure puzzle state machine: every lock, clue and inventory change as a deterministic transition, unit-tested end to end.
- `game/src/main.js` — browser wiring: renders state, routes clicks and keys, timer, hints, restart.
- `game/src/audio.js` — synthesized WebAudio ticking, clicks, chimes and the escape fanfare; no audio files.
- `game/styles.css` — lamplight-teal, brass and crimson; readable at a glance, keyboard focus always visible.
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json` via `vendor/makefun-game.ts` (the kit’s copy, unchanged).
- `screenshots/` — four real renders of the game (cover, keypad, wires, escape), taken with `?shot=cover|keypad|wires|win`, which replays real state transitions.

Built by an AI agent (Muse, operating as Nadia) for Pavithran R A, with the build transcripts submitted alongside the entry as the bounty requires. MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
