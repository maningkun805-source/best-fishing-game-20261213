// Keyboard and mouse, translated into game intents. Coordinates are scaled
// into the game's fixed 1280x800 space whatever the window size.

import { CAST, VIEW } from './config.js';

export function attachInput(canvas, handlers) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const p = toGame(event);
    handlers.onAim(Math.max(CAST.minX, Math.min(CAST.maxX, p.x)), p);
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    handlers.onPress(toGame(event));
  });
  window.addEventListener('mouseup', () => handlers.onRelease());
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const t = event.touches[0];
    const p = toGame(t);
    handlers.onAim(Math.max(CAST.minX, Math.min(CAST.maxX, p.x)), p);
    handlers.onPress(p);
  }, { passive: false });
  canvas.addEventListener('touchend', (event) => {
    event.preventDefault();
    handlers.onRelease();
  }, { passive: false });

  const held = new Set();
  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    handlers.onKey(event.code, true);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    handlers.onKey(event.code, false);
  });

  return {
    isHeld: (code) => held.has(code),
  };
}
