// audio.js — a tiny WebAudio synth: no audio files, every sound is an
// oscillator blip shaped in code (select, move step, strike, miss, fall, heal,
// victory arpeggio). Silent until the first user gesture creates the context.

let ctx = null;

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freqA, freqB, seconds, type = 'square', gainPeak = 0.05) {
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const now = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqA, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), now + seconds);
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export const sfx = {
  select() { blip(660, 880, 0.07, 'square', 0.04); },
  move() { blip(300, 420, 0.06, 'triangle', 0.05); },
  strike() { blip(220, 70, 0.14, 'sawtooth', 0.07); },
  miss() { blip(500, 240, 0.12, 'sine', 0.05); },
  fall() { blip(320, 40, 0.35, 'sawtooth', 0.07); },
  heal() { blip(520, 980, 0.18, 'sine', 0.05); },
  turn() { blip(440, 440, 0.08, 'triangle', 0.04); },
  victory() { blip(523, 523, 0.12, 'square', 0.05); setTimeout(() => blip(659, 659, 0.12, 'square', 0.05), 120); setTimeout(() => blip(784, 1046, 0.22, 'square', 0.05), 240); },
  defeat() { blip(392, 196, 0.3, 'triangle', 0.06); setTimeout(() => blip(330, 147, 0.4, 'triangle', 0.06), 200); },
};
