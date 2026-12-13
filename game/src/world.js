// world.js — spot/phase palettes and the illustrated coastal scene:
// sky, clouds, horizon, water, shoreline, boat and angler.

import { G, W, H, HORIZON, phaseIndex, makeSeededRandom, clamp }
  from './game-state.js';

const PHASE_PALETTES = [
  { skyTop: '#E58A63', sky: '#F6B77A', horizon: '#FCE2AE',
    water: '#278F9A', deep: '#15515F', foam: '#CBE9D9', hill: '#7A6A72' },
  { skyTop: '#4FA8C4', sky: '#79C9D2', horizon: '#DDF2E4',
    water: '#278B91', deep: '#15515F', foam: '#E4F4E4', hill: '#4E7E7A' },
  { skyTop: '#8E5A78', sky: '#D77868', horizon: '#F2B17C',
    water: '#285F77', deep: '#173F58', foam: '#F0D9B8', hill: '#5E4A63' },
  { skyTop: '#131C3E', sky: '#202C57', horizon: '#3D4E82',
    water: '#142F4C', deep: '#0B2038', foam: '#9FB8D4', hill: '#1B2947' },
];
// Per-spot water overrides, one entry per phase.
const SPOT_WATER = {
  glasswater: null,
  bracken: [
    ['#6E8A7C', '#33504E'], ['#5C7770', '#263F48'],
    ['#4E6A68', '#22393F'], ['#24383F', '#12242E'],
  ],
  lantern: [
    ['#3E6E96', '#1E4266'], ['#315F88', '#1B3E63'],
    ['#2A4E7E', '#16294E'], ['#111F47', '#081331'],
  ],
};

export function palette() {
  const base = { ...PHASE_PALETTES[phaseIndex()] };
  const spotId = ['glasswater', 'bracken', 'lantern'][G.spotIndex];
  const override = SPOT_WATER[spotId];
  if (override) {
    base.water = override[phaseIndex()][0];
    base.deep = override[phaseIndex()][1];
  }
  return base;
}

// Fixed star field and water sparkle seeds (deterministic for demos).
const starRng = makeSeededRandom(777);
const STARS = Array.from({ length: 150 }, () => ({
  x: starRng() * W, y: starRng() * 270, r: 0.7 + starRng() * 1.6,
  tw: starRng() * Math.PI * 2,
}));
const sparkRng = makeSeededRandom(4242);
const SPARKS = Array.from({ length: 90 }, () => ({
  x: sparkRng() * W, y: HORIZON + 14 + sparkRng() * 390,
  len: 6 + sparkRng() * 17, speed: 4 + sparkRng() * 14,
  ph: sparkRng() * Math.PI * 2,
}));

