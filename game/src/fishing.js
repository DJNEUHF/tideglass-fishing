// fishing.js — casting, bite attraction, bobber cues, hook timing and
// weighted fish selection. The bobber is the whole minigame: a false
// nibble dips once; a true bite dips twice, pauses, then submerges.

import { G, SPECIES, spot, phase, phaseIndex, clamp, lerp, randRange,
  rodMaxDist, lineWidth, toast, spawnRipple, spawnSplash, rollWind, CORAL,
  GOLD } from './game-state.js';
import { rodTip } from './world.js';
import { playEvent } from './audio.js';
import { startFight } from './fight.js';

// Spot/phase bite-activity multipliers from the design tables.
const ACTIVITY = {
  glasswater: [1.25, 1.1, 1.25, 0.7],
  bracken:    [0.9, 1.05, 1.15, 1.15],
  lantern:    [1.05, 0.6, 1.0, 1.3],
};
export function activityLevel() {
  const m = ACTIVITY[spot().id][phaseIndex()];
  return clamp(0.18 + (m - 0.55) * 0.85, 0.05, 1);
}

// Map cast distance (px of line) to a point on the water: farther casts
// land higher on screen, toward the horizon.
export function distToPoint(dist) {
  return { x: 398 + dist * 1.18, y: Math.max(326, 588 - dist * 0.62) };
}

export function chooseFish(dist) {
  const spotId = spot().id;
  const ph = phase().id;
  const [prefLo, prefHi] = spot().prefDist;
  const inPref = dist >= prefLo && dist <= prefHi;
  const table = SPECIES.map((s) => {
    let w = s.weights[spotId] || 0;
    if (w <= 0) return { s, w: 0 };
    if (s.id === 'perch' && (ph === 'dawn' || ph === 'night')) w *= 2;
    if (s.id === 'eel' && ph === 'night') w *= 3;
    if (s.id === 'sturgeon' && (ph === 'dusk' || ph === 'night')) w *= 2;
    if (spotId === 'lantern' && ph === 'day' && s.rarity === 'rare') w *= 0.5;
    if (G.gear.shrimp && (s.id === 'bream' || s.id === 'pike')) w *= 2;
    if (G.gear.lure && (ph === 'dusk' || ph === 'night') &&
        (s.id === 'perch' || s.id === 'eel')) w *= 2;
    if (inPref && s.rarity !== 'common') w *= 1.45;
    if (!inPref && s.rarity === 'rare') w *= 0.55;
    return { s, w };
  }).filter((e) => e.w > 0);
  const total = table.reduce((sum, e) => sum + e.w, 0);
  let roll = G.rng() * total;
  let picked = table[table.length - 1].s;
  for (const e of table) { roll -= e.w; if (roll <= 0) { picked = e.s; break; } }
  const dayBonus = 1 + Math.min(0.3, (G.day - 1) * 0.1);
  const kg = Math.round(randRange(G.rng, picked.minKg, picked.maxKg) *
    dayBonus * 10) / 10;
  return { species: picked, kg,
    value: Math.max(1, Math.round(kg * picked.coinsPerKg)) };
}

export function beginCharge() {
  if (G.cast.mode !== 'idle') return;
  G.cast.mode = 'charging';
  G.cast.charge = 0;
  G.cast.chargeDir = 1;
}

export function releaseCast() {
  const c = G.cast;
  if (c.mode !== 'charging') return;
  const dist = Math.round(lerp(80, rodMaxDist(), c.charge));
  const aimShift = clamp((G.aim.x - 760) * 0.16, -46, 64);
  const target = distToPoint(dist);
  target.x = clamp(target.x + aimShift + G.wind * G.windDir, 430, 1010);
  target.y = clamp(target.y + clamp((G.aim.y - 440) * 0.1, -18, 18), 322, 560);
  const tip = rodTip();
  c.mode = 'flying';
  c.dist = dist;
  c.fromX = tip.x; c.fromY = tip.y;
  c.toX = target.x; c.toY = target.y;
  c.x = tip.x; c.y = tip.y; c.flyT = 0;
  c.nibbled = false; c.cue = 'none'; c.fish = null;
  if (G.gear.shrimp) G.gear.shrimp = false;   // one-use bait is consumed
  playEvent('cast');
}

function scheduleBite(first) {
  const mult = ACTIVITY[spot().id][phaseIndex()];
  let wait = (spot().biteSec / mult) * randRange(G.rng, 0.55, 1.55);
  if (G.gear.lure && phaseIndex() >= 2) wait *= 0.8;
  G.cast.waitT = first ? clamp(wait, 2.6, 19) : randRange(G.rng, 1.6, 4.2);
}

