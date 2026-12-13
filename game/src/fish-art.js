// fish-art.js — species-distinct canvas fish: body plan, fins, markings,
// tail wag. One drawFish() serves the fight, the catch card and the log.

const PALETTES = {
  dart:     { body: '#9FC6D8', belly: '#E8F2F0', fin: '#5E93AC', mark: '#3E6E8C' },
  bream:    { body: '#C08A4A', belly: '#E9C98F', fin: '#8A5A2E', mark: '#5E3D20' },
  pike:     { body: '#7A8455', belly: '#E4E3C4', fin: '#55603C', mark: '#E8E6B8' },
  perch:    { body: '#5B4A8A', belly: '#9A86C4', fin: '#E8A84C', mark: '#3A2C5E' },
  eel:      { body: 'rgba(190,228,238,0.75)', belly: 'rgba(240,252,252,0.8)',
              fin: 'rgba(120,200,230,0.7)', mark: '#7FC4DE' },
  sturgeon: { body: '#7E8B94', belly: '#C9D2D4', fin: '#5A666E', mark: '#46525A' },
};

// Body height as a fraction of length, per species.
const DEPTH = { dart: 0.20, bream: 0.52, pike: 0.22, perch: 0.48,
  eel: 0.13, sturgeon: 0.30 };

function bodyPath(ctx, id, L, D) {
  const hx = L * 0.5, tx = -L * 0.42;      // head x, tail-base x
  ctx.beginPath();
  if (id === 'pike') {                     // long body, pointed jaw
    ctx.moveTo(hx, D * 0.06);
    ctx.quadraticCurveTo(L * 0.30, -D * 0.62, L * 0.02, -D * 0.52);
    ctx.quadraticCurveTo(tx + L * 0.10, -D * 0.34, tx, -D * 0.10);
    ctx.lineTo(tx, D * 0.10);
    ctx.quadraticCurveTo(L * 0.05, D * 0.55, L * 0.30, D * 0.42);
    ctx.quadraticCurveTo(hx - L * 0.06, D * 0.30, hx, D * 0.06);
  } else if (id === 'bream' || id === 'perch') {  // deep oval body
    ctx.moveTo(hx, 0);
    ctx.bezierCurveTo(L * 0.34, -D * 0.78, -L * 0.05, -D * 0.72, tx, -D * 0.16);
    ctx.lineTo(tx, D * 0.16);
    ctx.bezierCurveTo(-L * 0.05, D * 0.72, L * 0.34, D * 0.74, hx, 0);
  } else if (id === 'sturgeon') {         // broad armored torpedo
    ctx.moveTo(hx, D * 0.10);
    ctx.quadraticCurveTo(L * 0.36, -D * 0.58, L * 0.05, -D * 0.55);
    ctx.quadraticCurveTo(tx + L * 0.08, -D * 0.40, tx, -D * 0.12);
    ctx.lineTo(tx, D * 0.12);
    ctx.quadraticCurveTo(L * 0.02, D * 0.58, L * 0.32, D * 0.46);
    ctx.quadraticCurveTo(hx - L * 0.04, D * 0.34, hx, D * 0.10);
  } else {                                 // dart: narrow sprinter
    ctx.moveTo(hx, 0);
    ctx.quadraticCurveTo(L * 0.18, -D * 0.85, tx, -D * 0.14);
    ctx.lineTo(tx, D * 0.14);
    ctx.quadraticCurveTo(L * 0.18, D * 0.85, hx, 0);
  }
  ctx.closePath();
}

function drawTail(ctx, id, L, D, pal, wag) {
  const tx = -L * 0.42;
  const spread = D * (id === 'dart' ? 1.15 : id === 'pike' ? 0.66 : 0.85);
  const reach = id === 'sturgeon' ? L * 0.20 : L * 0.17;
  ctx.fillStyle = pal.fin;
  ctx.beginPath();
  ctx.moveTo(tx + 2, 0);
  if (id === 'dart' || id === 'sturgeon') {       // forked tail
    ctx.quadraticCurveTo(tx - reach * 0.7, -spread * 0.8 + wag,
      tx - reach, -spread + wag);
    ctx.quadraticCurveTo(tx - reach * 0.55, wag * 0.6, tx - reach * 0.62, wag);
    ctx.quadraticCurveTo(tx - reach * 0.55, wag * 0.6, tx - reach, spread + wag);
    ctx.quadraticCurveTo(tx - reach * 0.7, spread * 0.8 + wag, tx + 2, 0);
  } else {
    ctx.quadraticCurveTo(tx - reach * 0.8, -spread + wag, tx - reach, wag);
    ctx.quadraticCurveTo(tx - reach * 0.8, spread + wag, tx + 2, 0);
  }
  ctx.closePath(); ctx.fill();
}