function drawSky(ctx, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 6);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.sky);
  grad.addColorStop(1, pal.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 6);

  const ph = phaseIndex();
  if (ph === 3) {                          // stars + crescent moon
    for (const s of STARS) {
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(G.t * 1.6 + s.tw);
      ctx.fillStyle = '#D7E6F1';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const mx = 898, my = 122;
    const glow = ctx.createRadialGradient(mx, my, 8, mx, my, 90);
    glow.addColorStop(0, 'rgba(230,238,250,0.5)');
    glow.addColorStop(1, 'rgba(230,238,250,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 95, my - 95, 190, 190);
    ctx.fillStyle = '#F2EEDC';
    ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sky;
    ctx.beginPath(); ctx.arc(mx + 15, my - 8, 26, 0, Math.PI * 2); ctx.fill();
  } else {                                 // sun, position by phase
    const suns = [[430, 246, 34], [972, 108, 30], [862, 262, 42]];
    const [sx, sy, sr] = suns[ph];
    const glow = ctx.createRadialGradient(sx, sy, sr * 0.4, sx, sy, sr * 4.2);
    glow.addColorStop(0, 'rgba(255,226,160,0.75)');
    glow.addColorStop(1, 'rgba(255,226,160,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - sr * 4.2, sy - sr * 4.2, sr * 8.4, sr * 8.4);
    ctx.fillStyle = ph === 1 ? '#FFF3C4' : '#FFD98E';
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  }

  // Two slow cloud bands.
  ctx.fillStyle = ph === 3 ? 'rgba(70,88,140,0.38)' : 'rgba(255,244,224,0.36)';
  for (let band = 0; band < 2; band++) {
    const cy = 122 + band * 66;
    const drift = (G.t * (5 + band * 3)) % (W + 420);
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 330 + band * 150 + drift) % (W + 420)) - 210;
      const cw = 82 + ((i * 53 + band * 31) % 64);
      ctx.beginPath();
      ctx.ellipse(cx, cy + Math.sin(i * 2.1 + band) * 7, cw, 11 + band * 3,
        0, 0, Math.PI * 2);
      ctx.ellipse(cx + cw * 0.45, cy - 9, cw * 0.55, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHorizon(ctx, pal) {
  const spotId = ['glasswater', 'bracken', 'lantern'][G.spotIndex];
  ctx.fillStyle = pal.hill;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();                         // distant rolling hills
  ctx.moveTo(0, HORIZON);
  ctx.quadraticCurveTo(180, HORIZON - 52, 400, HORIZON - 26);
  ctx.quadraticCurveTo(620, HORIZON - 64, 860, HORIZON - 30);
  ctx.quadraticCurveTo(1080, HORIZON - 54, W, HORIZON - 22);
  ctx.lineTo(W, HORIZON);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;

  if (spotId === 'glasswater') {           // headland reaching from right
    ctx.fillStyle = phaseIndex() === 3 ? '#16263F' : '#3E6E6A';
    ctx.beginPath();
    ctx.moveTo(W, HORIZON + 4);
    ctx.quadraticCurveTo(1130, HORIZON - 66, 1035, HORIZON - 18);
    ctx.quadraticCurveTo(990, HORIZON + 2, 1010, HORIZON + 10);
    ctx.lineTo(W, HORIZON + 16);
    ctx.closePath(); ctx.fill();
    // Tiny lighthouse on the headland.
    ctx.fillStyle = '#E8E0CC';
    ctx.fillRect(1146, HORIZON - 92, 13, 44);
    ctx.fillStyle = '#C4554A';
    ctx.fillRect(1146, HORIZON - 92, 13, 9);
    ctx.fillRect(1146, HORIZON - 74, 13, 8);
    if (phaseIndex() >= 2) {
      const beam = ctx.createRadialGradient(1152, HORIZON - 96, 2,
        1152, HORIZON - 96, 60);
      beam.addColorStop(0, 'rgba(255,224,150,0.85)');
      beam.addColorStop(1, 'rgba(255,224,150,0)');
      ctx.fillStyle = beam;
      ctx.fillRect(1090, HORIZON - 160, 125, 125);
    }
  } else if (spotId === 'bracken') {       // estuary tree line
    ctx.fillStyle = phaseIndex() === 3 ? '#14251F' : '#46604A';
    for (let i = 0; i < 26; i++) {
      const tx = 560 + i * 28 + Math.sin(i * 7.3) * 8;
      const th = 34 + ((i * 37) % 30);
      ctx.beginPath();
      ctx.moveTo(tx, HORIZON + 2);
      ctx.lineTo(tx + 13, HORIZON - th);
      ctx.lineTo(tx + 26, HORIZON + 2);
      ctx.closePath(); ctx.fill();
    }
  } else {                                 // Lantern Shelf cliff
    ctx.fillStyle = '#24354F';
    ctx.beginPath();
    ctx.moveTo(W, 40);
    ctx.lineTo(1086, 62);
    ctx.quadraticCurveTo(1024, 150, 1042, 250);
    ctx.quadraticCurveTo(1052, 330, 1018, 430);
    ctx.quadraticCurveTo(1000, 520, 1052, 640);
    ctx.lineTo(W, H);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,150,190,0.25)';   // cliff strata
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(1124 + i * 16, 150 + i * 96, 95, 13, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gold lanterns strung down the cliff path.
    for (let i = 0; i < 7; i++) {
      const lx = 1072 + Math.sin(i * 1.4) * 26 + i * 13;
      const ly = 118 + i * 74;
      const flicker = 0.75 + 0.25 * Math.sin(G.t * 5 + i * 2.4);
      const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 30 * flicker);
      g.addColorStop(0, 'rgba(231,188,114,0.95)');
      g.addColorStop(1, 'rgba(231,188,114,0)');
      ctx.fillStyle = g;
      ctx.fillRect(lx - 32, ly - 32, 64, 64);
      ctx.fillStyle = '#FFE2A8';
      ctx.beginPath(); ctx.arc(lx, ly, 4.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawWater(ctx, pal) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, pal.water);
  grad.addColorStop(0.45, pal.water);
  grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun/moon glitter column.
  const ph = phaseIndex();
  const colX = [430, 972, 862, 898][ph];
  ctx.fillStyle = ph === 3 ? 'rgba(215,230,241,0.5)' : 'rgba(255,226,160,0.55)';
  for (let i = 0; i < 26; i++) {
    const yy = HORIZON + 10 + i * 15;
    const spread = 14 + i * 4.5;
    const off = Math.sin(G.t * 2.2 + i * 1.7) * spread * 0.55;
    const len = 16 + ((i * 29) % 34) + i * 1.4;
    ctx.globalAlpha = 0.5 - i * 0.014;
    ctx.fillRect(colX + off - len / 2, yy, len, 3);
  }
  ctx.globalAlpha = 1;

  // Curved wave strokes, two depths.
  for (let row = 0; row < 7; row++) {
    const wy = HORIZON + 34 + row * 56;
    ctx.strokeStyle = row % 2 ? 'rgba(235,248,240,0.13)' : 'rgba(10,30,45,0.16)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 46) {
      const yy = wy + Math.sin(x * 0.012 + G.t * 1.1 + row * 1.9) * 4.5;
      if (x === -40) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Drifting highlight dashes.
  ctx.fillStyle = 'rgba(240,250,246,0.5)';
  for (const s of SPARKS) {
    const sx = ((s.x + G.t * s.speed) % (W + 60)) - 30;
    ctx.globalAlpha = 0.10 + 0.15 * (0.5 + 0.5 * Math.sin(G.t * 2 + s.ph));
    ctx.fillRect(sx, s.y + Math.sin(G.t + s.ph) * 2, s.len, 2.2);
  }
  ctx.globalAlpha = 1;
  // Foam line at the horizon.
  ctx.fillStyle = pal.foam;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(0, HORIZON - 1, W, 2.5);
  ctx.globalAlpha = 1;
}

function drawReeds(ctx, x0, count, baseY, color, tall = 120) {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const rx = x0 + i * 17 + Math.sin(i * 12.9) * 7;
    const rh = tall * (0.65 + ((i * 41) % 50) / 90);
    const sway = Math.sin(G.t * 1.3 + i * 0.9) * 7;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(rx, baseY);
    ctx.quadraticCurveTo(rx + sway * 0.4, baseY - rh * 0.6, rx + sway, baseY - rh);
    ctx.stroke();
    if (i % 3 === 0) {                     // cattail head
      ctx.fillStyle = '#6E4A2E';
      ctx.beginPath();
      ctx.ellipse(rx + sway, baseY - rh + 12, 4, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Rod pivot (angler's hands) and tip; tip flexes with charge and tension.
export function rodTip() {
  const px = 252, py = 512;
  let bend = 0;
  if (G.cast.mode === 'charging') bend = -G.cast.charge * 0.34;
  if (G.fight.active) bend = clamp(G.fight.tension / 100, 0, 1.2) * 0.42;
  if (G.cast.mode === 'flying') bend = 0.22;
  const ang = -0.66 + bend;
  const len = 228;
  return { px, py, x: px + Math.cos(ang) * len, y: py + Math.sin(ang) * len,
    ang, len };
}

function drawAnglerAndBoat(ctx) {
  // Two-plank rowboat at the lower-left shore.
  ctx.fillStyle = 'rgba(8,22,34,0.35)';
  ctx.beginPath(); ctx.ellipse(205, 648, 165, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7A5236';
  ctx.beginPath();
  ctx.moveTo(58, 592);
  ctx.quadraticCurveTo(200, 622, 352, 588);
  ctx.quadraticCurveTo(330, 640, 250, 650);
  ctx.quadraticCurveTo(130, 652, 76, 632);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#96683F';
  ctx.beginPath();
  ctx.moveTo(58, 592);
  ctx.quadraticCurveTo(200, 622, 352, 588);
  ctx.quadraticCurveTo(348, 604, 300, 612);
  ctx.quadraticCurveTo(180, 630, 70, 610);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,38,20,0.65)'; ctx.lineWidth = 2;
  for (const off of [16, 32]) {
    ctx.beginPath();
    ctx.moveTo(72, 596 + off);
    ctx.quadraticCurveTo(205, 624 + off * 0.7, 338, 594 + off * 0.8);
    ctx.stroke();
  }
  ctx.fillStyle = '#5E3D24';               // bench + tackle box
  ctx.fillRect(150, 596, 92, 9);
  ctx.fillStyle = '#A84A3C'; ctx.fillRect(96, 576, 40, 24);
  ctx.fillStyle = '#7E352B'; ctx.fillRect(96, 576, 40, 7);
  // Lantern on the bow at dusk/night.
  if (phaseIndex() >= 2) {
    const g = ctx.createRadialGradient(330, 566, 2, 330, 566, 54);
    g.addColorStop(0, 'rgba(240,195,106,0.8)');
    g.addColorStop(1, 'rgba(240,195,106,0)');
    ctx.fillStyle = g; ctx.fillRect(274, 510, 112, 112);
    ctx.fillStyle = '#FFE2A8';
    ctx.beginPath(); ctx.arc(330, 566, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3A2C1E'; ctx.lineWidth = 2.4;
    ctx.strokeRect(322, 554, 16, 24);
  }

  // Seated angler silhouette with hat and scarf.
  const bob = Math.sin(G.t * 1.4) * 1.6;
  ctx.fillStyle = '#22384A';
  ctx.beginPath();                         // torso, leaning into the rod
  ctx.moveTo(196, 600);
  ctx.quadraticCurveTo(196, 540 + bob, 224, 522 + bob);
  ctx.quadraticCurveTo(248, 516 + bob, 254, 544 + bob);
  ctx.quadraticCurveTo(256, 580, 248, 600);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();                         // legs along the bench
  ctx.moveTo(210, 600);
  ctx.quadraticCurveTo(262, 592, 292, 604);
  ctx.lineTo(290, 618);
  ctx.quadraticCurveTo(246, 612, 208, 614);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#E8B88A';               // head
  ctx.beginPath(); ctx.arc(232, 506 + bob, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#C9A44C';               // wide hat
  ctx.beginPath();
  ctx.ellipse(232, 496 + bob, 27, 7, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(230, 488 + bob, 15, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#C4554A';               // scarf tail in the wind
  ctx.beginPath();
  ctx.moveTo(220, 518 + bob);
  ctx.quadraticCurveTo(196 - G.wind * 0.5, 524 + bob + Math.sin(G.t * 3) * 4,
    186 - G.wind * 0.7, 540 + bob);
  ctx.quadraticCurveTo(206, 538 + bob, 222, 532 + bob);
  ctx.closePath(); ctx.fill();

  // Rod: curved blank from hands to flexed tip, colour by rod tier.
  const tip = rodTip();
  const rodColors = ['#8A6A42', '#6E4A2E', '#3E4A56'];
  ctx.strokeStyle = rodColors[G.gear.rod];
  ctx.lineCap = 'round';
  const midX = tip.px + Math.cos(tip.ang - 0.1) * tip.len * 0.55;
  const midY = tip.py + Math.sin(tip.ang - 0.1) * tip.len * 0.55;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(tip.px - 26, tip.py + 16);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y); ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(midX, midY);
  ctx.quadraticCurveTo(tip.px + Math.cos(tip.ang) * tip.len * 0.82,
    tip.py + Math.sin(tip.ang) * tip.len * 0.82, tip.x, tip.y); ctx.stroke();
  if (G.gear.rod === 2) {                  // ashglass glints
    ctx.fillStyle = 'rgba(190,225,245,0.9)';
    ctx.beginPath(); ctx.arc(tip.x, tip.y, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Arms to the grip + reel.
  ctx.strokeStyle = '#22384A'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(238, 540 + bob);
  ctx.quadraticCurveTo(252, 528 + bob, tip.px, tip.py); ctx.stroke();
  ctx.fillStyle = '#C9A44C';
  ctx.beginPath(); ctx.arc(tip.px - 8, tip.py + 12, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5E3D24';
  ctx.beginPath(); ctx.arc(tip.px - 8, tip.py + 12, 3.4, 0, Math.PI * 2); ctx.fill();
}

export function drawShoreline(ctx, pal) {
  const spotId = ['glasswater', 'bracken', 'lantern'][G.spotIndex];
  const night = phaseIndex() === 3;
  if (spotId === 'glasswater') {
    // Pale sand spit sweeping in from the left.
    ctx.fillStyle = night ? '#5E5A52' : '#E4CE9E';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(190, 540, 330, 600);
    ctx.quadraticCurveTo(240, 668, 0, 690);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = night ? '#4A4A48' : '#CBB37F';
    ctx.beginPath();
    ctx.moveTo(0, 610);
    ctx.quadraticCurveTo(170, 596, 280, 640);
    ctx.quadraticCurveTo(160, 690, 0, 706);
    ctx.closePath(); ctx.fill();
    // Rounded shore rocks.
    ctx.fillStyle = night ? '#33414F' : '#7E8B8C';
    for (const [rx, ry, rr] of [[352, 622, 30], [398, 648, 20], [36, 540, 24]]) {
      ctx.beginPath(); ctx.ellipse(rx, ry, rr, rr * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(245,241,223,0.28)';
      ctx.beginPath();
      ctx.ellipse(rx - rr * 0.3, ry - rr * 0.28, rr * 0.5, rr * 0.24, -0.3,
        0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = night ? '#33414F' : '#7E8B8C';
    }
    drawReeds(ctx, 1188, 6, 720, night ? '#2E4438' : '#5E7A52', 150);
  } else if (spotId === 'bracken') {
    // Rust banks and dense reed beds.
    ctx.fillStyle = night ? '#4A3628' : '#9C6548';
    ctx.beginPath();
    ctx.moveTo(0, 528);
    ctx.quadraticCurveTo(220, 552, 360, 626);
    ctx.quadraticCurveTo(220, 700, 0, 720);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = night ? '#3A2A20' : '#7E4F36';
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.quadraticCurveTo(180, 610, 300, 664);
    ctx.quadraticCurveTo(150, 716, 0, 720);
    ctx.closePath(); ctx.fill();
    drawReeds(ctx, 6, 9, 640, night ? '#31452C' : '#647A4A', 190);
    drawReeds(ctx, 1130, 9, 720, night ? '#31452C' : '#647A4A', 210);
    drawReeds(ctx, 880, 5, 470, night ? '#2A3D28' : '#576E42', 110);
  } else {
    // Dark rocky shelf under the cliff.
    ctx.fillStyle = '#1E2C40';
    ctx.beginPath();
    ctx.moveTo(0, 586);
    ctx.quadraticCurveTo(200, 556, 380, 628);
    ctx.quadraticCurveTo(240, 706, 0, 720);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2A3C54';
    for (const [rx, ry, rr] of [[70, 600, 54], [210, 640, 66], [350, 652, 40]]) {
      ctx.beginPath(); ctx.ellipse(rx, ry, rr, rr * 0.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Two lantern posts marking the shelf path.
    for (const [lx, ly] of [[66, 512], [150, 540]]) {
      ctx.strokeStyle = '#141E2C'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(lx, ly + 78); ctx.lineTo(lx, ly); ctx.stroke();
      const g = ctx.createRadialGradient(lx, ly - 6, 2, lx, ly - 6, 62);
      g.addColorStop(0, 'rgba(231,188,114,0.85)');
      g.addColorStop(1, 'rgba(231,188,114,0)');
      ctx.fillStyle = g; ctx.fillRect(lx - 64, ly - 70, 128, 128);
      ctx.fillStyle = '#FFE2A8';
      ctx.beginPath(); ctx.arc(lx, ly - 6, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#141E2C'; ctx.lineWidth = 2.6;
      ctx.strokeRect(lx - 10, ly - 20, 20, 28);
    }
  }
  // Foam lapping the shore edge.
  ctx.strokeStyle = pal.foam;
  ctx.globalAlpha = 0.55; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(300, 648);
  ctx.quadraticCurveTo(430, 668 + Math.sin(G.t * 1.8) * 4, 620, 700);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx) {
  const pal = palette();
  drawSky(ctx, pal);
  drawHorizon(ctx, pal);
  drawWater(ctx, pal);
  drawShoreline(ctx, pal);
  drawAnglerAndBoat(ctx);
  // Gentle vignette to seat the scene.
  const v = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(4,12,22,0.34)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}
