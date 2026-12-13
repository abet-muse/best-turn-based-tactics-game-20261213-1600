// render.js — every pixel of Ember Banner: the terrain board, the translucent
// move (blue) and attack (red) overlays that never hide the board, the unit
// silhouettes (one per class), the turn-order bar, the unit card, the damage
// forecast panel, the action menu, floating combat text and the end banners.

import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, TERRAIN, OBJECTIVE, GAME_TITLE } from './config.js';
import { terrainAt, terrainKeyAt, effectiveMaxRange } from './board.js';
import { turnOrder } from './units.js';

export function tileCenter(col, row) {
  return { x: BOARD_X + col * TILE + TILE / 2, y: BOARD_Y + row * TILE + TILE / 2 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTerrainTile(ctx, col, row) {
  const key = terrainKeyAt(col, row);
  const t = TERRAIN[key];
  const x = BOARD_X + col * TILE;
  const y = BOARD_Y + row * TILE;
  ctx.fillStyle = (col + row) % 2 === 0 ? t.color : t.dark;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.strokeStyle = 'rgba(20,26,18,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  ctx.save();
  if (key === 'F') {
    // Three pine triangles: forest = +30 evade cover.
    for (const [ox, oy, s] of [[18, 40, 1], [38, 46, 0.8], [50, 30, 0.65]]) {
      ctx.fillStyle = '#2c5c33';
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy - 22 * s);
      ctx.lineTo(x + ox - 11 * s, y + oy + 6 * s);
      ctx.lineTo(x + ox + 11 * s, y + oy + 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5a4230';
      ctx.fillRect(x + ox - 2, y + oy + 6 * s, 4, 6 * s);
    }
  } else if (key === 'H') {
    ctx.strokeStyle = 'rgba(90,72,40,0.75)';
    ctx.lineWidth = 2.5;
    for (const inset of [12, 22, 32]) {
      ctx.beginPath();
      ctx.moveTo(x + inset, y + TILE - inset - 6);
      ctx.lineTo(x + TILE / 2, y + inset - 4);
      ctx.lineTo(x + TILE - inset, y + TILE - inset - 6);
      ctx.stroke();
    }
  } else if (key === 'W') {
    ctx.strokeStyle = 'rgba(230,245,255,0.65)';
    ctx.lineWidth = 2;
    for (const oy of [20, 36, 52]) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const px = x + 8 + i * 14;
        const py = y + oy + (i % 2 === 0 ? -3 : 3);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (key === 'B') {
    ctx.fillStyle = '#8a6844';
    for (let i = 0; i < 5; i++) ctx.fillRect(x + 4, y + 6 + i * 13, TILE - 8, 8);
  } else if (key === 'V') {
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(x + 18, y + 30, 34, 24);
    ctx.fillStyle = '#b03a2e';
    ctx.beginPath();
    ctx.moveTo(x + 13, y + 32);
    ctx.lineTo(x + 35, y + 14);
    ctx.lineTo(x + 57, y + 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(x + 30, y + 40, 10, 14);
  } else if (key === 'T') {
    ctx.fillStyle = '#6f6470';
    ctx.fillRect(x + 14, y + 22, 42, 34);
    for (const ox of [14, 30, 46]) ctx.fillRect(x + ox, y + 14, 10, 10);
    ctx.fillStyle = '#3f3840';
    ctx.fillRect(x + 29, y + 38, 12, 18);
  } else if (key === 'R') {
    ctx.fillStyle = 'rgba(120,96,58,0.35)';
    ctx.fillRect(x + 6, y + 28, TILE - 12, 3);
    ctx.fillRect(x + 6, y + 42, TILE - 12, 3);
  }
  ctx.restore();
}

function drawUnitFigure(ctx, unit, cx, cy) {
  const c = unit.cls.color;
  const big = unit.clsKey === 'brute' || unit.clsKey === 'gorath';
  const s = big ? 1.18 : 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (!unit.alive) { ctx.restore(); return; }
  // Faction base ring: blue for the Banner, red for the Horde.
  ctx.beginPath();
  ctx.ellipse(0, 24, 24, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = unit.side === 'player' ? 'rgba(46,110,255,0.85)' : 'rgba(235,60,40,0.85)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#10131a';
  ctx.stroke();
  if (unit.acted && unit.side === 'player') ctx.globalAlpha = 0.55;
  // Body robe / armour block, distinct per class below.
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(-13, 24);
  ctx.lineTo(-9, -6);
  ctx.quadraticCurveTo(0, -14, 9, -6);
  ctx.lineTo(13, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,10,14,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Head.
  ctx.beginPath();
  ctx.arc(0, -16, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f0c8a0';
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#20242e';
  if (unit.clsKey === 'knight') {
    ctx.strokeStyle = '#dfe6f2';
    ctx.beginPath(); ctx.moveTo(-16, 4); ctx.lineTo(-16, 20); ctx.lineTo(-4, 20); ctx.lineTo(-4, 4); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -14); ctx.lineTo(20, 8); ctx.stroke();
  } else if (unit.clsKey === 'lancer') {
    ctx.beginPath(); ctx.moveTo(10, 18); ctx.lineTo(24, -24); ctx.stroke();
    ctx.fillStyle = '#e8ecf4';
    ctx.beginPath(); ctx.moveTo(24, -24); ctx.lineTo(18, -12); ctx.lineTo(26, -14); ctx.closePath(); ctx.fill();
  } else if (unit.clsKey === 'archer') {
    ctx.beginPath(); ctx.arc(14, 0, 13, -1.1, 1.1); ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(19.5, -11); ctx.lineTo(19.5, 11); ctx.stroke();
  } else if (unit.clsKey === 'mage') {
    ctx.fillStyle = '#5b3a8a';
    ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(0, -36); ctx.lineTo(11, -19); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, 20); ctx.lineTo(18, -18); ctx.stroke();
    ctx.beginPath(); ctx.arc(18, -21, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#ff9a3c'; ctx.fill();
  } else if (unit.clsKey === 'cleric') {
    ctx.beginPath(); ctx.moveTo(14, 20); ctx.lineTo(14, -16); ctx.stroke();
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(8, -10); ctx.lineTo(20, -10); ctx.moveTo(14, -16); ctx.lineTo(14, -4); ctx.stroke();
  } else if (unit.clsKey === 'raider') {
    ctx.beginPath(); ctx.moveTo(12, -8); ctx.lineTo(22, 6); ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath(); ctx.arc(23, 8, 6, 0.6, 3.4); ctx.fill();
  } else if (unit.clsKey === 'brute') {
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(14, -4); ctx.lineTo(24, 16); ctx.stroke();
  } else if (unit.clsKey === 'hexer') {
    ctx.fillStyle = '#3c2456';
    ctx.beginPath(); ctx.moveTo(-9, -18); ctx.quadraticCurveTo(0, -30, 10, -18); ctx.lineTo(7, -8); ctx.lineTo(-7, -8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -14, 4, 0, Math.PI * 2); ctx.fillStyle = '#b07fff'; ctx.fill();
  } else if (unit.clsKey === 'gorath') {
    ctx.strokeStyle = '#2a2d34';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, -20); ctx.lineTo(-15, -30); ctx.moveTo(8, -20); ctx.lineTo(15, -30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13, -6); ctx.lineTo(25, 14); ctx.stroke();
  }
  ctx.restore();
  // Class letter badge + name + HP bar.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(-22, -26, 9, 0, Math.PI * 2);
  ctx.fillStyle = unit.side === 'player' ? '#274b9f' : '#9f2b1e';
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(unit.cls.glyph.toUpperCase(), -22, -25);
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 3;
  const label = unit.clsKey === 'gorath' ? 'GORATH' : unit.name.split(' ')[0].toUpperCase();
  ctx.strokeText(label, 0, 33);
  ctx.fillText(label, 0, 33);
  // HP bar.
  const w = 46;
  const frac = Math.max(0, unit.hp / unit.cls.hp);
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(-w / 2, 40, w, 6);
  ctx.fillStyle = frac > 0.5 ? '#5ad06a' : frac > 0.25 ? '#e8c33c' : '#e04a3a';
  ctx.fillRect(-w / 2 + 1, 41, (w - 2) * frac, 4);
  ctx.restore();
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#171a21';
  ctx.fillRect(0, 0, 1280, 56);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(GAME_TITLE, 16, 20);
  ctx.fillStyle = '#e8ecf4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(OBJECTIVE, 16, 42);
  ctx.textAlign = 'right';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = state.phase === 'enemy' ? '#ff8a75' : '#8ab6ff';
  const phaseText = state.phase === 'won' ? 'VICTORY' : state.phase === 'lost' ? 'DEFEAT' : state.phase === 'enemy' ? 'ENEMY PHASE' : 'PLAYER PHASE';
  ctx.fillText(`Round ${state.round} — ${phaseText}`, 1264, 20);
  ctx.fillStyle = '#c8ccd4';
  ctx.font = '13px system-ui, sans-serif';
  const alive = (side) => state.units.filter((u) => u.alive && u.side === side).length;
  ctx.fillText(`Banner ${alive('player')} standing · Horde ${alive('enemy')} standing`, 1264, 42);
}

function drawTurnOrder(ctx, state, x, y, w) {
  ctx.fillStyle = '#1d212b';
  roundRect(ctx, x, y, w, 126);
  ctx.fill();
  ctx.strokeStyle = '#3a4152';
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TURN ORDER (by SPD)', x + 12, y + 18);
  const order = turnOrder(state.units);
  order.forEach((u, i) => {
    const cx = x + 24 + (i % 6) * 56;
    const cy = y + 46 + Math.floor(i / 6) * 46;
    const active = state.phase !== 'enemy' && u.side === 'player' && !u.acted && state.selected === u;
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fillStyle = u.cls.color;
    ctx.fill();
    ctx.lineWidth = active ? 3.5 : 1.5;
    ctx.strokeStyle = active ? '#ffe066' : u.side === 'player' ? '#5b8cff' : '#ff6a55';
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(u.cls.glyph.toUpperCase(), cx, cy + 1);
    ctx.font = '9px system-ui, sans-serif';
    ctx.fillStyle = u.alive ? '#c8ccd4' : '#666';
    ctx.fillText(u.name.split(' ')[0], cx, cy + 24);
    ctx.textAlign = 'left';
  });
}

function drawUnitCard(ctx, state, x, y, w) {
  const u = state.inspect || state.selected;
  ctx.fillStyle = '#1d212b';
  roundRect(ctx, x, y, w, 196);
  ctx.fill();
  ctx.strokeStyle = '#3a4152';
  ctx.stroke();
  ctx.textAlign = 'left';
  if (!u) {
    ctx.fillStyle = '#9aa3b5';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Click a blue Banner unit to select it.', x + 12, y + 26);
    ctx.fillText('Blue tiles = move · Red tiles = attack range.', x + 12, y + 48);
    ctx.fillText('Forest +30 evade · Hill +1 range · Village heals.', x + 12, y + 70);
    return;
  }
  ctx.fillStyle = u.side === 'player' ? '#8ab6ff' : '#ff8a75';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`${u.name} — ${u.cls.label}`, x + 12, y + 22);
  ctx.fillStyle = '#e8ecf4';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`HP ${u.hp}/${u.cls.hp}`, x + 12, y + 46);
  const t = terrainAt(u.col, u.row);
  const maxR = effectiveMaxRange(u);
  ctx.fillText(`MOV ${u.cls.mov}   RNG ${u.cls.minR}–${maxR}   ATK ${u.cls.atk}   DEF ${u.cls.def - (u.defDown || 0)}   SPD ${u.cls.spd}`, x + 12, y + 68);
  ctx.fillText(`Terrain: ${t ? t.name : '—'}${t && t.evade ? ` (+${t.evade} evade)` : ''}${t && t.heal ? ` (heals ${t.heal}/turn)` : ''}${t && t.rangeBonus ? ' (+1 range)' : ''}`, x + 12, y + 90);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Skill: ${u.cls.skill}${u.skillUsed ? ' (spent)' : ' — ready'}`, x + 12, y + 112);
  // HP bar wide.
  const frac = Math.max(0, u.hp / u.cls.hp);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x + 12, y + 124, w - 24, 10);
  ctx.fillStyle = frac > 0.5 ? '#5ad06a' : frac > 0.25 ? '#e8c33c' : '#e04a3a';
  ctx.fillRect(x + 12, y + 124, (w - 24) * frac, 10);
  ctx.fillStyle = '#9aa3b5';
  ctx.font = '12.5px system-ui, sans-serif';
  const hint = state.mode === 'target' ? 'Click a red-ringed enemy to see the forecast, click again to strike.'
    : state.mode === 'forecast' ? 'Forecast shown below — click the target again to strike, Esc to cancel.'
    : state.mode === 'menu' ? 'Choose Attack, Skill or Wait.'
    : 'Click a blue tile to move, then act. End Turn when done.';
  ctx.fillText(hint, x + 12, y + 156, w - 24);
  ctx.fillText('Keys: Esc cancel · E end turn · R restart · Enter start', x + 12, y + 178, w - 24);
}

function drawForecast(ctx, state, x, y, w) {
  const f = state.forecastInfo;
  ctx.fillStyle = f ? '#33231d' : '#1d212b';
  roundRect(ctx, x, y, w, 118);
  ctx.fill();
  ctx.strokeStyle = f ? '#e07b2a' : '#3a4152';
  ctx.stroke();
  ctx.textAlign = 'left';
  if (!f) {
    ctx.fillStyle = '#9aa3b5';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('DAMAGE FORECAST', x + 12, y + 20);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Hover or click an enemy in range and the', x + 12, y + 44);
    ctx.fillText('exact damage, hit % and crit % appear here', x + 12, y + 64);
    ctx.fillText('before you commit — no hidden numbers.', x + 12, y + 84);
    return;
  }
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`FORECAST — ${f.attacker.name} → ${f.defender.name}${f.skill ? ` (${f.skill})` : ''}`, x + 12, y + 20);
  ctx.fillStyle = '#e8ecf4';
  ctx.font = '15px system-ui, sans-serif';
  if (f.heal) {
    ctx.fillText(`MEND: restores ${f.heal} HP to ${f.defender.name}.`, x + 12, y + 46);
  } else {
    ctx.fillText(`DMG ${f.dmg}${f.splash ? ` (+${f.splash} splash)` : ''}   HIT ${f.hit}%   CRIT ${f.crit}%`, x + 12, y + 46);
    ctx.fillText(f.lethal ? 'This strike will fell the target!' : `${f.defender.name} survives at ${f.defender.hp - f.dmg} HP.`, x + 12, y + 68);
    // Target HP bar: green is what remains after the forecast damage lands.
    const hpW = w - 24;
    const afterFrac = Math.max(0, (f.defender.hp - f.dmg) / f.defender.cls.hp);
    const nowFrac = Math.max(0, f.defender.hp / f.defender.cls.hp);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x + 12, y + 76, hpW, 7);
    ctx.fillStyle = '#e04a3a';
    ctx.fillRect(x + 12, y + 76, hpW * nowFrac, 7);
    ctx.fillStyle = '#5ad06a';
    ctx.fillRect(x + 12, y + 76, hpW * afterFrac, 7);
    const dt = terrainAt(f.defender.col, f.defender.row);
    ctx.fillStyle = '#9aa3b5';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(dt && dt.evade ? `Target stands on ${dt.name}: +${dt.evade} evade counted.` : 'Target is in the open: full hit chance.', x + 12, y + 102);
  }
}

function drawLog(ctx, state, x, y, w) {
  ctx.fillStyle = '#14171e';
  roundRect(ctx, x, y, w, 104);
  ctx.fill();
  ctx.strokeStyle = '#2c313e';
  ctx.stroke();
  ctx.fillStyle = '#8f97a8';
  ctx.font = '12.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = state.log.slice(-5);
  lines.forEach((line, i) => ctx.fillText(line, x + 10, y + 20 + i * 19, w - 20));
}

function drawMenu(ctx, state) {
  state.uiRects = [];
  if (state.mode !== 'menu' || !state.selected) return;
  const { x, y } = tileCenter(state.selected.col, state.selected.row);
  const labels = state.menuOptions || ['Attack', 'Wait'];
  const w = 118;
  const h = labels.length * 34 + 8;
  const mx = Math.min(x + 44, BOARD_X + COLS * TILE - w - 4);
  const my = Math.max(BOARD_Y + 4, y - h - 30);
  ctx.fillStyle = 'rgba(16,19,26,0.95)';
  roundRect(ctx, mx, my, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  labels.forEach((label, i) => {
    const ry = my + 4 + i * 34;
    ctx.fillStyle = state.hoverMenu === i ? '#31456e' : '#232936';
    roundRect(ctx, mx + 4, ry, w - 8, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, mx + w / 2, ry + 16);
    ctx.textAlign = 'left';
    state.uiRects.push({ x: mx + 4, y: ry, w: w - 8, h: 30, action: label });
  });
}

export function drawGame(ctx, state) {
  ctx.fillStyle = '#10131a';
  ctx.fillRect(0, 0, 1280, 720);
  drawTopBar(ctx, state);
  // Board tiles.
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawTerrainTile(ctx, c, r);
  // Move overlay (translucent blue — terrain stays readable beneath).
  if (state.moveRange) {
    for (const k of state.moveRange.keys()) {
      const [c, r] = k.split(',').map(Number);
      ctx.fillStyle = 'rgba(64,140,255,0.42)';
      ctx.fillRect(BOARD_X + c * TILE + 2, BOARD_Y + r * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(140,190,255,0.9)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(BOARD_X + c * TILE + 2.5, BOARD_Y + r * TILE + 2.5, TILE - 5, TILE - 5);
    }
  }
  // Movement path preview: a white dotted route from the selected unit to the
  // hovered reachable tile, with a ring on the destination.
  if (state.hoverPath && state.hoverPath.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([2, 9]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    state.hoverPath.forEach((step, i) => {
      const p = tileCenter(step.col, step.row);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    const dest = tileCenter(state.hoverPath[state.hoverPath.length - 1].col, state.hoverPath[state.hoverPath.length - 1].row);
    ctx.beginPath();
    ctx.arc(dest.x, dest.y, 15, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
  // Attack overlay (translucent red).
  if (state.attackTiles) {
    ctx.fillStyle = 'rgba(235,70,50,0.34)';
    for (const t of state.attackTiles) {
      ctx.fillRect(BOARD_X + t.col * TILE + 3, BOARD_Y + t.row * TILE + 3, TILE - 6, TILE - 6);
    }
  }
  // Target rings.
  for (const target of state.targets || []) {
    const { x, y } = tileCenter(target.col, target.row);
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.strokeStyle = '#ff5147';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  // Aim line: a dashed amber line from the attacker to the forecast target, so
  // the strike being previewed is unmistakable at a glance.
  if (state.forecastInfo && !state.forecastInfo.heal) {
    const a = tileCenter(state.forecastInfo.attacker.col, state.forecastInfo.attacker.row);
    const d = tileCenter(state.forecastInfo.defender.col, state.forecastInfo.defender.row);
    ctx.save();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 6]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(d.x, d.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const angle = Math.atan2(d.y - a.y, d.x - a.x);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 14 * Math.cos(angle - 0.45), d.y - 14 * Math.sin(angle - 0.45));
    ctx.lineTo(d.x - 14 * Math.cos(angle + 0.45), d.y - 14 * Math.sin(angle + 0.45));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Hover tile.
  if (state.hover) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X + state.hover.col * TILE + 1.5, BOARD_Y + state.hover.row * TILE + 1.5, TILE - 3, TILE - 3);
  }
  // Selected ring.
  if (state.selected) {
    const { x, y } = tileCenter(state.selected.col, state.selected.row);
    ctx.beginPath();
    ctx.arc(x, y, 32, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  // Units, enemies first so the Banner draws on top at the river line.
  const sorted = state.units.slice().sort((a, b) => (a.side === b.side ? a.row - b.row : a.side === 'enemy' ? -1 : 1));
  for (const u of sorted) {
    if (!u.alive) continue;
    const { x, y } = tileCenter(u.col, u.row);
    drawUnitFigure(ctx, u, x, y);
  }
  // Floating combat text.
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    const center = tileCenter(f.col, f.row);
    // Clamp inside the board so edge units' feedback is never clipped.
    const x = Math.max(BOARD_X + 92, Math.min(BOARD_X + COLS * TILE - 92, center.x));
    const y = center.y;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.6);
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 4;
    const ty = Math.max(BOARD_Y + 20, y - 44 - f.age * 22);
    ctx.strokeText(f.text, x, ty);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, x, ty);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'left';
  // Side panel.
  const px = 884;
  const pw = 380;
  drawTurnOrder(ctx, state, px, 64, pw);
  drawUnitCard(ctx, state, px, 198, pw);
  drawForecast(ctx, state, px, 396, pw);
  drawLog(ctx, state, px, 520, pw);
  // End Turn button.
  const btn = { x: px, y: 632, w: pw, h: 56 };
  ctx.fillStyle = state.phase === 'player' ? '#2c5cb8' : '#3a4152';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.phase === 'player' ? 'END TURN (E)' : state.phase === 'enemy' ? 'ENEMY PHASE…' : 'BATTLE OVER', btn.x + btn.w / 2, btn.y + 29);
  ctx.textAlign = 'left';
  state.endTurnRect = btn;
  drawMenu(ctx, state);
  // End banners.
  if (state.phase === 'won' || state.phase === 'lost') {
    ctx.fillStyle = 'rgba(8,10,14,0.72)';
    ctx.fillRect(BOARD_X, BOARD_Y, COLS * TILE, ROWS * TILE);
    ctx.textAlign = 'center';
    ctx.fillStyle = state.phase === 'won' ? '#ffd34d' : '#ff6a55';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(state.phase === 'won' ? 'VICTORY!' : 'DEFEAT', BOARD_X + (COLS * TILE) / 2, BOARD_Y + 250);
    ctx.fillStyle = '#e8ecf4';
    ctx.font = '19px system-ui, sans-serif';
    const fallen = state.units.filter((u) => !u.alive && u.side === 'enemy').length;
    ctx.fillText(state.phase === 'won' ? `Gorath has fallen — Ashen Vale is free. Rounds: ${state.round}.` : 'The Banner is broken. Press R to try again.', BOARD_X + (COLS * TILE) / 2, BOARD_Y + 292);
    ctx.fillText(`Horde felled: ${fallen}/6 · Banner standing: ${state.units.filter((u) => u.alive && u.side === 'player').length}/5 · Press R to play again`, BOARD_X + (COLS * TILE) / 2, BOARD_Y + 324);
    ctx.textAlign = 'left';
  }
  if (state.showTitle) {
    ctx.fillStyle = 'rgba(8,10,14,0.55)';
    ctx.fillRect(BOARD_X, BOARD_Y, COLS * TILE, ROWS * TILE);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.fillText('EMBER BANNER', BOARD_X + (COLS * TILE) / 2, BOARD_Y + 210);
    ctx.fillStyle = '#e8ecf4';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Ashen Vale Tactics — click or press Enter to begin', BOARD_X + (COLS * TILE) / 2, BOARD_Y + 248);
    ctx.fillText('Defeat the Ashen Horde and fell Gorath across the river.', BOARD_X + (COLS * TILE) / 2, BOARD_Y + 278);
    ctx.textAlign = 'left';
  }
}
