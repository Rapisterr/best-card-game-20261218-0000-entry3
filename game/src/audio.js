// audio.js — soft synth chimes for Starweaver's Atlas. No files, no network:
// every sound is a few oscillators shaped like a plucked string in a planetarium.

import { SUITS, ECLIPSE } from './cards.js';

let ctx = null;
let master = null;

function ensureContext() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

/** One bell-like tone: fundamental plus a quiet octave, long soft decay. */
function chime(freq, when, length = 0.9, gain = 0.16) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  for (const [mult, level] of [[1, 1], [2, 0.35], [3.01, 0.12]]) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain * level, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(env).connect(master);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }
}

/** A low, breathy shadow tone for an eclipse. */
function shadowTone(when) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(ECLIPSE.note * 1.5, t);
  osc.frequency.exponentialRampToValueAtTime(ECLIPSE.note * 0.75, t + 0.7);
  filter.type = 'lowpass';
  filter.frequency.value = 600;
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.22, t + 0.08);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  osc.connect(filter).connect(env).connect(master);
  osc.start(t);
  osc.stop(t + 1);
}

export const sound = {
  /** Call from the first user gesture so the browser lets audio start. */
  unlock() { ensureContext(); },

  select() { if (ensureContext()) chime(1174.66, 0, 0.25, 0.05); },

  /** Each suit rings its own note; higher stars ring a step brighter. */
  place(suitIndex, value) {
    if (!ensureContext()) return;
    const base = SUITS[suitIndex].note;
    chime(base * Math.pow(2, (value - 5) / 12), 0, 1.0, 0.15);
    chime(base * 2, 0.06, 0.6, 0.05);
  },

  eclipse() { if (ensureContext()) { shadowTone(0); chime(ECLIPSE.note, 0.15, 1.2, 0.1); } },

  /** Banking a constellation: a little arpeggio climbing the suit notes. */
  bank(stars) {
    if (!ensureContext()) return;
    const notes = [523.25, 659.25, 783.99, 880.0, 1046.5, 1318.5];
    const count = Math.min(notes.length, Math.max(3, stars + 1));
    for (let i = 0; i < count; i++) chime(notes[i], i * 0.09, 1.4, 0.14);
  },

  denied() { if (ensureContext()) chime(220, 0, 0.3, 0.08); },

  win() {
    if (!ensureContext()) return;
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) => chime(f, i * 0.16, 1.8, 0.15));
  },

  loss() {
    if (!ensureContext()) return;
    [440, 392, 349.23, 293.66].forEach((f, i) => chime(f, i * 0.24, 1.8, 0.13));
  },
};