function drawFins(ctx, id, L, D, pal, wag) {
  ctx.fillStyle = pal.fin;
  // Dorsal fin: tall sail on bream, low ridge on pike/sturgeon.
  const tall = id === 'bream' ? 0.85 : id === 'perch' ? 0.6 : 0.34;
  const dx0 = id === 'pike' ? -L * 0.30 : -L * 0.12;
  ctx.beginPath();
  ctx.moveTo(dx0, -D * 0.42);
  ctx.quadraticCurveTo(dx0 + L * 0.10, -D * (0.42 + tall) + wag * 0.3,
    dx0 + L * 0.26, -D * 0.48);
  ctx.quadraticCurveTo(dx0 + L * 0.10, -D * 0.30, dx0, -D * 0.42);
  ctx.closePath(); ctx.fill();
  if (id === 'perch') {                    // amber dorsal edge
    ctx.strokeStyle = '#F4C46A'; ctx.lineWidth = Math.max(2, L * 0.012);
    ctx.beginPath();
    ctx.moveTo(dx0 + L * 0.02, -D * 0.55);
    ctx.quadraticCurveTo(dx0 + L * 0.10, -D * 1.0, dx0 + L * 0.24, -D * 0.52);
    ctx.stroke();
  }
  // Pectoral fin, gently rowing.
  ctx.beginPath();
  ctx.moveTo(L * 0.22, D * 0.18);
  ctx.quadraticCurveTo(L * 0.10, D * 0.62 + wag * 0.5, L * 0.02, D * 0.55);
  ctx.quadraticCurveTo(L * 0.12, D * 0.28, L * 0.22, D * 0.18);
  ctx.closePath(); ctx.fill();
  // Pelvic fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.05, D * 0.42);
  ctx.quadraticCurveTo(-L * 0.14, D * 0.78, -L * 0.22, D * 0.62);
  ctx.quadraticCurveTo(-L * 0.14, D * 0.36, -L * 0.05, D * 0.42);
  ctx.closePath(); ctx.fill();
}

