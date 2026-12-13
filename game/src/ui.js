// ui.js — HUD, panels, buttons and overlays. Buttons register themselves
// into G.buttons while drawing; input hit-tests against that list.

import { G, W, H, INK, PAPER, GOLD, CORAL, SPOTS, spot, phase, clockLabel,
  rodName, lineName, snapThreshold, clamp } from './game-state.js';
import { drawCatchFish, drawFishThumb } from './fish-art.js';
import { shopItems } from './economy.js';
import { activityLevel } from './fishing.js';
import { tensionColor } from './fight.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, "Segoe UI", sans-serif';

export function txt(ctx, str, x, y, size, color = PAPER, align = 'left',
  weight = 'normal', font = SANS) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function panel(ctx, x, y, w, h, radius = 14) {
  ctx.fillStyle = 'rgba(20,38,51,0.92)';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill(); ctx.stroke();
}

export function button(ctx, id, x, y, w, h, label, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w &&
    G.mouse.y >= y && G.mouse.y <= y + h;
  G.buttons.push({ id, x, y, w, h, disabled: !!opts.disabled });
  ctx.fillStyle = opts.disabled ? 'rgba(90,102,110,0.55)'
    : opts.primary ? (hover ? '#F7D488' : GOLD)
    : hover ? 'rgba(240,195,106,0.32)' : 'rgba(245,241,223,0.10)';
  ctx.strokeStyle = opts.disabled ? 'rgba(245,241,223,0.3)' : GOLD;
  ctx.lineWidth = hover && !opts.disabled ? 3 : 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill(); ctx.stroke();
  txt(ctx, label, x + w / 2, y + h / 2 + (opts.size || 20) * 0.36,
    opts.size || 20, opts.primary ? INK : PAPER, 'center', 'bold');
  return hover;
}

function coinIcon(ctx, x, y, r = 11) {
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#B8862E'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 3.5, 0, Math.PI * 2); ctx.stroke();
  txt(ctx, 'c', x, y + r * 0.42, r * 1.15, '#8A5E14', 'center', 'bold', SERIF);
}

export function drawHUD(ctx) {
  // Top ink band.
  const band = ctx.createLinearGradient(0, 0, 0, 92);
  band.addColorStop(0, 'rgba(13,28,42,0.88)');
  band.addColorStop(1, 'rgba(13,28,42,0.55)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, W, 92);
  ctx.fillStyle = 'rgba(240,195,106,0.5)';
  ctx.fillRect(0, 90, W, 2);

  txt(ctx, spot().name, 24, 36, 25, PAPER, 'left', 'bold', SERIF);
  const windTxt = 'Wind ' + G.wind + ' px ' + (G.windDir < 0 ? '◀' : '▶');
  txt(ctx, phase().label + '  ·  ' + spot().sub + '  ·  ' + windTxt,
    24, 66, 16, 'rgba(245,241,223,0.85)');
  txt(ctx, clockLabel(), 430, 40, 26, GOLD, 'left', 'bold');
  // Day progress ticks: four phases.
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = G.clockMin >= i * 3 ? GOLD : 'rgba(245,241,223,0.3)';
    ctx.beginPath();
    ctx.roundRect(432 + i * 34, 54, 28, 8, 4);
    ctx.fill();
  }
  txt(ctx, ['dawn', 'day', 'dusk', 'night'][
    Math.min(3, Math.floor(G.clockMin / 3))], 432, 82, 14,
    'rgba(245,241,223,0.75)');

  coinIcon(ctx, 812, 30, 12);
  txt(ctx, G.coins + ' coins', 832, 39, 24, PAPER, 'left', 'bold');
  const today = (G.todayNet >= 0 ? 'TODAY +' : 'TODAY ') + G.todayNet;
  txt(ctx, today, 832, 68, 17, G.todayNet >= 0 ? GOLD : CORAL, 'left', 'bold');
  txt(ctx, G.catches + (G.catches === 1 ? ' CATCH' : ' CATCHES'),
    1256, 39, 24, PAPER, 'right', 'bold');
  // Bite-activity bar.
  txt(ctx, 'BITE ACTIVITY', 1256, 60, 14, 'rgba(245,241,223,0.8)', 'right');
  ctx.fillStyle = 'rgba(245,241,223,0.18)';
  ctx.beginPath(); ctx.roundRect(1020, 66, 220, 14, 7); ctx.fill();
  const act = activityLevel();
  const actGrad = ctx.createLinearGradient(1020, 0, 1240, 0);
  actGrad.addColorStop(0, '#7FC4A8'); actGrad.addColorStop(1, GOLD);
  ctx.fillStyle = actGrad;
  ctx.beginPath();
  ctx.roundRect(1020, 66, Math.max(14, 220 * act), 14, 7);
  ctx.fill();
  if (G.muted) txt(ctx, 'MUTED (M)', 1256, 108, 15, CORAL, 'right', 'bold');
  if (G.t < G.savedFlashT) {
    txt(ctx, 'best day saved', 24, 108, 15, GOLD, 'left', 'bold');
  }
}

