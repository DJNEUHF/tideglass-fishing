// input.js — pointer/keyboard mapping into logical 1280x720 coordinates,
// with key-repeat protection. Game logic lives in main's handlers.

import { G, W, H } from './game-state.js';

function toLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

// Topmost registered button under a point, or null.
export function hitButton(x, y) {
  for (let i = G.buttons.length - 1; i >= 0; i--) {
    const b = G.buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

export function bindInput(canvas, handlers) {
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(canvas, event);
    G.mouse.x = p.x; G.mouse.y = p.y;
    G.aim.x = p.x; G.aim.y = p.y;
    handlers.onMove(p);
  });
  canvas.addEventListener('pointerdown', (event) => {
    canvas.focus();
    const p = toLogical(canvas, event);
    G.mouse.x = p.x; G.mouse.y = p.y;
    G.aim.x = p.x; G.aim.y = p.y;
    G.mouse.down = true;
    handlers.onPointerDown(p, event.button);
  });
  window.addEventListener('pointerup', (event) => {
    if (!G.mouse.down) return;
    G.mouse.down = false;
    handlers.onPointerUp(toLogical(canvas, event));
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
        .includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;              // one action per physical press
    G.keys[event.code] = true;
    handlers.onKey(event.code, true);
  });
  window.addEventListener('keyup', (event) => {
    G.keys[event.code] = false;
    handlers.onKey(event.code, false);
  });
  window.addEventListener('blur', () => {
    G.keys = {};
    G.mouse.down = false;
  });
}

export function keyHeld(code) { return !!G.keys[code]; }
