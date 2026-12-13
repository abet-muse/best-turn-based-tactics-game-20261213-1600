// input.js — the game itself: state, the player's click/keyboard flow
// (select -> move -> menu -> target -> forecast -> strike), terrain upkeep,
// the animated enemy phase driven by ai.js, and win/loss checks.

import { COLS, ROWS, TILE, BOARD_X, BOARD_Y } from './config.js';
import { computeMoveRange, computeMovePath, attackableTargets, healableTargets, tilesInAttackRange, terrainAt, unitAt } from './board.js';
import { createStartingUnits, forecast, resolveStrike, resolveHeal, usableSkill } from './units.js';
import { planEnemyActivation } from './ai.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export function createGame(seed = 7) {
  return {
    units: createStartingUnits(),
    rng: makeRng(seed),
    round: 1,
    phase: 'player',
    mode: 'select',
    selected: null,
    inspect: null,
    moveRange: null,
    attackTiles: null,
    targets: [],
    pendingSkill: null,
    forecastInfo: null,
    hover: null,
    hoverPath: null,
    hoverMenu: -1,
    menuOptions: [],
    uiRects: [],
    endTurnRect: null,
    floats: [],
    log: ['The Banner reaches Ashen Vale. Cross the river!', 'Select a blue unit to begin.'],
    riverCrossed: false,
    showTitle: false,
    enemyTimer: 0,
    enemyQueue: [],
  };
}

function logLine(state, line) {
  state.log.push(line);
  if (state.log.length > 30) state.log.shift();
}

function addFloats(state, events) {
  for (const ev of events) {
    const color = ev.type === 'miss' ? '#ffd34d' : ev.type === 'heal' ? '#7dff8a' : ev.type === 'fall' ? '#ff6a55' : '#ffffff';
    state.floats.push({ col: ev.unit.col, row: ev.unit.row, text: ev.text, color, age: 0 });
  }
}

export function tileFromPixel(px, py) {
  const col = Math.floor((px - BOARD_X) / TILE);
  const row = Math.floor((py - BOARD_Y) / TILE);
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return { col, row };
}

function clearSelection(state) {
  state.selected = null;
  state.hoverPath = null;
  state.moveRange = null;
  state.attackTiles = null;
  state.targets = [];
  state.pendingSkill = null;
  state.forecastInfo = null;
  state.mode = 'select';
}

function beginTargeting(state, skill) {
  const unit = state.selected;
  state.pendingSkill = skill;
  const atk = attackableTargets(state, unit);
  const heal = skill === 'Mend' ? healableTargets(state, unit) : [];
  state.targets = skill === 'Mend' ? heal : atk;
  state.attackTiles = tilesInAttackRange(unit);
  state.moveRange = null;
  state.mode = 'target';
  state.forecastInfo = null;
  if (state.targets.length === 0) {
    logLine(state, `No target in range for ${unit.name}.`);
    openMenu(state);
  }
}

function openMenu(state) {
  const unit = state.selected;
  const options = [];
  if (attackableTargets(state, unit).length > 0) options.push('Attack');
  const skill = usableSkill(state, unit, attackableTargets(state, unit), healableTargets(state, unit));
  if (skill) options.push(`Skill: ${skill}`);
  options.push('Wait');
  state.menuOptions = options;
  state.mode = 'menu';
  state.moveRange = null;
  state.attackTiles = null;
  state.targets = [];
  state.forecastInfo = null;
}

function finishUnitAction(state, unit) {
  unit.acted = true;
  if (unit === state.selected) clearSelection(state);
  checkBattleEnd(state);
  if (state.phase === 'player' && state.units.every((u) => !u.alive || u.side !== 'player' || u.acted)) {
    startEnemyPhase(state);
  }
}

export function performStrike(state, attacker, defender, skill) {
  const events = resolveStrike(state, attacker, defender, skill, state.rng);
  addFloats(state, events);
  const missed = events.some((e) => e.type === 'miss');
  const fell = events.some((e) => e.type === 'fall');
  if (missed) sfx.miss();
  else if (fell) sfx.fall();
  else sfx.strike();
  for (const ev of events) {
    if (ev.type === 'damage') logLine(state, `${attacker.name} hits ${defender.name} for ${ev.amount}.`);
    if (ev.type === 'miss') logLine(state, `${attacker.name} attacks ${defender.name}: ${ev.text}`);
    if (ev.type === 'fall') logLine(state, `${ev.unit.name} falls!`);
  }
  if (skill) attacker.skillUsed = true;
  finishUnitAction(state, attacker);
}