export function drawSpotSelector(ctx) {
  SPOTS.forEach((s, i) => {
    const x = 24 + i * 104, y = 100, w = 100, h = 46;
    const selected = i === G.spotIndex;
    G.buttons.push({ id: 'spot' + i, x, y, w, h, disabled: false });
    ctx.fillStyle = selected ? 'rgba(240,195,106,0.92)' : 'rgba(20,38,51,0.82)';
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = selected ? 3 : 1.6;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill(); ctx.stroke();
    txt(ctx, (i + 1) + ' ' + s.short, x + w / 2, y + 21, 15,
      selected ? INK : PAPER, 'center', 'bold');
    txt(ctx, '~' + s.biteSec + 's bites', x + w / 2, y + 39, 14,
      selected ? '#5E4A14' : 'rgba(245,241,223,0.75)', 'center');
  });
}

export function drawGearCard(ctx) {
  panel(ctx, 24, 598, 270, 96, 12);
  txt(ctx, 'TACKLE', 40, 624, 15, GOLD, 'left', 'bold');
  txt(ctx, rodName() + '  ·  ' + lineName(), 40, 648, 17, PAPER, 'left', 'bold');
  const bait = G.gear.shrimp ? 'Salt shrimp ready'
    : G.gear.lure ? 'Luminous lure tied on' : 'Plain spoon lure';
  txt(ctx, bait, 40, 672, 16, 'rgba(245,241,223,0.88)');
  if (G.gear.lure) {
    ctx.fillStyle = '#FFE9A8';
    ctx.beginPath(); ctx.arc(262, 616, 6, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawHintCard(ctx) {
  panel(ctx, 1036, 630, 220, 64, 12);
  txt(ctx, 'E shop   ·   L log', 1146, 656, 16, PAPER, 'center', 'bold');
  txt(ctx, 'Esc pause · M mute · H help', 1146, 680, 15,
    'rgba(245,241,223,0.85)', 'center');
  G.buttons.push({ id: 'openShop', x: 1036, y: 630, w: 108, h: 64 });
  G.buttons.push({ id: 'openLog', x: 1148, y: 630, w: 108, h: 64 });
}

export function drawPromptAndToast(ctx) {
  if (G.prompt && (G.screen === 'fishing' || G.screen === 'fight')) {
    ctx.font = 'bold 19px ' + SANS;
    const w = ctx.measureText(G.prompt).width + 44;
    const x = 640 - w / 2, y = G.screen === 'fight' ? 518 : 600;
    ctx.fillStyle = 'rgba(20,38,51,0.82)';
    ctx.strokeStyle = 'rgba(240,195,106,0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(x, y, w, 38, 19); ctx.fill(); ctx.stroke();
    txt(ctx, G.prompt, 640, y + 26, 19, PAPER, 'center', 'bold');
  }
  if (G.message && G.t < G.message.until) {
    ctx.font = 'bold 21px ' + SANS;
    const w = ctx.measureText(G.message.text).width + 52;
    const x = 640 - w / 2, y = 158;
    ctx.fillStyle = 'rgba(20,38,51,0.9)';
    ctx.strokeStyle = G.message.color;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, 44, 12); ctx.fill(); ctx.stroke();
    txt(ctx, G.message.text, 640, y + 30, 21, G.message.color, 'center', 'bold');
  }
}

export function drawFightMeters(ctx) {
  const f = G.fight;
  if (!f.active) return;
  const x = 490, y = 606, w = 300;
  const snap = snapThreshold();
  panel(ctx, x - 18, y - 34, w + 36, 122, 12);
  txt(ctx, 'TENSION', x, y - 12, 15, GOLD, 'left', 'bold');
  txt(ctx, Math.round(f.tension) + ' / ' + snap, x + w, y - 12, 16, PAPER,
    'right', 'bold');
  // Track with green band 35–75 and red snap zone.
  ctx.fillStyle = 'rgba(245,241,223,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 22, 8); ctx.fill();
  const gx = x + w * 35 / snap, gw = w * 40 / snap;
  ctx.fillStyle = 'rgba(110,200,140,0.5)';
  ctx.fillRect(gx, y + 3, gw, 16);
  ctx.fillStyle = 'rgba(232,111,98,0.55)';
  ctx.fillRect(x + w * 88 / snap, y + 3, w * (snap - 88) / snap, 16);
  ctx.fillStyle = tensionColor(f.tension);
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(10, w * clamp(f.tension / snap, 0, 1)), 22, 8);
  ctx.fill();
  // Stamina beneath.
  const sy = y + 32;
  txt(ctx, 'STAMINA', x, sy + 16, 14,
    'rgba(245,241,223,0.85)', 'left', 'bold');
  ctx.fillStyle = 'rgba(245,241,223,0.16)';
  ctx.beginPath(); ctx.roundRect(x + 96, sy, w - 96, 16, 7); ctx.fill();
  const frac = clamp(f.stamina / f.maxStamina, 0, 1);
  ctx.fillStyle = frac > 0.35 ? '#7FC4A8' : GOLD;
  ctx.beginPath();
  ctx.roundRect(x + 96, sy, Math.max(8, (w - 96) * frac), 16, 7);
  ctx.fill();
  txt(ctx, 'Space reel · A/D lean against the run', x + w / 2, sy + 40, 15,
    'rgba(245,241,223,0.85)', 'center');
}

export function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(10,24,38,0.34)';
  ctx.fillRect(0, 0, W, H);
  txt(ctx, 'TIDEGLASS', 640, 196, 92, PAPER, 'center', 'bold', SERIF);
  txt(ctx, 'T H E   L A S T   L I G H T', 640, 240, 26, GOLD, 'center',
    'bold', SERIF);
  txt(ctx, 'One shore, three waters, twelve minutes of changing light.',
    640, 282, 21, 'rgba(245,241,223,0.92)', 'center', 'normal', SERIF);
  panel(ctx, 390, 312, 500, 168, 14);
  const lines = [
    'Hold Space or mouse to charge, release to cast.',
    'Strike with F only when the bobber plunges —',
    'the first dip is a lie.',
    'Reel with Space, lean A/D against the run.',
    'Sell or keep, upgrade your tackle, beat your best day.',
  ];
  lines.forEach((line, i) =>
    txt(ctx, line, 640, 348 + i * 27, 18, PAPER, 'center'));
  button(ctx, 'start', 500, 508, 280, 62, 'START FISHING  (Enter)',
    { primary: true, size: 21 });
  if (G.bestDay > 0) {
    txt(ctx, 'Best day score: ' + G.bestDay, 640, 612, 19, GOLD, 'center',
      'bold');
  }
  txt(ctx, 'E shop · L log · H help · M mute · Esc pause', 640, 652, 16,
    'rgba(245,241,223,0.8)', 'center');
}