function missHook(reason) {
  G.stats.missed += 1;
  G.clockMin = Math.min(12, G.clockMin + 10 / 60);  // 10 game-seconds lost
  G.cast.mode = 'idle'; G.cast.cue = 'none'; G.cast.fish = null;
  toast(reason, CORAL);
  playEvent('deny');
  rollWind();
}

// Player pressed F / clicked while a cast is out. Only the decisive
// submerge counts; anything earlier spooks the fish.
export function resolveBite() {
  const c = G.cast;
  if (c.mode !== 'waiting') return null;
  if (c.cue === 'submerged') {
    const fish = c.fish || chooseFish(c.dist);
    c.mode = 'idle'; c.cue = 'none';
    playEvent('hook');
    spawnSplash(c.x, c.y, 26, '#DFF2F4', 1.1);
    spawnRipple(c.x, c.y, true);
    startFight(fish, c.x, c.y);
    return 'hooked';
  }
  if (c.cue === 'dips' || c.cue === 'nibble') {
    missHook('Too soon — wait for the bobber to plunge!');
    return 'missed';
  }
  missHook('You struck at shadows. The water settles…');
  return 'missed';
}

export function cancelCast() {
  if (G.cast.mode !== 'idle') {
    G.cast.mode = 'idle'; G.cast.cue = 'none'; G.cast.fish = null;
  }
}

export function updateBobber(dt) {
  const c = G.cast;
  if (c.mode === 'charging') {
    c.charge += c.chargeDir * dt / 1.2;    // full charge in 1.2 s, then sweep back
    if (c.charge >= 1) { c.charge = 1; c.chargeDir = -1; }
    if (c.charge <= 0 && c.chargeDir < 0) { c.charge = 0; c.chargeDir = 1; }
    G.prompt = 'Release to cast — farther water, rarer fish';
    return;
  }
  if (c.mode === 'flying') {
    c.flyT += dt / 0.85;
    const t = Math.min(1, c.flyT);
    c.x = lerp(c.fromX, c.toX, t);
    c.y = lerp(c.fromY, c.toY, t) - Math.sin(t * Math.PI) * 150;
    if (G.gear.lure) {
      G.particles.push({ x: c.x, y: c.y, vx: 0, vy: 12, life: 0,
        maxLife: 0.5, r: 3, color: '#FFE9A8', grav: 0 });
    }
    if (t >= 1) {
      c.mode = 'waiting'; c.x = c.toX; c.y = c.toY;
      playEvent('plop');
      spawnRipple(c.x, c.y, false);
      spawnSplash(c.x, c.y, 10, '#DFF2F4', 0.6);
      scheduleBite(true);
    }
    G.prompt = '';
    return;
  }
  if (c.mode !== 'waiting') {
    G.prompt = G.screen === 'fishing'
      ? 'Hold Space / mouse to charge a cast' : '';
    return;
  }
  // Waiting: idle bob, then the cue sequence.
  if (c.cue === 'none') {
    c.waitT -= dt;
    if (Math.random() < dt * 0.5) spawnRipple(c.x, c.y, false);
    G.prompt = 'Watch the bobber… strike only when it plunges (F)';
    if (c.waitT <= 0) {
      if (!c.nibbled && G.rng() < 0.42) {
        c.cue = 'nibble'; c.cueT = 0; c.nibbled = true;
        playEvent('nibble');
      } else {
        c.cue = 'dips'; c.cueT = 0;
        c.fish = chooseFish(c.dist);
        playEvent('bite');
      }
    }
  } else if (c.cue === 'nibble') {
    c.cueT += dt;
    G.prompt = 'A nibble… not yet.';
    if (c.cueT > 0.6) { c.cue = 'none'; scheduleBite(false); }
  } else if (c.cue === 'dips') {
    c.cueT += dt;
    G.prompt = 'Dip… dip… wait for the plunge!';
    if (c.cueT >= 0.98) {
      c.cue = 'submerged'; c.cueT = 0; c.submergedAt = G.t;
      spawnRipple(c.x, c.y, true, 'rgba(240,195,106,');
      spawnSplash(c.x, c.y, 14, '#FFE9A8', 0.8);
    }
  } else if (c.cue === 'submerged') {
    c.cueT += dt;
    G.prompt = 'NOW! Press F!';
    if (c.cueT > 0.8) missHook('Too late — the fish spat the hook.');
  }
}

