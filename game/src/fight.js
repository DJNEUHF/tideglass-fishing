// fight.js — the hooked-fish battle: tension band, stamina drain,
// left/right runs the player leans against, snap and hook-slip rules.

import { G, clamp, lerp, randRange, snapThreshold, lineWidth, toast,
  spawnRipple, spawnSplash, rollWind, setScreen, spot, phase, CORAL, GOLD }
  from './game-state.js';
import { drawFish, drawFishSilhouette } from './fish-art.js';
import { drawLineTo } from './fishing.js';
import { playEvent } from './audio.js';

const RARITY_STAMINA = { common: 0, uncommon: 26, rare: 55 };

export function startFight(fish, x, y) {
  const f = G.fight;
  f.active = true;
  f.species = fish.species;
  f.kg = fish.kg;
  f.value = fish.value;
  f.maxStamina = 55 + fish.kg * 10 + RARITY_STAMINA[fish.species.rarity] +
    (G.day - 1) * 6;
  f.stamina = f.maxStamina;
  f.tension = 34;
  f.slackT = 0;
  f.runDir = 0; f.runT = 0;
  f.nextRunT = randRange(G.rng, 1.1, 2.2);
  f.leapT = 0;
  f.x = clamp(x, 560, 990);
  f.y = clamp(y + 26, 360, 560);
  f.baseY = f.y;
  f.lean = 0; f.reeling = false; f.reelTickT = 0;
  setScreen('fight');
  toast('Hooked a ' + fish.species.name + '! Keep tension in the green.',
    GOLD);
}

function endFightEscaped(reason, snapped) {
  const f = G.fight;
  f.active = false;
  if (snapped) G.stats.snapped += 1;
  toast(reason, CORAL);
  playEvent(snapped ? 'snap' : 'splash');
  spawnSplash(f.x, Math.min(f.y, 560), 30, '#DFF2F4', 1.2);
  rollWind();
  setScreen('fishing');
}

export function landFish() {
  const f = G.fight;
  f.active = false;
  G.catches += 1;
  G.stats.speciesSeen[f.species.id] = true;
  G.pendingCatch = {
    species: f.species, kg: f.kg, value: f.value,
    spotName: spot().name, phaseLabel: phase().label,
    settleT: 0,
  };
  playEvent('splash');
  spawnSplash(430, 560, 40, '#DFF2F4', 1.3);
  spawnRipple(430, 566, true);
  rollWind();
  setScreen('catch');
}

// A run: the fish bolts left or right for 0.8–2.0 s, dragging tension up.
export function resolveRun(dt) {
  const f = G.fight;
  if (f.runDir !== 0) {
    f.runT -= dt;
    f.tension += 20 * dt * (0.8 + f.kg * 0.06);
    f.x = clamp(f.x + f.runDir * 95 * dt, 470, 1010);
    if (Math.random() < dt * 9) spawnRipple(f.x, f.baseY - 16, false);
    if (f.runT <= 0) {
      f.runDir = 0;
      f.nextRunT = randRange(G.rng, 1.4, 3.0) *
        (f.species.id === 'eel' || f.species.id === 'perch' ? 0.65 : 1);
    }
  } else {
    f.nextRunT -= dt;
    if (f.nextRunT <= 0) {
      f.runDir = G.rng() < 0.5 ? -1 : 1;
      f.runT = randRange(G.rng, 0.8, 2.0);
      if (G.rng() < 0.5) {                 // breach the surface
        f.leapT = 0.45;
        playEvent('leap');
        spawnSplash(f.x, f.baseY - 20, 34, '#EAF6F8', 1.35);
        spawnRipple(f.x, f.baseY - 14, true);
      }
    }
  }
}

