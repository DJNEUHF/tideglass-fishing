// main.js — boot, query parsing, the animation loop, input routing and
// frame rendering. All rules live in the modules this file wires together.

import { G, resetDay, setScreen, advanceClock, phaseIndex, loadBestDay,
  saveMuted, toast, updateFx, drawFx, rollWind, spot, CORAL }
  from './game-state.js';
import { drawWorld } from './world.js';
import { beginCharge, releaseCast, updateBobber, resolveBite, cancelCast,
  drawFishing } from './fishing.js';
import { updateFight, drawFight } from './fight.js';
import { buyItem, sellCatch, keepCatch, settleDay } from './economy.js';
import { initAudio, playEvent, updateAmbience, setMuted } from './audio.js';
import { bindInput, hitButton, keyHeld } from './input.js';
import { loadDemo } from './demo.js';
import { drawHUD, drawSpotSelector, drawGearCard, drawHintCard,
  drawPromptAndToast, drawFightMeters, drawTitle, drawCatchCard, drawShop,
  drawLog, drawDayEnd, drawPause, drawHelp } from './ui.js';

let lastPhase = 0;
let lastTimestamp = 0;

export function startGame(canvas, search) {
  const ctx = canvas.getContext('2d');
  loadBestDay();
  if (!loadDemo(search)) {
    G.screen = 'title';
    resetDay(true);
    G.screen = 'title';
  }
  lastPhase = phaseIndex();
  bindInput(canvas, {
    onMove: () => {},
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
    onKey: handleKey,
  });
  requestAnimationFrame((ts) => frame(ctx, ts));
}

function frame(ctx, timestamp) {
  const dt = Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
  lastTimestamp = timestamp;
  if (!G.frozen && !G.paused && !G.help) update(dt);
  renderFrame(ctx);
  requestAnimationFrame((ts) => frame(ctx, ts));
}

function update(dt) {
  G.t += dt;
  updateFx(dt);
  const clockScreens = ['fishing', 'fight', 'shop', 'log'];
  if (clockScreens.includes(G.screen)) {
    const dayOver = advanceClock(dt);
    const ph = phaseIndex();
    if (ph !== lastPhase) {
      lastPhase = ph;
      updateAmbience();
      toast(['Dawn breaks over the water.', 'Full day on the coast.',
        'Dusk — the big fish stir.', 'Night. Lanterns on the shelf.'][ph]);
    }
    if (dayOver && G.screen !== 'fight') {
      settleDay();
      return;
    }
  }
  if (G.screen === 'fishing') updateBobber(dt);
  if (G.screen === 'fight') {
    updateFight(dt, {
      reel: keyHeld('Space') || G.mouse.down,
      lean: (keyHeld('KeyA') || keyHeld('ArrowLeft') ? -1 : 0) +
        (keyHeld('KeyD') || keyHeld('ArrowRight') ? 1 : 0),
    });
  }
  if (G.screen === 'catch' && G.pendingCatch) {
    G.pendingCatch.settleT = Math.min(1, G.pendingCatch.settleT + dt * 1.5);
  }
}

export function renderFrame(ctx) {
  G.buttons = [];
  drawWorld(ctx);
  drawFishing(ctx);
  drawFight(ctx);
  drawFx(ctx);
  if (G.screen !== 'title') {
    drawHUD(ctx);
    drawSpotSelector(ctx);
    drawGearCard(ctx);
    drawHintCard(ctx);
    drawPromptAndToast(ctx);
    drawFightMeters(ctx);
  }
  if (G.screen === 'title') drawTitle(ctx);
  if (G.screen === 'catch') drawCatchCard(ctx);
  if (G.screen === 'shop') drawShop(ctx);
  if (G.screen === 'log') drawLog(ctx);
  if (G.screen === 'dayend') drawDayEnd(ctx);
  if (G.paused) drawPause(ctx);
  if (G.help) drawHelp(ctx);
}

function selectSpot(index) {
  if (G.screen === 'fight') {
    toast('Land this fish before moving spots!', CORAL);
    playEvent('deny');
    return;
  }
  if (index === G.spotIndex) return;
  cancelCast();                            // moving cancels an unhooked cast
  G.spotIndex = index;
  rollWind();
  updateAmbience();
  toast(spot().name + ' — ' + spot().sub);
  playEvent('ui');
}

function startRun() {
  resetDay(true);
  lastPhase = 0;
  setScreen('fishing');
  toast('Dawn at Glasswater Cove. Hold Space to cast.');
  playEvent('ui');
}

function nextDay() {
  G.day += 1;
  resetDay(false);
  lastPhase = 0;
  setScreen('fishing');
  toast('Day ' + G.day + ' — dawn again. The fish are heavier now.');
  playEvent('ui');
}

