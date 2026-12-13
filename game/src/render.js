// Canvas rendering for Cat Maze Adventure: the big board and the fogged
// exploration minimap. Both draw from the same plain state object, so a
// screenshot always shows the maze, the marked EXIT, the map filling in as
// the cat explores, and the hint route when one is lit.

import { cellAt, cellKey } from "./maze.js";

const PALETTE = {
  floorA: "#fff6df",
  floorB: "#ffeecb",
  fog: "rgba(70,52,110,.20)",
  wall: "#4a2f6b",
  exitGlow: "#ffe1a8",
  exitText: "#8a4b00",
  hint: "rgba(232,184,75,.85)",
  paw: "rgba(122,31,53,.35)",
  playerRing: "#c98a12",
  mapBg: "#241a3d",
  mapFloor: "#8f7cc9",
  mapExit: "#e8b84b",
  mapPlayer: "#ffd34d",
};

function drawEmoji(ctx, glyph, cx, cy, size) {
  ctx.font = Math.floor(size) + "px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(glyph, cx, cy);
}

// Draw the main maze board. `view` carries the maze, exit, items, explored
// set, paw trail, hint cells and the player's smoothed draw position.
export function drawBoard(ctx, canvas, view) {
  const { maze, exit, items, explored, trail, hintCells, playerDraw } = view;
  const width = canvas.width;
  const height = canvas.height;
  const cw = width / maze.cols;
  const ch = height / maze.rows;
  const cellSize = Math.min(cw, ch);

  ctx.clearRect(0, 0, width, height);

  // Checkerboard floor, dimmed where the fog of exploration still lies.
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.floorA : PALETTE.floorB;
      ctx.fillRect(x * cw, y * ch, cw, ch);
      if (!explored.has(cellKey(x, y))) {
        ctx.fillStyle = PALETTE.fog;
        ctx.fillRect(x * cw, y * ch, cw, ch);
      }
    }
  }

  // Paw-print trail over cells the cat has actually walked.
  ctx.fillStyle = PALETTE.paw;
  for (const key of trail) {
    const [x, y] = key.split(",").map(Number);
    ctx.beginPath();
    ctx.arc((x + 0.5) * cw, (y + 0.62) * ch, cellSize * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }

  // The golden hint route, when lit, drawn as a dotted path to the exit.
  if (hintCells.length > 0) {
    ctx.strokeStyle = PALETTE.hint;
    ctx.lineWidth = Math.max(3, cellSize * 0.16);
    ctx.lineCap = "round";
    ctx.setLineDash([0.1, cellSize * 0.42]);
    ctx.beginPath();
    ctx.moveTo((playerDraw.x + 0.5) * cw, (playerDraw.y + 0.5) * ch);
    for (const cell of hintCells) {
      ctx.lineTo((cell.x + 0.5) * cw, (cell.y + 0.5) * ch);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Exit: a glowing doorway cell, always labelled so it reads at a glance.
  ctx.fillStyle = PALETTE.exitGlow;
  ctx.fillRect(exit.x * cw + 2, exit.y * ch + 2, cw - 4, ch - 4);
  drawEmoji(ctx, "🚪", (exit.x + 0.5) * cw, (exit.y + 0.42) * ch, cellSize * 0.72);
  ctx.fillStyle = PALETTE.exitText;
  ctx.font = "bold " + Math.max(10, Math.floor(cw * 0.3)) + "px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", (exit.x + 0.5) * cw, (exit.y + 0.85) * ch);

  // Entrance marker at the top-left corner where every run begins.
  drawEmoji(ctx, "🏁", 0.5 * cw, 0.5 * ch, cellSize * 0.55);

  // Collectibles still waiting in the maze.
  for (const item of items) {
    if (item.got) continue;
    drawEmoji(ctx, item.icon, (item.x + 0.5) * cw, (item.y + 0.55) * ch, cellSize * 0.72);
  }

  // Walls last, so corridors read instantly over floor, trail and hint.
  ctx.strokeStyle = PALETTE.wall;
  ctx.lineWidth = Math.max(3, cw * 0.13);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const cell = cellAt(maze, x, y);
      const px = x * cw;
      const py = y * ch;
      if (cell.walls[0]) { ctx.moveTo(px, py); ctx.lineTo(px + cw, py); }
      if (cell.walls[3]) { ctx.moveTo(px, py); ctx.lineTo(px, py + ch); }
      if (y === maze.rows - 1 && cell.walls[2]) { ctx.moveTo(px, py + ch); ctx.lineTo(px + cw, py + ch); }
      if (x === maze.cols - 1 && cell.walls[1]) { ctx.moveTo(px + cw, py); ctx.lineTo(px + cw, py + ch); }
    }
  }
  ctx.stroke();

  // The cat, in a white medallion so it pops against any floor.
  const px = (playerDraw.x + 0.5) * cw;
  const py = (playerDraw.y + 0.5) * ch;
  ctx.beginPath();
  ctx.arc(px, py, cellSize * 0.44, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.playerRing;
  ctx.stroke();
  drawEmoji(ctx, "🐱", px, py + 1, cellSize * 0.72);
}

// Draw the exploration minimap: only explored cells are filled in, so the
// map visibly grows as the run goes on. Exit and collectibles appear once
// their cell has been explored.
export function drawMinimap(ctx, canvas, view) {
  const { maze, exit, items, explored, player } = view;
  const width = canvas.width;
  const height = canvas.height;
  const cw = width / maze.cols;
  const ch = height / maze.rows;
  const cellSize = Math.min(cw, ch);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = PALETTE.mapBg;
  ctx.fillRect(0, 0, width, height);

  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!explored.has(cellKey(x, y))) continue;
      ctx.fillStyle = x === exit.x && y === exit.y ? PALETTE.mapExit : PALETTE.mapFloor;
      ctx.fillRect(x * cw + 0.5, y * ch + 0.5, cw - 1, ch - 1);
    }
  }

  for (const item of items) {
    if (item.got || !explored.has(cellKey(item.x, item.y))) continue;
    drawEmoji(ctx, "⭐", (item.x + 0.5) * cw, (item.y + 0.55) * ch, cellSize * 1.15);
  }
  if (explored.has(cellKey(exit.x, exit.y))) {
    drawEmoji(ctx, "🚪", (exit.x + 0.5) * cw, (exit.y + 0.55) * ch, cellSize * 1.15);
  }

  ctx.beginPath();
  ctx.arc((player.x + 0.5) * cw, (player.y + 0.5) * ch, Math.max(4, cw * 0.42), 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.mapPlayer;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
}