// input: { reel: bool, lean: -1|0|1 } sampled by main each frame.
export function updateFight(dt, input) {
  const f = G.fight;
  if (!f.active) return;
  f.reeling = input.reel;
  f.lean = input.lean;

  if (input.reel) {
    let gain = 24;
    if (f.runDir !== 0) {
      if (input.lean === -f.runDir) gain -= 8;       // leaning against it
      else if (input.lean === f.runDir) gain += 9;   // leaning with it
    }
    f.tension += gain * dt;
    const drain = 15 * (G.gear.rod === 2 ? 1.1 : 1);
    f.stamina -= drain * dt;
    f.reelTickT -= dt;
    if (f.reelTickT <= 0) { playEvent('reel'); f.reelTickT = 0.14; }
  } else {
    f.tension -= 17 * dt;
    f.stamina = Math.min(f.maxStamina, f.stamina + 5 * dt);
  }
  resolveRun(dt);
  f.tension = clamp(f.tension, 0, snapThreshold() + 4);
  if (f.leapT > 0) f.leapT -= dt;

  // The fish is drawn toward shore as its stamina fails.
  const frac = clamp(f.stamina / f.maxStamina, 0, 1);
  const homeX = lerp(470, 920, Math.pow(frac, 0.8));
  if (f.runDir === 0) f.x = lerp(f.x, homeX, Math.min(1, dt * 1.6));
  f.y = f.baseY + Math.sin(G.t * 2.6) * 5;

  if (f.stamina <= 0) { landFish(); return; }
  if (f.tension >= snapThreshold()) {
    endFightEscaped('SNAP! The line broke — the ' + f.species.name +
      ' is gone.', true);
    return;
  }
  if (f.tension <= 0.5) {
    f.slackT += dt;
    if (f.slackT >= 1.5) {
      endFightEscaped('Slack line… the hook slipped free.', false);
      return;
    }
  } else {
    f.slackT = 0;
  }
  G.prompt = f.runDir !== 0
    ? 'It runs ' + (f.runDir < 0 ? 'LEFT' : 'RIGHT') + '! Lean ' +
      (f.runDir < 0 ? 'D' : 'A') + ' · hold Space to reel'
    : 'Hold Space to reel · release to ease tension · A/D lean';
}

export function tensionColor(tension) {
  if (tension >= 75) return '#E86F62';
  if (tension >= 35) return '#F0C36A';
  return '#A8D4E8';
}

export function drawFight(ctx) {
  const f = G.fight;
  if (!f.active) return;
  const frac = clamp(f.stamina / f.maxStamina, 0, 1);
  const len = clamp(120 + f.kg * 26, 130, 330);
  const dir = f.runDir !== 0 ? f.runDir : -1;
  let fishY = f.y;
  let rot = 0;
  if (f.leapT > 0) {                       // airborne arc with spray
    const u = 1 - f.leapT / 0.45;
    fishY = f.baseY - 20 - Math.sin(u * Math.PI) * 84;
    rot = (u - 0.5) * 0.9 * dir;
  }
  // Wake + direction arrow while running.
  if (f.runDir !== 0) {
    ctx.strokeStyle = 'rgba(235,248,240,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(f.x - f.runDir * len * 0.5, f.baseY - 18);
    ctx.quadraticCurveTo(f.x - f.runDir * len * 0.95, f.baseY - 6,
      f.x - f.runDir * len * 1.25, f.baseY - 22);
    ctx.stroke();
    ctx.fillStyle = GOLD;
    const ax = f.x + f.runDir * (len * 0.62 + 16);
    const ay = Math.min(fishY, f.baseY) - 64;
    ctx.beginPath();
    ctx.moveTo(ax + f.runDir * 22, ay);
    ctx.lineTo(ax - f.runDir * 8, ay - 13);
    ctx.lineTo(ax - f.runDir * 8, ay + 13);
    ctx.closePath(); ctx.fill();
  }
  if (f.leapT > 0) {
    drawFish(ctx, f.species.id, f.x, fishY, len, dir, G.t,
      { rot, wagSpeed: 13 });
  } else {
    drawFishSilhouette(ctx, f.species.id, f.x, fishY + 16, len, dir, G.t);
    // Dorsal fin breaking the surface sells the size.
    ctx.fillStyle = 'rgba(13,36,54,0.8)';
    ctx.beginPath();
    ctx.moveTo(f.x - 26, f.baseY - 22);
    ctx.quadraticCurveTo(f.x + 4, f.baseY - 58, f.x + 34, f.baseY - 20);
    ctx.quadraticCurveTo(f.x, f.baseY - 30, f.x - 26, f.baseY - 22);
    ctx.closePath(); ctx.fill();
    spawnRippleThrottled(f);
  }
  // The line: sag when slack, clean taut diagonal when loaded.
  const sag = lerp(64, 4, clamp(f.tension / 80, 0, 1));
  const mouthX = f.x + dir * len * 0.46;
  const mouthY = fishY + (f.leapT > 0 ? 0 : -6);
  drawLineTo(ctx, mouthX, mouthY, sag, tensionColor(f.tension),
    lineWidth() + (f.tension > 60 ? 1 : 0));
  void frac;
}

let lastRippleT = 0;
function spawnRippleThrottled(f) {
  if (G.t - lastRippleT > 0.55 && !G.frozen) {
    lastRippleT = G.t;
    spawnRipple(f.x, f.baseY - 18, false);
  }
}
