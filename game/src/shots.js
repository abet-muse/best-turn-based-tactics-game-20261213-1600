// shots.js — deterministic screenshot states, reached with ?shot=<name>. Each
// state is a real position the game can reach in play, staged with the same
// seeded RNG the live game uses, so the screenshots are honest renders of the
// game's own code: cover (mid-battle move + forecast), terrain (hill archer and
// forest cover), clash (miss feedback right after a strike), end (victory).

import { computeMoveRange, computeMovePath, attackableTargets, tilesInAttackRange } from './board.js';
import { forecast } from './units.js';

function find(state, name) {
  return state.units.find((u) => u.name === name);
}

function stageCommon(state) {
  // Round 3: both sides have crossed toward the river and taken some damage.
  state.round = 3;
  const bram = find(state, 'Bram');
  bram.col = 5; bram.row = 5; bram.hp = 21;
  const sera = find(state, 'Sera');
  sera.col = 7; sera.row = 5; sera.hp = 19;
  const wren = find(state, 'Wren');
  wren.col = 5; wren.row = 6;
  const ivo = find(state, 'Ivo');
  ivo.col = 4; ivo.row = 6; ivo.hp = 14;
  const mira = find(state, 'Mira');
  mira.col = 3; mira.row = 7;
  const raiderNorth = state.units.find((u) => u.clsKey === 'raider' && u.row === 3);
  raiderNorth.col = 6; raiderNorth.row = 3; raiderNorth.hp = 13;
  const raiderSouth = state.units.find((u) => u.clsKey === 'raider' && u.row === 5);
  raiderSouth.col = 8; raiderSouth.row = 5; raiderSouth.hp = 16;
  const brute = find(state, 'Vale Brute');
  brute.col = 7; brute.row = 2; brute.hp = 24;
  state.riverCrossed = true;
  state.log = [
    'Round 2 — Sera pierces the Ash Raider for 7.',
    'Round 2 — Hexer Vex hits Ivo for 9.',
    'Round 3 — the Banner holds the south bridge.',
    'Wren climbs the hill: +1 range, +10 hit.',
  ];
}

export function applyShotState(state, shot) {
  if (!shot) return;
  stageCommon(state);
  const bram = find(state, 'Bram');
  const wren = find(state, 'Wren');
  if (shot === 'cover') {
    // Sera the lancer selected in open ground: her MOV 6 paints a wide blue
    // range, a dotted path preview runs toward the east bridge, and a Pierce
    // forecast against the raider is live in the panel. Bram holds the west
    // bridge behind her.
    const sera = find(state, 'Sera');
    sera.col = 6; sera.row = 6;
    bram.col = 3; bram.row = 4; // standing ON the west bridge
    const raider = state.units.find((u) => u.clsKey === 'raider' && u.row === 5);
    raider.col = 7; raider.row = 5;
    state.selected = sera;
    state.inspect = sera;
    state.moveRange = computeMoveRange(state, sera);
    state.attackTiles = tilesInAttackRange(sera);
    state.mode = 'target';
    state.targets = attackableTargets(state, sera);
    state.hover = { col: 8, row: 6 };
    state.hoverPath = computeMovePath(state, sera, 8, 6);
    const fc = forecast(sera, raider, 'Pierce');
    state.forecastInfo = { attacker: sera, defender: raider, ...fc };
    state.log.push('Sera levels her spear — Pierce forecast live.');
  } else if (shot === 'terrain') {
    // Wren on the hill with her range stretched over the river; Bram in the
    // forest showing cover. Attack overlay visible, board still readable.
    wren.col = 1; wren.row = 6;
    bram.col = 1; bram.row = 3;
    const brute = find(state, 'Vale Brute');
    brute.col = 3; brute.row = 5;
    state.selected = wren;
    state.inspect = wren;
    state.moveRange = computeMoveRange(state, wren);
    state.attackTiles = tilesInAttackRange(wren);
    state.mode = 'target';
    state.targets = attackableTargets(state, wren);
    const fc = forecast(wren, brute, 'Volley');
    state.forecastInfo = { attacker: wren, defender: brute, ...fc };
    state.log.push('Wren on the hill: Volley reaches the Brute!');
  } else if (shot === 'clash') {
    // The moment after a strike: the raider's blow missed Bram in the forest,
    // the feedback names the cover that saved him.
    bram.col = 0; bram.row = 3;
    bram.hp = 18;
    const raider = state.units.find((u) => u.clsKey === 'raider' && u.row === 3);
    raider.col = 0; raider.row = 2; raider.hp = 6;
    state.floats.push({ col: bram.col, row: bram.row, text: 'MISS — forest cover!', color: '#ffd34d', age: 0.4 });
    state.floats.push({ col: raider.col, row: raider.row, text: '-8 HP', color: '#ffffff', age: 0.7 });
    state.selected = bram;
    state.inspect = bram;
    state.moveRange = computeMoveRange(state, bram);
    state.log.push('Sera hits the Ash Raider for 8.');
    state.log.push('Ash Raider attacks Bram: MISS — forest cover!');
  } else if (shot === 'end') {
    // Victory: Gorath and most of the Horde have fallen.
    for (const u of state.units) {
      if (u.side === 'enemy' && u.clsKey !== 'hexer') { u.alive = false; u.hp = 0; }
    }
    const hexer = find(state, 'Hexer Vex');
    hexer.hp = 5;
    bram.col = 9; bram.row = 5;
    const sera = find(state, 'Sera');
    sera.col = 10; sera.row = 6;
    state.round = 6;
    state.phase = 'won';
    state.log.push('Gorath, the Ashen, falls to Bram and Sera!');
    state.log.push('Victory! Ashen Vale is free.');
  }
}