// Every clickable control in the game funnels through here.
export function activateControl(id) {
  if (id.startsWith('spot')) { selectSpot(Number(id.slice(4))); return; }
  if (id.startsWith('buy:')) { buyItem(id.slice(4)); return; }
  switch (id) {
    case 'start': startRun(); break;
    case 'sell': sellCatch(); break;
    case 'keep': keepCatch(); break;
    case 'openShop':
      if (G.screen === 'fishing') { setScreen('shop'); playEvent('ui'); }
      break;
    case 'openLog':
      if (G.screen === 'fishing') { setScreen('log'); playEvent('ui'); }
      break;
    case 'closeShop': setScreen('fishing'); playEvent('ui'); break;
    case 'closeLog': setScreen('fishing'); playEvent('ui'); break;
    case 'nextDay': nextDay(); break;
    case 'resume': G.paused = false; playEvent('ui'); break;
    case 'restartDay':
      resetDay(false); lastPhase = 0; setScreen('fishing');
      toast('Day restarted at dawn.');
      break;
    case 'toTitle': G.confirmTitle = true; playEvent('ui'); break;
    case 'confirmTitleYes':
      G.paused = false; G.confirmTitle = false;
      resetDay(true); setScreen('title');
      break;
    case 'confirmTitleNo': G.confirmTitle = false; break;
    case 'helpClose': G.help = false; playEvent('ui'); break;
    default: break;
  }
}

function handlePointerDown(point) {
  initAudio();
  if (G.frozen) return;
  const btn = hitButton(point.x, point.y);
  if (btn && !btn.disabled) { activateControl(btn.id); return; }
  if (btn && btn.disabled) { playEvent('deny'); return; }
  if (G.paused || G.help) return;
  if (G.screen === 'fishing') {
    if (G.cast.mode === 'waiting') resolveBite();
    else if (G.cast.mode === 'idle') beginCharge();
    else playEvent('ui');
  } else if (G.screen === 'fight') {
    playEvent('ui');                       // holding the mouse reels
  }
}

function handlePointerUp() {
  if (G.frozen || G.paused || G.help) return;
  if (G.screen === 'fishing' && G.cast.mode === 'charging') releaseCast();
}

function handleKey(code, down) {
  if (down) initAudio();
  if (G.frozen) return;
  if (!down) {
    if (code === 'Space' && G.screen === 'fishing' &&
        G.cast.mode === 'charging' && !G.paused && !G.help) {
      releaseCast();
    }
    return;
  }
  if (code === 'KeyM') {
    setMuted(!G.muted);
    saveMuted();
    toast(G.muted ? 'Sound muted.' : 'Sound on.');
    return;
  }
  if (code === 'Escape') {
    if (G.help) { G.help = false; return; }
    if (G.screen === 'shop' || G.screen === 'log') {
      setScreen('fishing'); return;
    }
    if (G.screen !== 'title' && G.screen !== 'dayend') {
      G.paused = !G.paused;
      G.confirmTitle = false;
      playEvent('ui');
    }
    return;
  }
  if (G.paused) {
    if (code === 'KeyR') {
      if (G.confirmTitle) activateControl('confirmTitleYes');
      else G.confirmTitle = true;
    }
    return;
  }
  if (code === 'KeyH') { G.help = !G.help; playEvent('ui'); return; }
  if (G.help) return;

  if (G.screen === 'title') {
    if (code === 'Enter' || code === 'Space') startRun();
    return;
  }
  if (G.screen === 'dayend') {
    if (code === 'Enter') nextDay();
    return;
  }
  if (G.screen === 'catch') {
    if (code === 'Enter') sellCatch();
    if (code === 'KeyK') keepCatch();
    return;
  }
  if (code === 'KeyE') {
    if (G.screen === 'shop') setScreen('fishing');
    else if (G.screen === 'fishing') setScreen('shop');
    playEvent('ui');
    return;
  }
  if (code === 'KeyL') {
    if (G.screen === 'log') setScreen('fishing');
    else if (G.screen === 'fishing') setScreen('log');
    playEvent('ui');
    return;
  }
  if (G.screen === 'shop' || G.screen === 'log') return;
  if (code === 'Digit1') selectSpot(0);
  if (code === 'Digit2') selectSpot(1);
  if (code === 'Digit3') selectSpot(2);
  if (G.screen === 'fishing') {
    if (code === 'Space' && G.cast.mode === 'idle') beginCharge();
    if (code === 'KeyF' && G.cast.mode === 'waiting') resolveBite();
  }
}