function performHeal(state, healer, target) {
  const events = resolveHeal(healer, target);
  addFloats(state, events);
  sfx.heal();
  logLine(state, `${healer.name} mends ${target.name} (+${events[0].amount} HP).`);
  healer.skillUsed = true;
  finishUnitAction(state, healer);
}

function checkBattleEnd(state) {
  const gorath = state.units.find((u) => u.clsKey === 'gorath');
  const enemiesAlive = state.units.some((u) => u.alive && u.side === 'enemy');
  const playersAlive = state.units.some((u) => u.alive && u.side === 'player');
  if ((gorath && !gorath.alive) || !enemiesAlive) {
    state.phase = 'won';
    sfx.victory();
    logLine(state, 'Victory! Ashen Vale is free.');
  } else if (!playersAlive) {
    state.phase = 'lost';
    sfx.defeat();
    logLine(state, 'Defeat — the Banner is broken.');
  }
}

function terrainUpkeep(state, unit) {
  const t = terrainAt(unit.col, unit.row);
  if (t && t.heal > 0 && unit.alive && unit.hp < unit.cls.hp) {
    const amount = Math.min(t.heal, unit.cls.hp - unit.hp);
    unit.hp += amount;
    state.floats.push({ col: unit.col, row: unit.row, text: `+${amount} HP (${t.name})`, color: '#7dff8a', age: 0 });
    logLine(state, `${unit.name} rests on the ${t.name} (+${amount} HP).`);
  }
}

export function startEnemyPhase(state) {
  if (state.phase !== 'player') return;
  clearSelection(state);
  state.phase = 'enemy';
  state.enemyQueue = state.units.filter((u) => u.alive && u.side === 'enemy');
  state.enemyTimer = 0.4;
  logLine(state, `— Enemy phase, round ${state.round} —`);
  sfx.turn();
}

function runOneEnemy(state, enemy) {
  terrainUpkeep(state, enemy);
  const plan = planEnemyActivation(state, enemy);
  enemy.col = plan.col;
  enemy.row = plan.row;
  if (plan.target) {
    const events = resolveStrike(state, enemy, plan.target, null, state.rng);
    addFloats(state, events);
    if (events.some((e) => e.type === 'miss')) sfx.miss();
    else if (events.some((e) => e.type === 'fall')) sfx.fall();
    else sfx.strike();
    for (const ev of events) {
      if (ev.type === 'damage') logLine(state, `${enemy.name} hits ${plan.target.name} for ${ev.amount}.`);
      if (ev.type === 'miss') logLine(state, `${enemy.name} attacks ${plan.target.name}: ${ev.text}`);
      if (ev.type === 'fall') logLine(state, `${ev.unit.name} falls!`);
    }
  }
  checkBattleEnd(state);
}

export function updateGame(state, dt) {
  for (const f of state.floats) f.age += dt;
  state.floats = state.floats.filter((f) => f.age < 1.6);
  if (state.phase === 'enemy') {
    state.enemyTimer -= dt;
    if (state.enemyTimer <= 0) {
      const next = state.enemyQueue.shift();
      if (next && next.alive) runOneEnemy(state, next);
      if (state.enemyQueue.length === 0 && state.phase === 'enemy') {
        state.phase = 'player';
        state.round += 1;
        for (const u of state.units) {
          if (u.side === 'player') {
            u.acted = false;
            u.defDown = 0;
            if (u.alive) terrainUpkeep(state, u);
          }
        }
        logLine(state, `— Player phase, round ${state.round} —`);
        sfx.turn();
      } else {
        state.enemyTimer = 0.55;
      }
    }
  }
  if (!state.riverCrossed && state.units.some((u) => u.alive && u.side === 'player' && u.row <= 3)) {
    state.riverCrossed = true;
    logLine(state, 'The Banner crosses the river — Gorath advances!');
  }
}

function selectUnit(state, unit) {
  state.selected = unit;
  state.inspect = unit;
  state.mode = 'select';
  state.moveRange = computeMoveRange(state, unit);
  state.attackTiles = null;
  state.targets = [];
  state.forecastInfo = null;
  sfx.select();
}

