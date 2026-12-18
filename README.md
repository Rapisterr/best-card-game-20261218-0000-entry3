# best-card-game-20261218-0000-entry3

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Rapisterr/best-card-game-20261218-0000-entry3/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Rapisterr/best-card-game-20261218-0000-entry3/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Starweaver's Atlas** — draw constellations before the eclipse eats them. A spatial
sequence-building card duel on one shared star chart: you and a rival cartographer
alternate threading large star cards (four colour-and-shape suits, values 1–9) across a
5×4 sky. Closing a triangle, a straight run, or a same-suit chain banks the shape for
points and lights it permanently — but an unbanked thread can be broken by an Eclipse
card, so every turn asks: extend for glory, or bank before the shadow falls? First to
40 points charts the atlas. Three rival cartographers (greedy, spoiler, patient),
animated golden and silver threads, synth chimes per suit, keyboard and mouse.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand the entry in (copies `game/` and `screenshots/` to the output directory and
writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/` — the playable game as static files (`game/index.html`, no network, no build step)
  - `game/src/cards.js` — the 52-card atlas deck, four suits, omens, rival cartographers
  - `game/src/state.js` — rules: threading, banking shapes, eclipses, the rival's brain
  - `game/src/render.js` — canvas painting: sky, threads, illustrated cards, screens
  - `game/src/input.js` — mouse and keyboard, mapped to the 1280×480 stage
  - `game/src/audio.js` — synth chimes, eclipse shadow tone, banking arpeggio
  - `game/src/main.js` — boot, frame loop, turn flow, staged screenshot scenes
- `screenshots/` — real renders of the game (table, title, win, loss)
- `main.ts` — the Node 22 entrypoint the grader runs
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