const RARITY_COLORS = { common: '#A8D4E8', uncommon: '#7FC4A8', rare: GOLD };

export function drawCatchCard(ctx) {
  const c = G.pendingCatch;
  if (!c) return;
  ctx.fillStyle = 'rgba(8,20,32,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 150, 600, 420, 16);
  txt(ctx, 'LANDED!', 640, 198, 20, GOLD, 'center', 'bold');
  txt(ctx, c.species.name, 640, 248, 46, PAPER, 'center', 'bold', SERIF);
  // Rarity chip.
  const chip = c.species.rarity.toUpperCase();
  ctx.font = 'bold 15px ' + SANS;
  const chipW = ctx.measureText(chip).width + 30;
  ctx.fillStyle = 'rgba(245,241,223,0.12)';
  ctx.strokeStyle = RARITY_COLORS[c.species.rarity];
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(640 - chipW / 2, 262, chipW, 28, 14);
  ctx.fill(); ctx.stroke();
  txt(ctx, chip, 640, 282, 15, RARITY_COLORS[c.species.rarity], 'center',
    'bold');
  const settle = Math.abs(Math.sin(Math.min(1, c.settleT) * Math.PI)) * -8 *
    (1 - Math.min(1, c.settleT));
  drawCatchFish(ctx, c.species.id, 640, 372, 400, G.t, settle);
  txt(ctx, c.kg.toFixed(1) + ' kg   ·   ' + c.spotName + '   ·   ' +
    c.phaseLabel, 640, 462, 20, PAPER, 'center', 'bold');
  txt(ctx, c.species.note, 640, 488, 16, 'rgba(245,241,223,0.8)', 'center',
    'normal', SERIF);
  button(ctx, 'sell', 392, 502, 232, 54, 'SELL ' + c.value + '  (Enter)',
    { primary: true, size: 21 });
  button(ctx, 'keep', 656, 502, 232, 54, 'KEEP  (K)', { size: 21 });
}