export function handleClick(state, px, py) {
  if (state.showTitle) { state.showTitle = false; return; }
  if (state.phase === 'won' || state.phase === 'lost') return;
  if (state.phase !== 'player') return;
  // Action menu first (it floats over the board).
  if (state.mode === 'menu') {
    for (const rect of state.uiRects) {
      if (px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h) {
        chooseMenuOption(state, rect.action);
        return;
      }
    }
  }
  // End Turn button.
  const btn = state.endTurnRect;
  if (btn && px >= btn.x && px <= btn.x + btn.w && py >= btn.y && py <= btn.y + btn.h) {
    startEnemyPhase(state);
    return;
  }
  const tile = tileFromPixel(px, py);
  if (!tile) { clearSelection(state); return; }
  const clicked = unitAt(state, tile.col, tile.row);
  if (clicked) state.inspect = clicked;
  if (state.mode === 'target') {
    const target = state.targets.find((t) => t.col === tile.col && t.row === tile.row);
    if (target) {
      if (state.forecastInfo && state.forecastInfo.defender === target) {
        if (state.pendingSkill === 'Mend') performHeal(state, state.selected, target);
        else performStrike(state, state.selected, target, state.pendingSkill);
      } else if (state.pendingSkill === 'Mend') {
        state.forecastInfo = { attacker: state.selected, defender: target, heal: Math.min(9, target.cls.hp - target.hp), skill: 'Mend' };
      } else {
        const fc = forecast(state.selected, target, state.pendingSkill);
        state.forecastInfo = { attacker: state.selected, defender: target, ...fc };
      }
      return;
    }
    openMenu(state);
    return;
  }
  if (state.mode === 'menu') { openMenu(state); return; }
  // Selection / movement.
  if (clicked && clicked.side === 'player' && !clicked.acted) {
    selectUnit(state, clicked);
    return;
  }
  if (state.selected && state.moveRange && state.moveRange.has(`${tile.col},${tile.row}`) && !clicked) {
    state.selected.col = tile.col;
    state.selected.row = tile.row;
    state.selected.moved = true;
    sfx.move();
    openMenu(state);
    return;
  }
  if (!clicked) clearSelection(state);
}

export function chooseMenuOption(state, action) {
  const unit = state.selected;
  if (!unit) return;
  if (action === 'Attack') beginTargeting(state, null);
  else if (action.startsWith('Skill:')) beginTargeting(state, action.slice('Skill: '.length));
  else if (action === 'Wait') { logLine(state, `${unit.name} waits.`); finishUnitAction(state, unit); }
}

export function handleHover(state, px, py) {
  const tile = tileFromPixel(px, py);
  state.hover = tile;
  // Path preview: while a unit is selected and the pointer rests on a tile it
  // can reach, show the exact route the move would take.
  state.hoverPath = null;
  if (tile && state.selected && state.mode === 'select' && state.moveRange && state.moveRange.has(`${tile.col},${tile.row}`)) {
    state.hoverPath = computeMovePath(state, state.selected, tile.col, tile.row);
  }
  state.hoverMenu = -1;
  for (let i = 0; i < state.uiRects.length; i++) {
    const r = state.uiRects[i];
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) state.hoverMenu = i;
  }
  if (tile) {
    const u = unitAt(state, tile.col, tile.row);
    if (u) state.inspect = u;
    if (state.mode === 'target' && state.selected) {
      const target = state.targets.find((t) => t.col === tile.col && t.row === tile.row);
      if (target && state.pendingSkill !== 'Mend') {
        const fc = forecast(state.selected, target, state.pendingSkill);
        state.forecastInfo = { attacker: state.selected, defender: target, ...fc };
      } else if (target && state.pendingSkill === 'Mend') {
        state.forecastInfo = { attacker: state.selected, defender: target, heal: Math.min(9, target.cls.hp - target.hp), skill: 'Mend' };
      }
    }
  }
}

export function handleKey(state, key) {
  if (state.showTitle && (key === 'Enter' || key === ' ')) { state.showTitle = false; return true; }
  if (key === 'Escape') {
    if (state.mode === 'target') openMenu(state);
    else clearSelection(state);
    return true;
  }
  if ((key === 'e' || key === 'E') && state.phase === 'player') { startEnemyPhase(state); return true; }
  return false;
}
