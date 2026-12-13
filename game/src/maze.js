// Maze generation and route finding for Cat Maze Adventure.
//
// A maze is a rectangular grid of cells. Each cell records its four walls in
// compass order (north, east, south, west); a passage exists exactly when the
// wall between two neighbouring cells has been knocked down on both sides.

export const DIRECTIONS = [
  { dx: 0, dy: -1, wall: 0, opposite: 2, name: "north" },
  { dx: 1, dy: 0, wall: 1, opposite: 3, name: "east" },
  { dx: 0, dy: 1, wall: 2, opposite: 0, name: "south" },
  { dx: -1, dy: 0, wall: 3, opposite: 1, name: "west" },
];

export function cellKey(x, y) {
  return x + "," + y;
}

function shuffled(list, random) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const held = copy[i];
    copy[i] = copy[j];
    copy[j] = held;
  }
  return copy;
}

// Carve a perfect maze with an iterative depth-first walk, then braid a few
// dead ends open so later levels offer genuine route choices (and wrong
// turns that loop back instead of stopping dead).
export function generateMaze(cols, rows, braidChance, random = Math.random) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: [true, true, true, true], visited: false });
    }
  }
  const at = (x, y) => cells[y * cols + x];
  const inside = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;

  const start = at(0, 0);
  start.visited = true;
  const stack = [start];
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRECTIONS.filter((dir) => {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      return inside(nx, ny) && !at(nx, ny).visited;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[Math.floor(random() * options.length)];
    const next = at(current.x + dir.dx, current.y + dir.dy);
    current.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.visited = true;
    stack.push(next);
  }

  // Braiding: knock through one extra wall at some dead ends.
  for (const cell of cells) {
    const wallCount = cell.walls.filter(Boolean).length;
    if (wallCount !== 3 || random() > braidChance) continue;
    const closed = DIRECTIONS.filter((dir) => {
      const nx = cell.x + dir.dx;
      const ny = cell.y + dir.dy;
      return cell.walls[dir.wall] && inside(nx, ny);
    });
    if (closed.length === 0) continue;
    const dir = shuffled(closed, random)[0];
    cell.walls[dir.wall] = false;
    at(cell.x + dir.dx, cell.y + dir.dy).walls[dir.opposite] = false;
  }

  return { cols, rows, cells };
}

export function cellAt(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return null;
  return maze.cells[y * maze.cols + x];
}

// Can the cat step from (x, y) in direction index dir (0=N, 1=E, 2=S, 3=W)?
export function canStep(maze, x, y, dir) {
  const cell = cellAt(maze, x, y);
  if (!cell || cell.walls[dir]) return false;
  const step = DIRECTIONS[dir];
  return cellAt(maze, x + step.dx, y + step.dy) !== null;
}

export function directionBetween(from, to) {
  if (to.x === from.x + 1) return 1;
  if (to.x === from.x - 1) return 3;
  if (to.y === from.y + 1) return 2;
  return 0;
}

// Breadth-first shortest route from start to target, as the list of cells to
// step onto (start excluded, target included). Empty when already there or
// unreachable, which a carved maze never is.
export function shortestPath(maze, start, target) {
  const cameFrom = new Map();
  const queue = [{ x: start.x, y: start.y }];
  cameFrom.set(cellKey(start.x, start.y), null);
  while (queue.length > 0) {
    const current = queue.shift();
    if (current.x === target.x && current.y === target.y) break;
    for (let dir = 0; dir < 4; dir++) {
      if (!canStep(maze, current.x, current.y, dir)) continue;
      const step = DIRECTIONS[dir];
      const next = { x: current.x + step.dx, y: current.y + step.dy };
      const key = cellKey(next.x, next.y);
      if (cameFrom.has(key)) continue;
      cameFrom.set(key, current);
      queue.push(next);
    }
  }
  if (!cameFrom.has(cellKey(target.x, target.y))) return [];
  const path = [];
  let cursor = { x: target.x, y: target.y };
  while (cursor && !(cursor.x === start.x && cursor.y === start.y)) {
    path.unshift(cursor);
    cursor = cameFrom.get(cellKey(cursor.x, cursor.y));
  }
  return path;
}

// Scatter collectibles away from the entrance so a run must detour for them.
export function placeCollectibles(maze, count, icons, exit, random = Math.random) {
  const taken = new Set([cellKey(0, 0), cellKey(exit.x, exit.y)]);
  const items = [];
  let guard = 0;
  while (items.length < count && guard < 4000) {
    guard++;
    const x = Math.floor(random() * maze.cols);
    const y = Math.floor(random() * maze.rows);
    if (taken.has(cellKey(x, y))) continue;
    if (x + y < Math.floor(maze.cols / 2)) continue;
    taken.add(cellKey(x, y));
    items.push({ x, y, icon: icons[items.length % icons.length], got: false });
  }
  return items;
}