export function drawShop(ctx) {
  ctx.fillStyle = 'rgba(8,20,32,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 115, 700, 500, 16);
  txt(ctx, 'Tackle Shop', 330, 172, 34, PAPER, 'left', 'bold', SERIF);
  coinIcon(ctx, 852, 158, 12);
  txt(ctx, G.coins + ' coins', 872, 167, 22, GOLD, 'left', 'bold');
  txt(ctx, 'Gear is permanent unless marked one-cast. Prices are exact.',
    330, 200, 16, 'rgba(245,241,223,0.82)');
  shopItems().forEach((item, i) => {
    const y = 222 + i * 92;
    ctx.fillStyle = 'rgba(245,241,223,0.07)';
    ctx.beginPath(); ctx.roundRect(322, y, 636, 80, 12); ctx.fill();
    txt(ctx, item.name, 344, y + 34, 23, PAPER, 'left', 'bold');
    txt(ctx, item.desc, 344, y + 62, 16, 'rgba(245,241,223,0.85)');
    txt(ctx, item.kind.toUpperCase(), 700, y + 34, 14, GOLD, 'right', 'bold');
    if (item.kind === 'Owned' || item.owned) {
      button(ctx, 'buy:' + item.id, 792, y + 16, 144, 48,
        item.owned && item.id === 'shrimp' ? 'READY' : 'OWNED',
        { disabled: true, size: 18 });
    } else {
      button(ctx, 'buy:' + item.id, 792, y + 16, 144, 48,
        'BUY ' + item.price, { size: 19, primary: G.coins >= item.price,
          disabled: G.coins < item.price });
    }
  });
  button(ctx, 'closeShop', 540, 540, 200, 50, 'BACK  (E)', { size: 19 });
}

export function drawLog(ctx) {
  ctx.fillStyle = 'rgba(8,20,32,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 115, 700, 500, 16);
  txt(ctx, 'Catch Log', 330, 172, 34, PAPER, 'left', 'bold', SERIF);
  const sold = G.log.filter((e) => e.status === 'sold').length;
  const kept = G.log.filter((e) => e.status === 'kept').length;
  txt(ctx, sold + ' sold · ' + kept + ' kept · day earnings ' +
    (G.todayNet >= 0 ? '+' : '') + G.todayNet,
    950, 168, 19, GOLD, 'right', 'bold');
  txt(ctx, 'FISH', 430, 206, 14, GOLD, 'left', 'bold');
  txt(ctx, 'WEIGHT', 640, 206, 14, GOLD, 'right', 'bold');
  txt(ctx, 'WHERE', 668, 206, 14, GOLD, 'left', 'bold');
  txt(ctx, 'VALUE', 950, 206, 14, GOLD, 'right', 'bold');
  const rows = G.log.slice(-7);
  if (rows.length === 0) {
    txt(ctx, 'No catches yet. The water is waiting.', 640, 330, 21, PAPER,
      'center', 'normal', SERIF);
  }
  rows.forEach((e, i) => {
    const y = 222 + i * 50;
    ctx.fillStyle = i % 2 ? 'rgba(245,241,223,0.05)' : 'rgba(245,241,223,0.10)';
    ctx.beginPath(); ctx.roundRect(322, y, 636, 44, 9); ctx.fill();
    drawFishThumb(ctx, e.speciesId, 378, y + 22, 74);
    txt(ctx, e.name, 430, y + 30, 20, PAPER, 'left', 'bold');
    txt(ctx, e.kg.toFixed(1) + ' kg', 640, y + 30, 19, PAPER, 'right');
    txt(ctx, e.spotName.replace(' Cove', '').replace(' Mouth', '')
      .replace(' Shelf', '') + ' · ' + e.phaseLabel, 668, y + 30, 16,
      'rgba(245,241,223,0.85)');
    txt(ctx, e.status === 'sold' ? 'sold ' + e.value : 'kept ' + e.value,
      950, y + 30, 19, e.status === 'sold' ? GOLD : '#7FC4A8', 'right',
      'bold');
  });
  button(ctx, 'closeLog', 540, 540, 200, 50, 'BACK  (L)', { size: 19 });
}

