// game-state.js — shared game state, static tables, day clock, seeded RNG.
// Every other module reads/writes the single exported state object G.

export const W = 1280;
export const H = 720;
export const HORIZON = 302;          // y of the waterline
export const DAY_MINUTES = 12;       // one working day, in game minutes
export const INK = '#142633';
export const PAPER = '#F5F1DF';
export const GOLD = '#F0C36A';
export const CORAL = '#E86F62';

export const SPOTS = [
  { id: 'glasswater', name: 'Glasswater Cove', short: 'Glasswater',
    sub: 'calm turquoise · quick bites', biteSec: 7, windMax: 14,
    prefDist: [90, 260] },
  { id: 'bracken', name: 'Bracken Mouth', short: 'Bracken',
    sub: 'rust estuary · strong runs', biteSec: 10, windMax: 35,
    prefDist: [180, 380] },
  { id: 'lantern', name: 'Lantern Shelf', short: 'Lantern',
    sub: 'deep indigo · rare giants', biteSec: 13, windMax: 24,
    prefDist: [280, 460] },
];

export const PHASES = [
  { id: 'dawn',  label: 'Dawn' },
  { id: 'day',   label: 'Day' },
  { id: 'dusk',  label: 'Dusk' },
  { id: 'night', label: 'Night' },
];

