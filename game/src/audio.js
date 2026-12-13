// audio.js — all sound is synthesized with WebAudio; no audio files.
// Nothing plays before the first user gesture creates the context.

import { G } from './game-state.js';

let ctx = null;
let master = null;
let ambientGain = null;
let droneOsc = null;
let droneGain = null;
let noiseBuffer = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = G.muted ? 0 : 0.9;
  master.connect(ctx.destination);

  // Shared white-noise buffer for sea, wind and splashes.
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  startAmbience();
}

function startAmbience() {
  // Filtered noise = sea wash, breathing on a slow LFO.
  const sea = ctx.createBufferSource();
  sea.buffer = noiseBuffer; sea.loop = true;
  const seaFilter = ctx.createBiquadFilter();
  seaFilter.type = 'lowpass'; seaFilter.frequency.value = 480;
  ambientGain = ctx.createGain(); ambientGain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(ambientGain.gain);
  sea.connect(seaFilter); seaFilter.connect(ambientGain);
  ambientGain.connect(master);
  sea.start(); lfo.start();

  // Sparse wind: band-passed noise, very quiet.
  const wind = ctx.createBufferSource();
  wind.buffer = noiseBuffer; wind.loop = true; wind.playbackRate.value = 0.6;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'bandpass'; windFilter.frequency.value = 900;
  windFilter.Q.value = 0.6;
  const windGain = ctx.createGain(); windGain.gain.value = 0.012;
  wind.connect(windFilter); windFilter.connect(windGain);
  windGain.connect(master);
  wind.start();

  // Phase drone: a soft two-note hum whose pitch follows the time of day.
  droneOsc = ctx.createOscillator(); droneOsc.type = 'sine';
  droneOsc.frequency.value = 196;
  droneGain = ctx.createGain(); droneGain.gain.value = 0.012;
  droneOsc.connect(droneGain); droneGain.connect(master);
  droneOsc.start();
}

// Called when spot/phase changes: retune sea brightness and drone pitch.
export function updateAmbience() {
  if (!ctx) return;
  const phaseIdx = Math.min(3, Math.floor(G.clockMin / 3));
  const droneNotes = [196, 220, 174.6, 146.8];
  droneOsc.frequency.setTargetAtTime(droneNotes[phaseIdx], ctx.currentTime, 1.2);
  const seaLevel = [0.05, 0.04, 0.055, 0.065][phaseIdx];
  ambientGain.gain.setTargetAtTime(seaLevel, ctx.currentTime, 1.2);
}

export function setMuted(muted) {
  G.muted = muted;
  if (!ctx || !master) return;
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(muted ? 0 : 0.9, now + (muted ? 0.03 : 0.15));
}

// --- one-shot synthesis recipes ---------------------------------------
function tone(type, fromHz, toHz, dur, vol, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(); osc.type = type;
  osc.frequency.setValueAtTime(fromHz, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, toHz), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noiseBurst(dur, vol, filterType, freq, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer;
  src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0); src.stop(t0 + dur + 0.05);
}

export function playEvent(name) {
  if (!ctx || G.muted) return;
  switch (name) {
    case 'cast':                       // rising glide + airy whoosh
      tone('triangle', 320, 760, 0.32, 0.10);
      noiseBurst(0.3, 0.05, 'highpass', 1800);
      break;
    case 'plop':                       // bobber landing
      tone('sine', 520, 170, 0.22, 0.16);
      noiseBurst(0.12, 0.06, 'lowpass', 900);
      break;
    case 'nibble':                     // one soft wooden click
      tone('square', 240, 180, 0.05, 0.05);
      break;
    case 'bite':                       // two clicks, then the bright ping
      tone('square', 260, 200, 0.05, 0.06);
      tone('square', 260, 200, 0.05, 0.06, 0.16);
      tone('sine', 880, 880, 0.5, 0.16, 0.34);
      break;
    case 'hook':
      tone('triangle', 500, 980, 0.18, 0.14);
      noiseBurst(0.25, 0.10, 'bandpass', 1200);
      break;
    case 'reel':                       // soft ratchet tick
      tone('sawtooth', 1400, 900, 0.035, 0.025);
      break;
    case 'splash':
      noiseBurst(0.4, 0.16, 'lowpass', 1100);
      tone('sine', 150, 70, 0.3, 0.12);
      break;
    case 'leap':
      noiseBurst(0.55, 0.22, 'lowpass', 1400);
      tone('sine', 180, 80, 0.4, 0.16);
      break;
    case 'snap':                       // line breaking: sharp crack
      noiseBurst(0.12, 0.22, 'highpass', 2400);
      tone('sawtooth', 900, 120, 0.3, 0.10);
      break;
    case 'coin':                       // two ascending notes
      tone('sine', 660, 660, 0.14, 0.14);
      tone('sine', 990, 990, 0.24, 0.14, 0.11);
      break;
    case 'buy':
      tone('sine', 520, 520, 0.12, 0.12);
      tone('sine', 780, 780, 0.2, 0.12, 0.1);
      break;
    case 'ui':
      tone('square', 700, 700, 0.045, 0.045);
      break;
    case 'deny':
      tone('square', 220, 170, 0.12, 0.07);
      break;
    case 'fanfare':                    // day-end settle
      [523, 659, 784].forEach((hz, i) => tone('triangle', hz, hz, 0.4, 0.12, i * 0.16));
      break;
    default:
      break;
  }
}