// Bobber vertical offset for the current cue (dips and the plunge).
function bobberDip() {
  const c = G.cast;
  if (c.cue === 'nibble') return Math.sin(Math.min(1, c.cueT / 0.6) * Math.PI) * 7;
  if (c.cue === 'dips') {
    if (c.cueT < 0.22) return Math.sin(c.cueT / 0.22 * Math.PI) * 6;
    if (c.cueT > 0.38 && c.cueT < 0.62) {
      return Math.sin((c.cueT - 0.38) / 0.24 * Math.PI) * 8;
    }
    return 0;
  }
  if (c.cue === 'submerged') return 15;
  return 0;
}

export function drawLineTo(ctx, tx, ty, sag, color, width) {
  const tip = rodTip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + tx) / 2, (tip.y + ty) / 2 + sag, tx, ty);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, luminous) {
  if (luminous) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, 44);
    g.addColorStop(0, 'rgba(255,233,168,0.85)');
    g.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 46, y - 46, 92, 92);
  }
  ctx.fillStyle = 'rgba(8,22,34,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 7, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F5F1DF';               // white lower half
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#D84A3C';               // red upper half
  ctx.beginPath(); ctx.arc(x, y, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,38,51,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#F5F1DF'; ctx.lineWidth = 2.4;   // stem + flag
  ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x, y - 20); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(x, y - 20); ctx.lineTo(x + 11, y - 16); ctx.lineTo(x, y - 12);
  ctx.closePath(); ctx.fill();
}

export function drawFishing(ctx) {
  const c = G.cast;
  if (G.screen !== 'fishing' && G.screen !== 'shop' && G.screen !== 'log') return;
  if (c.mode === 'idle' && G.screen === 'fishing' && !G.demo) {
    // Aim reticle over the water.
    const ax = clamp(G.aim.x, 430, 1010), ay = clamp(G.aim.y, 322, 560);
    ctx.strokeStyle = 'rgba(245,241,223,0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.ellipse(ax, ay, 26, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(ax - 8, ay); ctx.lineTo(ax + 8, ay);
    ctx.moveTo(ax, ay - 5); ctx.lineTo(ax, ay + 5);
    ctx.stroke();
  }
  if (c.mode === 'charging') {
    const dist = Math.round(lerp(80, rodMaxDist(), c.charge));
    const p = distToPoint(dist);
    ctx.strokeStyle = 'rgba(240,195,106,0.75)';
    ctx.lineWidth = 2.4; ctx.setLineDash([7, 8]);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 30, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // Power bar above the boat.
    const bx = 430, by = 646, bw = 420;
    ctx.fillStyle = 'rgba(20,38,51,0.85)';
    ctx.fillRect(bx - 8, by - 30, bw + 16, 62);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    ctx.strokeRect(bx - 8, by - 30, bw + 16, 62);
    const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#7FC4A8'); grad.addColorStop(0.65, GOLD);
    grad.addColorStop(1, CORAL);
    ctx.fillStyle = 'rgba(245,241,223,0.18)';
    ctx.fillRect(bx, by, bw, 16);
    ctx.fillStyle = grad;
    ctx.fillRect(bx, by, bw * c.charge, 16);
    if (G.gear.rod === 2) {                // ashglass moving tick
      const tickX = bx + bw * (0.5 + 0.5 * Math.sin(G.t * 2.4));
      ctx.fillStyle = '#F5F1DF';
      ctx.fillRect(tickX - 2, by - 5, 4, 26);
    }
    ctx.fillStyle = '#F5F1DF';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('CAST POWER  ' + dist + ' px', bx, by - 8);
  }
  if (c.mode === 'flying' || c.mode === 'waiting') {
    const dip = c.mode === 'waiting' ? bobberDip() : 0;
    const bobY = c.y + dip + (c.mode === 'waiting'
      ? Math.sin(G.t * 2.1) * 2.2 : 0);
    drawLineTo(ctx, c.x, bobY - 14, c.mode === 'waiting' ? 46 : 10,
      'rgba(225,240,248,0.72)', lineWidth());
    if (c.cue === 'submerged') {           // bright strike ring + prompt
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4;
      const rr = 26 + Math.sin(G.t * 14) * 5;
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 4, rr, rr * 0.36, 0,
        0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', c.x, c.y - 34);
    }
    drawBobber(ctx, c.x, bobY, G.gear.lure && phaseIndex() >= 2);
  }
}
