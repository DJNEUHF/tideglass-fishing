// economy.js — shop catalogue, purchases, selling/keeping catches,
// day score and settlement with best-day persistence.

import { G, toast, setScreen, saveBestDay, CORAL, GOLD } from './game-state.js';
import { playEvent } from './audio.js';

// Four shop slots: next rod, next line, and the two baits/lures. Rod and
// line are permanent; shrimp is one-use; the lure lasts the run.
export function shopItems() {
  const rodNext = [
    { id: 'rod1', name: 'Tidewood rod', price: 70, kind: 'Permanent',
      desc: 'Cast to 400 px · wind drift halved' },
    { id: 'rod2', name: 'Ashglass rod', price: 150, kind: 'Permanent',
      desc: 'Cast to 460 px · fish tire 10% faster' },
    { id: 'rodMax', name: 'Ashglass rod', price: 0, kind: 'Owned',
      desc: 'The finest rod on this coast.' },
  ][G.gear.rod];
  const lineNext = [
    { id: 'line1', name: 'Braided line', price: 45, kind: 'Permanent',
      desc: 'Snap threshold 100 → 112 tension' },
    { id: 'line2', name: 'Stormline', price: 100, kind: 'Permanent',
      desc: 'Snap threshold 112 → 118 tension' },
    { id: 'lineMax', name: 'Stormline', price: 0, kind: 'Owned',
      desc: 'It hums in a gale and holds.' },
  ][G.gear.line];
  return [
    rodNext,
    lineNext,
    { id: 'shrimp', name: 'Salt shrimp bait', price: 15, kind: 'One cast',
      desc: 'Doubles bream & pike odds next cast',
      owned: G.gear.shrimp },
    { id: 'lure', name: 'Luminous lure', price: 25, kind: 'Permanent',
      desc: 'Doubles perch & eel odds at dusk/night',
      owned: G.gear.lure },
  ];
}

export function buyItem(id) {
  const item = shopItems().find((i) => i.id === id);
  if (!item || item.kind === 'Owned' || item.owned) {
    playEvent('deny');
    return false;
  }
  if (G.coins < item.price) {
    toast('Not enough coins for the ' + item.name + '.', CORAL);
    playEvent('deny');
    return false;
  }
  G.coins -= item.price;
  G.todayNet -= item.price;
  G.stats.purchases += item.price;
  if (id === 'rod1') G.gear.rod = 1;
  else if (id === 'rod2') G.gear.rod = 2;
  else if (id === 'line1') G.gear.line = 1;
  else if (id === 'line2') G.gear.line = 2;
  else if (id === 'shrimp') G.gear.shrimp = true;
  else if (id === 'lure') G.gear.lure = true;
  toast('Bought the ' + item.name + ' for ' + item.price + ' coins.', GOLD);
  playEvent('buy');
  return true;
}

function recordCatch(status, coinsEarned) {
  const c = G.pendingCatch;
  if (!c) return;
  G.log.push({
    speciesId: c.species.id, name: c.species.name, kg: c.kg,
    value: c.value, spotName: c.spotName, phaseLabel: c.phaseLabel,
    status, day: G.day,
  });
  const best = G.stats.bestCatch;
  if (!best || c.value > best.value) {
    G.stats.bestCatch = { name: c.species.name, kg: c.kg, value: c.value };
  }
  G.pendingCatch = null;
  void coinsEarned;
}

export function sellCatch() {
  const c = G.pendingCatch;
  if (!c) return;
  G.coins += c.value;
  G.todayNet += c.value;
  G.stats.sold += 1;
  G.stats.grossSales += c.value;
  toast('Sold the ' + c.species.name + ' for ' + c.value + ' coins.', GOLD);
  playEvent('coin');
  recordCatch('sold', c.value);
  setScreen('fishing');
}

export function keepCatch() {
  const c = G.pendingCatch;
  if (!c) return;
  G.stats.kept += 1;
  G.stats.keptKg = Math.round((G.stats.keptKg + c.kg) * 10) / 10;
  toast('Kept the ' + c.species.name + ' in your log.', GOLD);
  playEvent('ui');
  recordCatch('kept', 0);
  setScreen('fishing');
}

// Score: net earnings + 5 per landed fish + 2 per kept kg
// + 20 for a full species set − 10 per snap − 5 per missed hook.
export function calculateDayScore() {
  const s = G.stats;
  const landed = s.sold + s.kept;
  const speciesCount = Object.keys(s.speciesSeen).length;
  const parts = {
    net: G.todayNet,
    landedBonus: landed * 5,
    keptBonus: Math.round(s.keptKg * 2),
    setBonus: speciesCount >= 6 ? 20 : 0,
    snapPenalty: s.snapped * 10,
    missPenalty: s.missed * 5,
  };
  parts.total = parts.net + parts.landedBonus + parts.keptBonus +
    parts.setBonus - parts.snapPenalty - parts.missPenalty;
  parts.speciesCount = speciesCount;
  return parts;
}

export function settleDay() {
  const score = calculateDayScore();
  const isBest = score.total > G.bestDay;
  if (isBest) {
    G.bestDay = score.total;
    saveBestDay();
  }
  G.dayReport = {
    day: G.day,
    sold: G.stats.sold,
    kept: G.stats.kept,
    keptKg: G.stats.keptKg,
    grossSales: G.stats.grossSales,
    purchases: G.stats.purchases,
    net: G.todayNet,
    bestCatch: G.stats.bestCatch,
    snapped: G.stats.snapped,
    missed: G.stats.missed,
    score,
    bestDay: G.bestDay,
    isBest,
  };
  G.cast.mode = 'idle';
  G.cast.cue = 'none';
  setScreen('dayend');
  playEvent('fanfare');
}
