// Cat Maze Adventure — game controller.
//
// Owns the run state (level, timer, steps, collectibles, hints), keyboard /
// mouse / touch input, click-to-walk pathfinding, pause and difficulty, the
// victory settlement, and the ?demo=1 / ?win=1 showcase states used for
// screenshots. Maze maths lives in maze.js, drawing in render.js, the cat
// guides in guides.js and synthesized sound in audio.js.

import { canStep, cellKey, directionBetween, generateMaze, placeCollectibles, shortestPath } from "./maze.js";
import { drawBoard, drawMinimap } from "./render.js";
import { guideLine } from "./guides.js";
import { createSoundBoard } from "./audio.js";

const $ = (id) => document.getElementById(id);
const boardCanvas = $("maze");
const miniCanvas = $("minimap");
const boardCtx = boardCanvas.getContext("2d");
const miniCtx = miniCanvas.getContext("2d");
const sound = createSoundBoard();

const DIFFICULTIES = {
  easy: { baseSize: 13, fogRadius: 3, itemCount: 3, braidChance: 0.35, label: "簡單" },
  normal: { baseSize: 17, fogRadius: 2, itemCount: 3, braidChance: 0.22, label: "普通" },
  hard: { baseSize: 21, fogRadius: 2, itemCount: 5, braidChance: 0.12, label: "困難" },
};
const ITEM_ICONS = ["⭐", "🐟", "🧶", "🔔", "🎁"];
const HINTS_PER_LEVEL = 3;
const HINT_TIME_PENALTY_MS = 10000;
const WALK_STEP_MS = 130;

const state = {
  level: 1,
  maze: null,
  player: { x: 0, y: 0 },
  playerDraw: { x: 0, y: 0 },
  exit: { x: 0, y: 0 },
  items: [],
  explored: new Set(),
  trail: new Set(),
  hintCells: [],
  hintsLeft: HINTS_PER_LEVEL,
  steps: 0,
  collected: 0,
  paused: false,
  finished: false,
  startedAt: null,
  bankedMs: 0,
  guideTurn: 0,
  autoPath: [],
  autoTimer: null,
};

function difficulty() {
  return DIFFICULTIES[$("difficulty").value] || DIFFICULTIES.normal;
}

function toast(message) {
  $("toast").textContent = message;
}

function sayGuide(event) {
  toast(guideLine(event, state.guideTurn));
  state.guideTurn++;
}

// Reveal the fog around the cat; the minimap fills from this same set.
function revealAroundPlayer() {
  const fog = difficulty().fogRadius;
  for (let dy = -fog; dy <= fog; dy++) {
    for (let dx = -fog; dx <= fog; dx++) {
      const x = state.player.x + dx;
      const y = state.player.y + dy;
      if (x < 0 || y < 0 || x >= state.maze.cols || y >= state.maze.rows) continue;
      if (Math.abs(dx) + Math.abs(dy) <= fog + 1) state.explored.add(cellKey(x, y));
    }
  }
}

function startLevel() {
  const diff = difficulty();
  const size = Math.min(diff.baseSize + (state.level - 1) * 2, 31);
  state.maze = generateMaze(size, size, diff.braidChance);
  state.player = { x: 0, y: 0 };
  state.playerDraw = { x: 0, y: 0 };
  state.exit = { x: size - 1, y: size - 1 };
  state.items = placeCollectibles(state.maze, diff.itemCount, ITEM_ICONS, state.exit);
  state.explored = new Set();
  state.trail = new Set([cellKey(0, 0)]);
  state.hintCells = [];
  state.hintsLeft = HINTS_PER_LEVEL;
  state.steps = 0;
  state.collected = 0;
  state.paused = false;
  state.finished = false;
  state.bankedMs = 0;
  state.startedAt = Date.now();
  stopAutoWalk();
  revealAroundPlayer();
  $("btn-pause").textContent = "⏸ 暫停";
  $("overlay-win").classList.remove("show");
  updateHintButton();
  sayGuide("start");
  updateStats();
  draw();
}

function elapsedMs() {
  if (state.startedAt === null) return state.bankedMs;
  if (state.paused || state.finished) return state.bankedMs;
  return state.bankedMs + (Date.now() - state.startedAt);
}

