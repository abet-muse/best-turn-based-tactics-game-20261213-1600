// main.js — bootstrap: canvas, the render loop, mouse/keyboard wiring, restart,
// and the ?shot= screenshot hook (window.__shotReady flips once the staged
// state has been drawn, so captures are real renders, never composites).

import { createGame, handleClick, handleHover, handleKey, updateGame } from './input.js';
import { drawGame } from './render.js';
import { applyShotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

let state = createGame(seed);
if (shot) {
  applyShotState(state, shot);
} else {
  state.showTitle = true;
}
window.__emberBanner = state;

function canvasPoint(evt) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return { x: (evt.clientX - rect.left) * scaleX, y: (evt.clientY - rect.top) * scaleY };
}

canvas.addEventListener('click', (evt) => {
  const p = canvasPoint(evt);
  handleClick(state, p.x, p.y);
});
canvas.addEventListener('mousemove', (evt) => {
  const p = canvasPoint(evt);
  handleHover(state, p.x, p.y);
});
window.addEventListener('keydown', (evt) => {
  if (evt.key === 'r' || evt.key === 'R') {
    if (state.phase === 'won' || state.phase === 'lost' || !shot) {
      const fresh = createGame(seed);
      state = fresh;
      window.__emberBanner = state;
    }
    return;
  }
  handleKey(state, evt.key);
});

let last = performance.now();
let shotDrawn = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) updateGame(state, dt);
  drawGame(ctx, state);
  const alive = (side) => state.units.filter((u) => u.alive && u.side === side).length;
  status.textContent = `Ember Banner, round ${state.round}, ${state.phase} phase. Banner ${alive('player')} of 5 standing, Horde ${alive('enemy')} of 6 standing.`;
  if (shot && !shotDrawn) {
    shotDrawn = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