function drawMarkings(ctx, id, L, D, pal) {
  ctx.save();
  bodyPath(ctx, id, L, D);
  ctx.clip();
  // Pale belly wash along the lower flank.
  ctx.fillStyle = pal.belly;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.ellipse(L * 0.02, D * 0.62, L * 0.46, D * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (id === 'bream') {                    // three dark flank bars
    ctx.fillStyle = pal.mark; ctx.globalAlpha = 0.55;
    for (let i = 0; i < 3; i++) {
      const bx = L * (0.16 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(bx, 0, L * 0.035, D * 0.62, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (id === 'pike') {              // pale spots on olive
    ctx.fillStyle = pal.mark; ctx.globalAlpha = 0.8;
    const spots = [[0.24, -0.2], [0.08, 0.05], [-0.08, -0.25], [-0.2, 0.1],
      [0.16, 0.28], [-0.02, -0.38], [-0.3, -0.12], [0.3, 0.12]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.ellipse(L * sx, D * sy, L * 0.028, D * 0.13, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (id === 'perch') {             // faint vertical bands
    ctx.fillStyle = pal.mark; ctx.globalAlpha = 0.35;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(L * (0.2 - i * 0.15), 0, L * 0.03, D * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (id === 'dart') {              // bright lateral stripe
    ctx.strokeStyle = pal.mark; ctx.lineWidth = Math.max(2, D * 0.14);
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(-L * 0.4, 0);
    ctx.quadraticCurveTo(0, -D * 0.1, L * 0.44, -D * 0.05);
    ctx.stroke(); ctx.globalAlpha = 1;
  } else if (id === 'sturgeon') {          // five armored scute plates
    for (let i = 0; i < 5; i++) {
      const px = L * (0.3 - i * 0.16);
      const py = -D * (0.30 - Math.abs(i - 2) * 0.03);
      ctx.fillStyle = pal.mark;
      ctx.beginPath();
      ctx.moveTo(px, py - D * 0.20);
      ctx.lineTo(px + L * 0.045, py);
      ctx.lineTo(px, py + D * 0.20);
      ctx.lineTo(px - L * 0.045, py);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(245,241,223,0.5)';
      ctx.beginPath(); ctx.arc(px, py - D * 0.05, L * 0.012, 0, Math.PI * 2);
      ctx.fill();
    }
    // Lateral scute row.
    ctx.fillStyle = pal.mark; ctx.globalAlpha = 0.7;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(L * (0.34 - i * 0.11), D * 0.08, L * 0.016, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawHead(ctx, id, L, D, pal) {
  // Gill curve.
  ctx.strokeStyle = 'rgba(20,38,51,0.45)';
  ctx.lineWidth = Math.max(1.6, L * 0.008);
  ctx.beginPath();
  ctx.arc(L * 0.30, 0, D * 0.42, -1.15, 1.15);
  ctx.stroke();
  // Mouth.
  ctx.strokeStyle = 'rgba(20,38,51,0.7)';
  ctx.beginPath();
  if (id === 'pike') {
    ctx.moveTo(L * 0.5, D * 0.06);
    ctx.quadraticCurveTo(L * 0.40, D * 0.16, L * 0.33, D * 0.10);
  } else if (id === 'sturgeon') {
    ctx.moveTo(L * 0.46, D * 0.22);
    ctx.quadraticCurveTo(L * 0.40, D * 0.30, L * 0.34, D * 0.24);
  } else {
    ctx.moveTo(L * 0.5, D * 0.02);
    ctx.quadraticCurveTo(L * 0.45, D * 0.12, L * 0.40, D * 0.08);
  }
  ctx.stroke();
  if (id === 'sturgeon') {                 // whisker barbels
    ctx.strokeStyle = pal.mark; ctx.lineWidth = Math.max(1.6, L * 0.007);
    for (const s of [0, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * (0.44 - s * 0.05), D * 0.26);
      ctx.quadraticCurveTo(L * 0.47, D * 0.5, L * (0.42 - s * 0.04), D * 0.66);
      ctx.stroke();
    }
  }
  // Eye: big and round on the moon perch.
  const eyeR = id === 'perch' ? D * 0.17 : D * 0.11;
  const ex = L * 0.36, ey = -D * 0.16;
  ctx.fillStyle = '#F5F1DF';
  ctx.beginPath(); ctx.arc(ex, ey, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#142633';
  ctx.beginPath(); ctx.arc(ex + eyeR * 0.25, ey, eyeR * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(ex + eyeR * 0.45, ey - eyeR * 0.3, eyeR * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawEel(ctx, L, D, pal, t) {
  // Ribbon body: a tapered sine stroke with a pale spine inside.
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    pts.push([L * (0.5 - u), Math.sin(u * 7 - t * 7) * D * 0.85 * u]);
  }
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? pal.body : pal.mark;
    ctx.lineWidth = pass === 0 ? D * 0.95 : D * 0.22;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
  }
  ctx.fillStyle = '#142633';
  ctx.beginPath(); ctx.arc(L * 0.44, -D * 0.12, D * 0.14, 0, Math.PI * 2);
  ctx.fill();
}

// Draw one fish centred at (x, y), head pointing dir (+1 right, -1 left).
// opts: rot (radians), alpha, silhouette (dark underwater shape), wagSpeed.
export function drawFish(ctx, speciesId, x, y, len, dir, t, opts = {}) {
  const pal = opts.silhouette
    ? { body: '#0D2436', belly: '#0D2436', fin: '#0D2436', mark: '#0D2436' }
    : (PALETTES[speciesId] || PALETTES.dart);
  const D = len * (DEPTH[speciesId] || 0.3);
  const wag = Math.sin(t * (opts.wagSpeed || 7)) * D * 0.16;
  ctx.save();
  ctx.translate(x, y);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.scale(dir, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (speciesId === 'eel') {
    drawEel(ctx, len, D, pal, t);
  } else {
    drawTail(ctx, speciesId, len, D, pal, wag);
    drawFins(ctx, speciesId, len, D, pal, wag);
    bodyPath(ctx, speciesId, len, D);
    const grad = ctx.createLinearGradient(0, -D * 0.6, 0, D * 0.6);
    grad.addColorStop(0, pal.body);
    grad.addColorStop(1, pal.belly);
    ctx.fillStyle = grad;
    ctx.fill();
    if (!opts.silhouette) {
      drawMarkings(ctx, speciesId, len, D, pal);
      drawHead(ctx, speciesId, len, D, pal);
      // Rim light along the back so the fish pops off dark water.
      ctx.strokeStyle = 'rgba(245,241,223,0.55)';
      ctx.lineWidth = Math.max(1.6, len * 0.008);
      ctx.beginPath();
      ctx.moveTo(len * 0.44, -D * 0.18);
      ctx.quadraticCurveTo(len * 0.05, -D * 0.62, -len * 0.36, -D * 0.2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Underwater shadow shape seen during the fight.
export function drawFishSilhouette(ctx, speciesId, x, y, len, dir, t) {
  drawFish(ctx, speciesId, x, y, len, dir, t,
    { silhouette: true, alpha: 0.55, wagSpeed: 9 });
}

// Large presentation fish for the catch card, with a soft ground shadow
// and a weighty settle offset supplied by the caller.
export function drawCatchFish(ctx, speciesId, x, y, len, t, settle = 0) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,28,0.45)';
  ctx.beginPath();
  ctx.ellipse(x, y + len * 0.24, len * 0.44, len * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawFish(ctx, speciesId, x, y + settle, len, 1, t, { wagSpeed: 3.2 });
  // Sparkle droplets around a fresh catch.
  ctx.fillStyle = 'rgba(215,240,248,0.85)';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + t * 0.7;
    const rx = x + Math.cos(a) * len * 0.42;
    const ry = y + settle + Math.sin(a) * len * 0.16;
    ctx.beginPath(); ctx.arc(rx, ry, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}

// Small species thumbnail used in log rows and the shop.
export function drawFishThumb(ctx, speciesId, x, y, len) {
  const fit = Math.min(len, 27 / (DEPTH[speciesId] || 0.3));
  drawFish(ctx, speciesId, x, y, fit, 1, 1.3, { wagSpeed: 0 });
}
