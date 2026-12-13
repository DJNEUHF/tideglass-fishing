// demo.js — frozen, deterministic screenshot scenes selected by query:
// ?demo=fight | catch | log | spot. Simulation never advances in a demo.

import { G, speciesById, makeSeededRandom, spawnSplash, spawnRipple }
  from './game-state.js';

function baseFixture(spotIndex, clockMin, day) {
  G.rng = makeSeededRandom(987654);
  G.spotIndex = spotIndex;
  G.clockMin = clockMin;
  G.day = day;
  G.paused = false; G.help = false; G.message = null;
  G.particles.length = 0; G.ripples.length = 0;
  G.cast.mode = 'idle'; G.cast.cue = 'none';
  G.fight.active = false;
  G.pendingCatch = null;
  G.wind = 9; G.windDir = 1;
}

function demoFight() {
  // Cover: Glasswater at dusk, Crown sturgeon leaping on a taut gold line.
  baseFixture(0, 8, 3);
  G.t = 3.7;
  G.coins = 126; G.todayNet = 126; G.catches = 4;
  G.gear = { rod: 1, line: 0, shrimp: false, lure: false };
  G.screen = 'fight';
  const f = G.fight;
  f.active = true;
  f.species = speciesById('sturgeon');
  f.kg = 9.4; f.value = 282;
  f.tension = 68;
  f.maxStamina = 100; f.stamina = 62;
  f.x = 838; f.y = 458; f.baseY = 458;
  f.runDir = 0; f.leapT = 0.24;
  f.reeling = true; f.lean = 0;
  G.prompt = 'Hold Space to reel · release to ease tension · A/D lean';
  spawnSplash(838, 434, 52, '#EAF6F8', 1.5);
  spawnSplash(748, 440, 22, '#F6D9AE', 1.0);
  spawnRipple(838, 442, true);
  spawnRipple(838, 442, false);
  // Freeze splash particles mid-flight for the still frame.
  for (const p of G.particles) { p.life = p.maxLife * 0.35;
    p.x += p.vx * 0.22; p.y += p.vy * 0.22 + 26; }
  for (const r of G.ripples) { r.life = r.maxLife * 0.4; r.r = r.maxR * 0.64; }
}

function demoCatch() {
  // Bracken Mouth at night, Reed pike catch card.
  baseFixture(1, 10.2, 2);
  G.t = 5.1;
  G.coins = 174; G.todayNet = 174; G.catches = 5;
  G.gear = { rod: 1, line: 0, shrimp: false, lure: true };
  G.screen = 'catch';
  G.pendingCatch = {
    species: speciesById('pike'), kg: 2.8, value: 48,
    spotName: 'Bracken Mouth', phaseLabel: 'Night', settleT: 1,
  };
  G.prompt = '';
}

function demoLog() {
  // Glasswater at dawn, four-row catch log.
  baseFixture(0, 1.2, 1);
  G.t = 2.3;
  G.coins = 86; G.todayNet = 56; G.catches = 4;
  G.gear = { rod: 0, line: 0, shrimp: false, lure: false };
  G.screen = 'log';
  G.log = [
    { speciesId: 'dart', name: 'Pebble dart', kg: 0.5, value: 4,
      spotName: 'Glasswater Cove', phaseLabel: 'Dawn', status: 'sold', day: 1 },
    { speciesId: 'bream', name: 'Copper bream', kg: 1.3, value: 16,
      spotName: 'Glasswater Cove', phaseLabel: 'Dawn', status: 'sold', day: 1 },
    { speciesId: 'perch', name: 'Moon perch', kg: 1.8, value: 40,
      spotName: 'Glasswater Cove', phaseLabel: 'Dawn', status: 'kept', day: 1 },
    { speciesId: 'pike', name: 'Reed pike', kg: 2.1, value: 36,
      spotName: 'Bracken Mouth', phaseLabel: 'Dawn', status: 'sold', day: 1 },
  ];
  G.prompt = '';
}

function demoSpot() {
  // Lantern Shelf at night: cliff, moon path, distant luminous bobber.
  baseFixture(2, 10.33, 4);
  G.t = 6.4;
  G.clockLabelOverride = 'DAY 4 · 10:20';
  G.coins = 312; G.todayNet = 186; G.catches = 8;
  G.gear = { rod: 2, line: 2, shrimp: false, lure: true };
  G.screen = 'fishing';
  G.wind = 12; G.windDir = -1;
  G.cast.mode = 'waiting';
  G.cast.cue = 'none';
  G.cast.dist = 460;
  G.cast.x = 948; G.cast.y = 348;
  G.prompt = 'Watch the bobber… strike only when it plunges (F)';
  spawnRipple(948, 352, false);
  spawnRipple(948, 352, true);
  for (const r of G.ripples) { r.life = r.maxLife * 0.45; r.r = r.maxR * 0.7; }
}

const DEMOS = { fight: demoFight, catch: demoCatch, log: demoLog,
  spot: demoSpot };

export function freezeDemo(name) {
  G.demo = name;
  G.frozen = true;
}

// Returns true when a demo scene was applied.
export function loadDemo(search) {
  const params = new URLSearchParams(search || '');
  const name = params.get('demo');
  if (!name || !DEMOS[name]) return false;
  applyDemoScene(name);
  return true;
}

export function applyDemoScene(name) {
  DEMOS[name]();
  freezeDemo(name);
}