function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return minutes + ":" + seconds;
}

function updateStats() {
  $("stat-time").textContent = formatTime(elapsedMs());
  $("stat-steps").textContent = String(state.steps);
  $("stat-items").textContent = state.collected + " / " + state.items.length;
  $("stat-level").textContent = String(state.level);
}

function updateHintButton() {
  const button = $("btn-hint");
  button.textContent = "✨ 提示 ×" + state.hintsLeft;
  button.disabled = state.hintsLeft <= 0 || state.finished;
}

function draw() {
  drawBoard(boardCtx, boardCanvas, state);
  drawMinimap(miniCtx, miniCanvas, state);
}

// Smoothly glide the drawn cat toward its logical cell each animation frame.
function animatePlayer() {
  const dx = state.player.x - state.playerDraw.x;
  const dy = state.player.y - state.playerDraw.y;
  if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) {
    state.playerDraw.x += dx * 0.35;
    state.playerDraw.y += dy * 0.35;
    draw();
  }
  requestAnimationFrame(animatePlayer);
}

// One step in a compass direction. Returns false on a wall bump.
function stepPlayer(dir) {
  if (state.paused || state.finished) return false;
  if (!canStep(state.maze, state.player.x, state.player.y, dir)) {
    sound.bump();
    sayGuide("bump");
    return false;
  }
  const offsets = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  state.player.x += offsets[dir][0];
  state.player.y += offsets[dir][1];
  state.steps++;
  state.trail.add(cellKey(state.player.x, state.player.y));
  state.hintCells = [];
  revealAroundPlayer();
  sound.step();

  for (const item of state.items) {
    if (!item.got && item.x === state.player.x && item.y === state.player.y) {
      item.got = true;
      state.collected++;
      sound.collect();
      sayGuide("collect");
    }
  }

  updateStats();
  draw();
  if (state.player.x === state.exit.x && state.player.y === state.exit.y) {
    finishLevel();
  }
  return true;
}

function stopAutoWalk() {
  if (state.autoTimer !== null) {
    clearInterval(state.autoTimer);
    state.autoTimer = null;
  }
  state.autoPath = [];
}

// Click-to-walk: pathfind to the clicked cell, then step along the route.
function walkTo(targetX, targetY) {
  if (state.paused || state.finished) return;
  stopAutoWalk();
  state.autoPath = shortestPath(state.maze, state.player, { x: targetX, y: targetY });
  if (state.autoPath.length === 0) return;
  state.autoTimer = setInterval(() => {
    const next = state.autoPath.shift();
    if (!next) {
      stopAutoWalk();
      return;
    }
    const moved = stepPlayer(directionBetween(state.player, next));
    if (!moved || state.autoPath.length === 0) stopAutoWalk();
  }, WALK_STEP_MS);
}

// Spend one hint: light the golden route to the exit for a +10s time cost.
function useHint() {
  if (state.paused || state.finished || state.hintsLeft <= 0) return;
  state.hintsLeft--;
  // Bank the clock so far, add the penalty, then restart the running segment.
  state.bankedMs = elapsedMs() + HINT_TIME_PENALTY_MS;
  state.startedAt = Date.now();
  state.hintCells = shortestPath(state.maze, state.player, state.exit);
  sound.hint();
  sayGuide("hint");
  updateHintButton();
  updateStats();
  draw();
}

function finishLevel() {
  state.bankedMs = elapsedMs();
  state.finished = true;
  stopAutoWalk();
  state.playerDraw = { x: state.player.x, y: state.player.y };
  sound.win();
  const allCollected = state.collected === state.items.length;
  const stars = allCollected ? "★★★" : state.collected >= 1 ? "★★☆" : "★☆☆";
  const idealSteps = shortestPath(state.maze, { x: 0, y: 0 }, state.exit).length;
  $("win-title").textContent = "🎉 第 " + state.level + " 關過關了！ " + stars;
  $("win-detail").innerHTML =
    "Monday、Golden、Blue 一起走出迷宮啦！<br>" +
    "用時 <b>" + formatTime(elapsedMs()) + "</b> · 步數 <b>" + state.steps + "</b>" +
    "（最短路線 " + idealSteps + " 步）· 收集 <b>" + state.collected + " / " + state.items.length + "</b><br>" +
    guideLine("win", state.guideTurn);
  $("overlay-win").classList.add("show");
  updateHintButton();
  updateStats();
  draw();
}

