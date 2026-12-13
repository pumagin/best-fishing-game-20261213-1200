// audio.js — every sound synthesized with WebAudio: cast whoosh, splashes,
// nibble plips, the bite alarm, reel clicks and the catch jingle. No files.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, filterFreq, gain = 0.2, delay = 0, sweepTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, t);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  cast() { noise(0.35, 900, 0.12, 0, 2400); },
  splash(big = false) { noise(big ? 0.5 : 0.3, 700, big ? 0.3 : 0.18, 0, 300); },
  plip() { tone(620, 0.09, 'sine', 0.1, 240); },
  bite() { tone(1180, 0.12, 'square', 0.07); tone(1180, 0.12, 'square', 0.07, null, 0.14); },
  hook() { noise(0.25, 500, 0.3, 0, 180); tone(180, 0.2, 'triangle', 0.16, 90); },
  reelClick() { noise(0.03, 3200, 0.05); },
  surge() { noise(0.45, 420, 0.24, 0, 900); },
  snap() { tone(1400, 0.08, 'square', 0.12, 300); noise(0.2, 2000, 0.14); },
  slip() { tone(500, 0.25, 'sine', 0.12, 220); },
  catchJingle(rare = false) {
    const notes = rare ? [659, 784, 988, 1319, 1568] : [523, 659, 784, 1047];
    notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.15, null, i * 0.09));
  },
  coin() { tone(1568, 0.09, 'square', 0.06); tone(2093, 0.16, 'square', 0.06, null, 0.07); },
  buy() { sfx.coin(); tone(1047, 0.2, 'triangle', 0.12, null, 0.12); },
  deny() { tone(196, 0.18, 'square', 0.08); },
  ui() { tone(880, 0.06, 'sine', 0.07); },
  dayEnd() { [392, 330, 262].forEach((n, i) => tone(n, 0.4, 'triangle', 0.13, null, i * 0.22)); },
};