export function drawDayEnd(ctx) {
  const r = G.dayReport;
  if (!r) return;
  ctx.fillStyle = 'rgba(8,20,32,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 260, 105, 760, 520, 16);
  txt(ctx, 'Day ' + r.day + ' Settled', 640, 168, 40, PAPER, 'center',
    'bold', SERIF);
  txt(ctx, r.isBest ? 'A new best day!' : 'The last light fades over the cove.',
    640, 200, 18, r.isBest ? GOLD : 'rgba(245,241,223,0.85)', 'center',
    'normal', SERIF);
  const rows = [
    ['Fish sold', r.sold + '  (' + r.grossSales + ' coins)'],
    ['Fish kept', r.kept + '  (' + r.keptKg.toFixed(1) + ' kg)'],
    ['Purchases', '-' + r.purchases + ' coins'],
    ['Net earnings', (r.net >= 0 ? '+' : '') + r.net + ' coins'],
    ['Best catch', r.bestCatch
      ? r.bestCatch.name + ' · ' + r.bestCatch.kg.toFixed(1) + ' kg · ' +
        r.bestCatch.value + ' coins' : '—'],
    ['Snapped lines / missed hooks', r.snapped + ' / ' + r.missed],
    ['Species landed', r.score.speciesCount + ' of 6'],
  ];
  rows.forEach(([label, value], i) => {
    const y = 244 + i * 36;
    txt(ctx, label, 360, y, 19, 'rgba(245,241,223,0.88)');
    txt(ctx, value, 920, y, 19, PAPER, 'right', 'bold');
  });
  ctx.strokeStyle = 'rgba(240,195,106,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(360, 500); ctx.lineTo(920, 500); ctx.stroke();
  txt(ctx, 'DAY SCORE', 360, 540, 22, GOLD, 'left', 'bold');
  txt(ctx, String(r.score.total), 920, 544, 34, GOLD, 'right', 'bold', SERIF);
  txt(ctx, 'Best day: ' + r.bestDay, 360, 572, 17,
    'rgba(245,241,223,0.85)');
  button(ctx, 'nextDay', 770, 530, 250, 56, 'FISH ANOTHER DAY',
    { primary: true, size: 19 });
  txt(ctx, 'Enter also starts the next day', 640, 606, 15,
    'rgba(245,241,223,0.75)', 'center');
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8,20,32,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 440, 225, 400, 290, 16);
  txt(ctx, 'Paused', 640, 282, 36, PAPER, 'center', 'bold', SERIF);
  txt(ctx, 'The tide waits for no one — except now.', 640, 312, 16,
    'rgba(245,241,223,0.85)', 'center', 'normal', SERIF);
  if (G.confirmTitle) {
    txt(ctx, 'Abandon this day and return to title?', 640, 356, 18, CORAL,
      'center', 'bold');
    button(ctx, 'confirmTitleYes', 486, 382, 140, 52, 'YES (R)',
      { size: 18 });
    button(ctx, 'confirmTitleNo', 654, 382, 140, 52, 'NO', { size: 18 });
    return;
  }
  button(ctx, 'resume', 520, 336, 240, 50, 'RESUME  (Esc)',
    { primary: true, size: 19 });
  button(ctx, 'restartDay', 520, 398, 240, 50, 'RESTART DAY', { size: 19 });
  button(ctx, 'toTitle', 520, 460, 240, 50, 'TITLE  (R)', { size: 19 });
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,20,32,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 100, 700, 520, 16);
  txt(ctx, 'How to Fish', 640, 158, 34, PAPER, 'center', 'bold', SERIF);
  const rows = [
    ['Aim / charge / cast', 'Mouse aim · hold Space or mouse, release'],
    ['Set the hook', 'F or click — ONLY on the decisive plunge'],
    ['False nibble', 'One quick dip. Striking spooks the fish.'],
    ['True bite', 'Dip, dip, pause, then the bobber submerges.'],
    ['Fight', 'Hold Space to reel · release to ease tension'],
    ['Lean', 'A / D against the fish\u2019s left/right run'],
    ['Tension', 'Green band is safe · 100+ snaps · 0 slips'],
    ['Catch card', 'Enter sells · K keeps in the log'],
    ['Spots', '1 / 2 / 3 or click the spot strip'],
    ['Panels', 'E shop · L log · H help · Esc pause · M mute'],
  ];
  rows.forEach(([a, b], i) => {
    const y = 200 + i * 38;
    txt(ctx, a, 340, y, 18, GOLD, 'left', 'bold');
    txt(ctx, b, 560, y, 17, PAPER);
  });
  button(ctx, 'helpClose', 540, 548, 200, 50, 'CLOSE  (H)', { size: 19 });
}
