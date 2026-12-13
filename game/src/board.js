// board.js — the grid: terrain lookup, occupancy, Dijkstra movement ranges and
// attack-range computation. Pure functions over a state object; no drawing, no
// DOM. Movement honours terrain cost and cannot pass through any unit; attacks
// use Manhattan distance inside the class band, stretched by a hill.

import { COLS, ROWS, MAP_ROWS, TERRAIN } from './config.js';

export function terrainAt(col, row) {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return TERRAIN[MAP_ROWS[row][col]];
}

export function terrainKeyAt(col, row) {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return MAP_ROWS[row][col];
}

export function inBounds(col, row) {
  return col >= 0 && row >= 0 && col < COLS && row < ROWS;
}

export function unitAt(state, col, row) {
  return state.units.find((u) => u.alive && u.col === col && u.row === row) || null;
}

export function manhattan(aCol, aRow, bCol, bRow) {
  return Math.abs(aCol - bCol) + Math.abs(aRow - bRow);
}

// Every tile `unit` can end its move on, keyed "col,row" -> movement points left.
// Enemy-occupied tiles are walls; ally-occupied tiles can be passed but not held.
export function computeMoveRange(state, unit) {
  const best = new Map();
  const key = (c, r) => `${c},${r}`;
  best.set(key(unit.col, unit.row), unit.cls.mov);
  const queue = [{ col: unit.col, row: unit.row, left: unit.cls.mov }];
  while (queue.length > 0) {
    queue.sort((a, b) => b.left - a.left);
    const cur = queue.shift();
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = cur.col + dc;
      const nr = cur.row + dr;
      if (!inBounds(nc, nr)) continue;
      const terrain = terrainAt(nc, nr);
      if (!terrain || !Number.isFinite(terrain.cost)) continue;
      const occupant = unitAt(state, nc, nr);
      if (occupant && occupant.side !== unit.side) continue;
      const left = cur.left - terrain.cost;
      if (left < 0) continue;
      const k = key(nc, nr);
      if (best.has(k) && best.get(k) >= left) continue;
      best.set(k, left);
      queue.push({ col: nc, row: nr, left });
    }
  }
  // A unit may not end on an ally's tile.
  for (const k of [...best.keys()]) {
    const [c, r] = k.split(',').map(Number);
    const occupant = unitAt(state, c, r);
    if (occupant && occupant !== unit) best.delete(k);
  }
  return best;
}

// The actual step-by-step path a move would take: the same Dijkstra as
// computeMoveRange, but keeping each tile's parent so the route to one
// destination can be drawn as a preview line. Returns [] when unreachable.
export function computeMovePath(state, unit, destCol, destRow) {
  const key = (c, r) => `${c},${r}`;
  const best = new Map([[key(unit.col, unit.row), unit.cls.mov]]);
  const parent = new Map();
  const queue = [{ col: unit.col, row: unit.row, left: unit.cls.mov }];
  while (queue.length > 0) {
    queue.sort((a, b) => b.left - a.left);
    const cur = queue.shift();
    if (cur.col === destCol && cur.row === destRow) break;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = cur.col + dc;
      const nr = cur.row + dr;
      if (!inBounds(nc, nr)) continue;
      const terrain = terrainAt(nc, nr);
      if (!terrain || !Number.isFinite(terrain.cost)) continue;
      const occupant = unitAt(state, nc, nr);
      if (occupant && occupant.side !== unit.side) continue;
      const left = cur.left - terrain.cost;
      if (left < 0) continue;
      const k = key(nc, nr);
      if (best.has(k) && best.get(k) >= left) continue;
      best.set(k, left);
      parent.set(k, key(cur.col, cur.row));
      queue.push({ col: nc, row: nr, left });
    }
  }
  if (!best.has(key(destCol, destRow))) return [];
  const path = [];
  let k = key(destCol, destRow);
  while (k) {
    const [c, r] = k.split(',').map(Number);
    path.unshift({ col: c, row: r });
    if (c === unit.col && r === unit.row) break;
    k = parent.get(k);
  }
  return path;
}

// Tiles a unit could strike from a given tile (its own tile by default): every
// tile whose Manhattan distance falls in the class band. A hill under a ranged
// unit (minR >= 2 or maxR >= 2 with a band wider than melee) adds +1 max range.
export function effectiveMaxRange(unit, col = unit.col, row = unit.row) {
  const terrain = terrainAt(col, row);
  const bonus = terrain && unit.cls.maxR >= 2 ? terrain.rangeBonus : 0;
  return unit.cls.maxR + bonus;
}

export function tilesInAttackRange(unit, col = unit.col, row = unit.row) {
  const maxR = effectiveMaxRange(unit, col, row);
  const tiles = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const d = manhattan(col, row, c, r);
      if (d >= unit.cls.minR && d <= maxR) tiles.push({ col: c, row: r, dist: d });
    }
  }
  return tiles;
}

// Enemies `unit` can strike right now from where it stands.
export function attackableTargets(state, unit) {
  const maxR = effectiveMaxRange(unit);
  return state.units.filter((other) => {
    if (!other.alive || other.side === unit.side) return false;
    const d = manhattan(unit.col, unit.row, other.col, other.row);
    return d >= unit.cls.minR && d <= maxR;
  });
}

// Allies a cleric can heal right now.
export function healableTargets(state, unit) {
  const maxR = effectiveMaxRange(unit);
  return state.units.filter((other) => {
    if (!other.alive || other.side !== unit.side || other === unit) return false;
    if (other.hp >= other.cls.hp) return false;
    const d = manhattan(unit.col, unit.row, other.col, other.row);
    return d >= 1 && d <= maxR;
  });
}