function setPaused(next) {
  if (state.finished) return;
  if (next && !state.paused) {
    state.bankedMs = elapsedMs();
    state.paused = true;
    stopAutoWalk();
  } else if (!next && state.paused) {
    state.paused = false;
    state.startedAt = Date.now();
  }
  $("btn-pause").textContent = state.paused ? "▶ 繼續" : "⏸ 暫停";
  toast(state.paused ? "暫停中。Blue：哼，本公主先休息一下。👑" : "繼續冒險！");
  updateStats();
}

function nextLevel() {
  state.level++;
  startLevel();
}

// --- Input: keyboard, mouse click-to-walk, touch swipe / tap -------------

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  const directions = { arrowup: 0, w: 0, arrowright: 1, d: 1, arrowdown: 2, s: 2, arrowleft: 3, a: 3 };
  if (key in directions) {
    event.preventDefault();
    stopAutoWalk();
    stepPlayer(directions[key]);
  } else if (key === "p" || key === "escape") {
    setPaused(!state.paused);
  } else if (key === "r") {
    startLevel();
  } else if (key === "h") {
    $("overlay-help").classList.toggle("show");
  } else if (key === " ") {
    event.preventDefault();
    useHint();
  }
});

boardCanvas.addEventListener("click", (event) => {
  const rect = boardCanvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * state.maze.cols);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * state.maze.rows);
  if (x >= 0 && y >= 0 && x < state.maze.cols && y < state.maze.rows) walkTo(x, y);
});

let touchStart = null;
boardCanvas.addEventListener("touchstart", (event) => {
  const touch = event.changedTouches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });
boardCanvas.addEventListener("touchend", (event) => {
  if (!touchStart) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.x;
  const dy = touch.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; // a tap: click handles it
  event.preventDefault();
  stopAutoWalk();
  stepPlayer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
}, { passive: false });

// --- Controls --------------------------------------------------------------

$("btn-restart").addEventListener("click", startLevel);
$("btn-win-restart").addEventListener("click", startLevel);
$("btn-pause").addEventListener("click", () => setPaused(!state.paused));
$("btn-hint").addEventListener("click", useHint);
$("btn-help").addEventListener("click", () => $("overlay-help").classList.add("show"));
$("btn-help-close").addEventListener("click", () => $("overlay-help").classList.remove("show"));
$("btn-next").addEventListener("click", nextLevel);
$("btn-win-next").addEventListener("click", nextLevel);
$("btn-sound").addEventListener("click", () => {
  const muted = sound.toggleMuted();
  $("btn-sound").textContent = muted ? "🔇 靜音" : "🔊 音效";
});
$("difficulty").addEventListener("change", () => {
  state.level = 1;
  startLevel();
});

// --- Boot and showcase states ----------------------------------------------

startLevel();
setInterval(updateStats, 250);
requestAnimationFrame(animatePlayer);

// Screenshot helpers: ?demo=1 walks part of the solution and lights a hint so
// the board, EXIT, filling minimap, timer and steps all show mid-run;
// ?win=1 walks the whole solution to the victory settlement panel.
const params = new URLSearchParams(location.search);
if (params.get("demo") === "1") {
  const route = shortestPath(state.maze, state.player, state.exit);
  const take = Math.max(6, Math.floor(route.length * 0.45));
  let index = 0;
  const demoTimer = setInterval(() => {
    if (index >= take || index >= route.length) {
      clearInterval(demoTimer);
      if (!state.finished) useHint();
      return;
    }
    const next = route[index++];
    stepPlayer(directionBetween(state.player, next));
  }, 60);
}
if (params.get("win") === "1") {
  const route = shortestPath(state.maze, state.player, state.exit);
  for (const next of route) {
    stepPlayer(directionBetween(state.player, next));
    if (state.finished) break;
  }
}
