// Pancing Senja — audio.js
// One job: every sound, synthesized live with WebAudio. No audio files.
// The context is created on the first user gesture, so nothing plays
// before the player touches the game.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

// A soft plip when the bobber lands on the water.
export function playPlip() { tone(520, 0.09, 'sine', 0.12, 0, 260); }
// The bite: a bright two-note chime that reads across the frame.
export function playBite() {
  tone(880, 0.12, 'triangle', 0.2);
  tone(1318, 0.18, 'triangle', 0.2, 0.09);
}
// Splash when the line lands or a fish thrashes.
export function playSplash(big = false) {
  noiseBurst(big ? 0.45 : 0.25, big ? 0.3 : 0.16, big ? 900 : 1400);
}
// Reel clicks while the player holds the reel.
export function playReelClick() { tone(1400, 0.03, 'square', 0.05); }
// A short low thud when the line snaps.
export function playSnap() {
  noiseBurst(0.2, 0.35, 500);
  tone(160, 0.25, 'sawtooth', 0.15, 0, 60);
}
// The catch fanfare: a little rising arpeggio.
export function playFanfare() {
  const notes = [523, 659, 784, 1046];
  notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, i * 0.09));
  tone(1318, 0.4, 'triangle', 0.15, 0.38);
}
// A soft coin-ish blip when money is earned.
export function playCoin() {
  tone(988, 0.1, 'sine', 0.12);
  tone(1319, 0.16, 'sine', 0.12, 0.07);
}
// A dull buzz when the fish gets away.
export function playEscape() { tone(220, 0.4, 'sawtooth', 0.1, 0, 110); }