// Species table: base selection weights per spot, value in coins per kg.
export const SPECIES = [
  { id: 'dart', name: 'Pebble dart', rarity: 'common',
    minKg: 0.2, maxKg: 0.7, coinsPerKg: 8,
    weights: { glasswater: 45, bracken: 10, lantern: 10 },
    note: 'Silver-blue sprinter of the shallows.' },
  { id: 'bream', name: 'Copper bream', rarity: 'common',
    minKg: 0.5, maxKg: 1.8, coinsPerKg: 12,
    weights: { glasswater: 25, bracken: 25, lantern: 0 },
    note: 'Bronze, broad, and stubborn in pulses.' },
  { id: 'pike', name: 'Reed pike', rarity: 'uncommon',
    minKg: 1.2, maxKg: 4.5, coinsPerKg: 17,
    weights: { glasswater: 5, bracken: 25, lantern: 0 },
    note: 'A spotted jaw waiting in the reeds.' },
  { id: 'perch', name: 'Moon perch', rarity: 'uncommon',
    minKg: 0.8, maxKg: 2.6, coinsPerKg: 22,
    weights: { glasswater: 10, bracken: 0, lantern: 20 },
    note: 'Violet flank, amber fins, endless feints.' },
  { id: 'eel', name: 'Glass eel', rarity: 'rare',
    minKg: 0.3, maxKg: 1.4, coinsPerKg: 38,
    weights: { glasswater: 0, bracken: 8, lantern: 12 },
    note: 'A living ribbon with a visible spine.' },
  { id: 'sturgeon', name: 'Crown sturgeon', rarity: 'rare',
    minKg: 5, maxKg: 15, coinsPerKg: 30,
    weights: { glasswater: 0, bracken: 7, lantern: 15 },
    note: 'Armored royalty of the deep shelf.' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Deterministic PRNG (mulberry32) so demos and days are repeatable.
export function makeSeededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function randRange(rng, lo, hi) { return lo + rng() * (hi - lo); }
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }

function freshCast() {
  return { mode: 'idle', charge: 0, chargeDir: 1, dist: 0,
    x: 0, y: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, flyT: 0,
    waitT: 0, cue: 'none', cueT: 0, submergedAt: -1, nibbled: false,
    fish: null, splashT: 0 };
}
function freshFight() {
  return { active: false, species: null, kg: 0, value: 0,
    tension: 30, stamina: 100, maxStamina: 100, slackT: 0,
    runDir: 0, runT: 0, nextRunT: 2, leapT: 0, x: 900, y: 420,
    lean: 0, reeling: false, settled: false };
}
function freshStats() {
  return { sold: 0, kept: 0, grossSales: 0, purchases: 0, keptKg: 0,
    snapped: 0, missed: 0, speciesSeen: {}, bestCatch: null };
}

// The one mutable state object. Screens: title, fishing, fight, catch,
// shop, log, dayend. Pause and help are overlays on top of any screen.
export const G = {
  screen: 'title', returnScreen: 'fishing',
  paused: false, help: false, confirmTitle: false, muted: false,
  demo: null, frozen: false,
  t: 0,                       // animation clock (seconds, unfrozen only)
  day: 1, clockMin: 0, clockLabelOverride: null,
  coins: 30, todayNet: 0, catches: 0,
  spotIndex: 0, wind: 0, windDir: 1,
  gear: { rod: 0, line: 0, shrimp: false, lure: false },
  cast: freshCast(), fight: freshFight(),
  pendingCatch: null, log: [], stats: freshStats(), dayReport: null,
  bestDay: 0, savedFlashT: 0,
  aim: { x: 760, y: 430 }, mouse: { x: 640, y: 360, down: false },
  keys: {}, buttons: [], message: null, prompt: '',
  particles: [], ripples: [], rng: makeSeededRandom(20261213),
  activity: 0.5,              // bite-activity meter 0..1 for the HUD bar
};

export function spot() { return SPOTS[G.spotIndex]; }
export function phaseIndex(clockMin = G.clockMin) {
  return clamp(Math.floor(clockMin / 3), 0, 3);
}
export function phase() { return PHASES[phaseIndex()]; }

export function setScreen(next) {
  if (next === 'shop' || next === 'log') G.returnScreen = G.screen;
  G.screen = next;
}

// Display clock: the 12 game minutes span 05:30 (dawn) to 21:30 (night).
export function clockLabel() {
  if (G.clockLabelOverride) return G.clockLabelOverride;
  const totalMin = 330 + G.clockMin * 80;
  const hh = Math.floor(totalMin / 60);
  const mm = Math.floor(totalMin % 60);
  return 'DAY ' + G.day + ' · ' + String(hh).padStart(2, '0') + ':' +
    String(mm).padStart(2, '0');
}

// Advance the day clock: 2 game minutes per real minute.
export function advanceClock(dtReal) {
  G.clockMin = Math.min(DAY_MINUTES, G.clockMin + dtReal * (2 / 60));
  return G.clockMin >= DAY_MINUTES;
}

export function toast(text, color = PAPER) {
  G.message = { text, color, until: G.t + 2.8 };
}

export function loadBestDay() {
  try {
    const v = window.localStorage.getItem('tideglass-best-day');
    if (v !== null) G.bestDay = Number(v) || 0;
    G.muted = window.localStorage.getItem('tideglass-muted') === '1';
  } catch (err) { /* storage unavailable: play without persistence */ }
}
export function saveBestDay() {
  try {
    window.localStorage.setItem('tideglass-best-day', String(G.bestDay));
    G.savedFlashT = G.t + 2;
  } catch (err) { /* ignore */ }
}
export function saveMuted() {
  try {
    window.localStorage.setItem('tideglass-muted', G.muted ? '1' : '0');
  } catch (err) { /* ignore */ }
}

// Reset for a new day. A fresh run also resets coins, gear and the log;
// best-day record and mute setting always survive.
export function resetDay(freshRun) {
  G.clockMin = 0;
  G.clockLabelOverride = null;
  G.todayNet = 0;
  G.catches = 0;
  G.stats = freshStats();
  G.dayReport = null;
  G.pendingCatch = null;
  G.cast = freshCast();
  G.fight = freshFight();
  G.paused = false; G.help = false; G.confirmTitle = false;
  G.message = null; G.prompt = '';
  G.particles.length = 0; G.ripples.length = 0;
  if (freshRun) {
    G.day = 1;
    G.coins = 30;
    G.gear = { rod: 0, line: 0, shrimp: false, lure: false };
    G.log = [];
    G.spotIndex = 0;
    G.rng = makeSeededRandom(20261213);
  }
  rollWind();
}

export function rollWind() {
  const max = spot().windMax * (G.gear.rod >= 1 ? 0.5 : 1);
  G.wind = Math.round(G.rng() * max);
  G.windDir = G.rng() < 0.5 ? -1 : 1;
}

// Rod/line derived numbers, shared by fishing, fight and the shop.
export function rodMaxDist() { return [360, 400, 460][G.gear.rod]; }
export function rodName() {
  return ['Reed rod', 'Tidewood rod', 'Ashglass rod'][G.gear.rod];
}
export function lineName() {
  return ['8-lb line', 'Braided line', 'Stormline'][G.gear.line];
}
export function snapThreshold() { return [100, 112, 118][G.gear.line]; }
export function lineWidth() { return [2, 3, 4][G.gear.line]; }

// --- transient effects -------------------------------------------------
export function spawnSplash(x, y, count, color, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (G.rng() - 0.5) * 1.7;
    const sp = (60 + G.rng() * 190) * power;
    G.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0, maxLife: 0.45 + G.rng() * 0.55, r: 1.6 + G.rng() * 2.6,
      color, grav: 520 });
  }
}
export function spawnRipple(x, y, big = false, color = 'rgba(235,248,240,') {
  G.ripples.push({ x, y, r: big ? 10 : 5, maxR: big ? 74 : 42,
    life: 0, maxLife: big ? 1.5 : 1.1, color });
}
export function updateFx(dt) {
  for (const p of G.particles) {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += p.grav * dt;
  }
  G.particles = G.particles.filter((p) => p.life < p.maxLife);
  for (const r of G.ripples) {
    r.life += dt;
    r.r = r.maxR * (1 - Math.pow(1 - r.life / r.maxLife, 2));
  }
  G.ripples = G.ripples.filter((r) => r.life < r.maxLife);
}
export function drawFx(ctx) {
  for (const r of G.ripples) {
    const a = 0.55 * (1 - r.life / r.maxLife);
    ctx.strokeStyle = r.color + a.toFixed(3) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
