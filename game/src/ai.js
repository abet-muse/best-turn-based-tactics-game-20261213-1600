// ai.js — the Ashen Horde's brain. Each enemy, on its activation, scores every
// tile it can reach by (can it strike a Banner unit, how weak is that unit, is
// the tile safe) and walks to the best one, then strikes the weakest target in
// range — preferring a kill, then the lowest hit chance cost. Gorath holds the
// fort until a Banner unit crosses the river, then advances.

import { computeMoveRange, attackableTargets, manhattan } from './board.js';
import { forecast } from './units.js';

function scoreDestination(state, enemy, col, row) {
  const savedCol = enemy.col;
  const savedRow = enemy.row;
  enemy.col = col;
  enemy.row = row;
  const targets = attackableTargets(state, enemy);
  enemy.col = savedCol;
  enemy.row = savedRow;
  if (targets.length === 0) {
    // No shot from here: prefer closing on the nearest Banner unit, and prefer
    // standing on cover (forest/fort) while doing it.
    let nearest = Infinity;
    for (const u of state.units) {
      if (u.alive && u.side === 'player') nearest = Math.min(nearest, manhattan(col, row, u.col, u.row));
    }
    return 10 - nearest;
  }
  let best = -Infinity;
  for (const target of targets) {
    const fc = forecast(enemy, target, null);
    let score = fc.dmg * 2 + (fc.lethal ? 60 : 0) + (30 - target.hp);
    if (target.clsKey === 'cleric' || target.clsKey === 'mage') score += 8;
    best = Math.max(best, score);
  }
  return 100 + best;
}

// Plan one enemy activation: returns { col, row, target|null }.
export function planEnemyActivation(state, enemy) {
  const holdsFort = enemy.clsKey === 'gorath' && !state.riverCrossed;
  const range = computeMoveRange(state, enemy);
  let bestTile = { col: enemy.col, row: enemy.row };
  let bestScore = -Infinity;
  const tiles = holdsFort ? [{ col: enemy.col, row: enemy.row }] : [...range.keys()].map((k) => {
    const [c, r] = k.split(',').map(Number);
    return { col: c, row: r };
  });
  tiles.push({ col: enemy.col, row: enemy.row });
  for (const tile of tiles) {
    const score = scoreDestination(state, enemy, tile.col, tile.row) - manhattan(enemy.col, enemy.row, tile.col, tile.row) * 0.01;
    if (score > bestScore) {
      bestScore = score;
      bestTile = tile;
    }
  }
  const savedCol = enemy.col;
  const savedRow = enemy.row;
  enemy.col = bestTile.col;
  enemy.row = bestTile.row;
  const targets = attackableTargets(state, enemy);
  enemy.col = savedCol;
  enemy.row = savedRow;
  let target = null;
  let targetScore = -Infinity;
  for (const t of targets) {
    const fc = forecast(enemy, t, null);
    const score = (fc.lethal ? 1000 : 0) + fc.dmg * 3 - t.hp;
    if (score > targetScore) {
      targetScore = score;
      target = t;
    }
  }
  return { col: bestTile.col, row: bestTile.row, target };
}
