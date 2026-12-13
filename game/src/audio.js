// Synthesised sound: no audio files, everything is WebAudio oscillators
// and filtered noise, started on the first user gesture.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.08, 1400); },
  splash(big = false) { noise(big ? 0.5 : 0.25, big ? 0.18 : 0.1, 600); tone(180, 0.2, 'sine', 0.05, 70); },
  nibble() { tone(660, 0.07, 'triangle', 0.06); },
  bite() { tone(1180, 0.12, 'triangle', 0.14); tone(1560, 0.16, 'triangle', 0.12, null, 0.09); },
  hook() { noise(0.15, 0.12, 2000); tone(320, 0.15, 'square', 0.05, 520); },
  reel() { tone(1900 + Math.random() * 300, 0.03, 'square', 0.015); },
  surge() { tone(140, 0.4, 'sawtooth', 0.06, 90); },
  snap() { noise(0.2, 0.2, 3000); tone(900, 0.3, 'sawtooth', 0.08, 120); },
  caught() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, null, i * 0.09)); },
  coin() { tone(1320, 0.1, 'square', 0.06); tone(1760, 0.18, 'square', 0.06, null, 0.07); },
  quest() { [784, 988, 1174].forEach((f, i) => tone(f, 0.2, 'sine', 0.1, null, i * 0.08)); },
  ui() { tone(840, 0.05, 'triangle', 0.05); },
};
