# 🐾 三貓迷宮大冒險 Cat Maze Adventure

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/hilda520530-cpu/cat-maze-makefun/rank.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/hilda520530-cpu/cat-maze-makefun/reward.svg)](https://make.fun/c/best-maze-game-20261212-1200)

Entry for the [make.fun "Make the best maze game" bounty](https://make.fun/c/best-maze-game-20261212-1200)
(`best-maze-game-20261212-1200`), by [hilda520530-cpu](https://github.com/hilda520530-cpu).

Guide the cat through a freshly generated maze with the three cat guides —
**Monday** 🎀 (burgundy bow tie, calm and steady), **Golden** 👓 (orange cat in
round glasses: "Play with me, please!") and **Blue** 👑 (grey cat in a purple
crown, tsundere princess) — collect ⭐🐟🧶 along the way, and reach the 🚪
**EXIT** in the far corner.

## How to play

- **Move:** arrow keys or `W`/`A`/`S`/`D`; or click any cell and the cat
  pathfinds its way there. On touch screens, swipe to step or tap a cell.
- **Explore:** the minimap starts covered in fog and fills in as you walk, so
  it remembers where you have been. Paw prints mark your trail on the board.
- **Timed and counted:** every run shows its time, step count, collectibles
  and level. A wrong turn costs both time and steps.
- **Hints:** 3 per level (`Space` or the ✨ button). A hint lights the golden
  route to the exit, but adds +10 seconds to your clock.
- **Levels & difficulty:** each level's maze grows; Easy / Normal / Hard change
  the starting size, fog radius, collectible count and how many loops the maze
  braids open. `P` pauses, `R` restarts, `H` shows help.
- **Settlement:** reaching the EXIT shows your time, steps versus the shortest
  route, collectibles, and a ★ rating.

Showcase states for screenshots: open `game/index.html?demo=1` for a mid-run
board with the hint route lit, or `?win=1` for the victory panel.

## Run it

The game is plain static files with no build step and no network requests —
every script it loads lives under `game/`. Serve the folder with any static
server, for example:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

## Layout

- `game/index.html` — page, layout and styles; loads `game/src/main.js`
- `game/src/maze.js` — maze generation (depth-first carving + braiding),
  shortest-path route finding, collectible placement
- `game/src/render.js` — canvas drawing: board, EXIT, fog, minimap
- `game/src/guides.js` — Monday, Golden and Blue's narration lines
- `game/src/audio.js` — synthesized WebAudio sound effects (no audio files)
- `game/src/main.js` — game controller: state, input, timer, hints, win
- `main.ts` — make.fun hand-in: copies `game/` and `screenshots/` to
  `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `screenshots/` — 3–4 screenshots of the game (first by name is the cover)

## License

MIT — see [LICENSE](LICENSE).
