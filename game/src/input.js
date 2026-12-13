// Keyboard and mouse, translated into plain game verbs. This file knows
// nothing about the rules: it reports where the pointer is (in the game's
// 1280x720 space), when the main button or Space goes down and up, and
// which named key was pressed. main.js decides what each verb means.

import { VIEW } from './config.js';

const KEY_ACTIONS = {
  Digit1: 'spot1', Digit2: 'spot2', Digit3: 'spot3',
  KeyQ: 'baitPrev', KeyE: 'baitNext',
  KeyL: 'log', KeyB: 'shop', KeyM: 'mute', KeyR: 'restart',
  Enter: 'confirm', Escape: 'close',
  ArrowLeft: 'aimLeft', ArrowRight: 'aimRight',
};

export function attachInput(canvas, handlers) {
  const held = { pointer: false, space: false };

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = toGameCoords(event);
    handlers.onAim(point.x, point.y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const point = toGameCoords(event);
    held.pointer = true;
    handlers.onPress(point.x, point.y);
  });
  window.addEventListener('pointerup', (event) => {
    if (event.button !== 0 || !held.pointer) return;
    held.pointer = false;
    handlers.onRelease();
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space') {
      event.preventDefault();
      held.space = true;
      handlers.onPress(null, null);
      return;
    }
    const action = KEY_ACTIONS[event.code];
    if (action) handlers.onKey(action);
  });
  window.addEventListener('keyup', (event) => {
    if (event.code !== 'Space' || !held.space) return;
    held.space = false;
    handlers.onRelease();
  });

  return {
    /** True while Space or the mouse button is held — the reel control. */
    isHolding: () => held.pointer || held.space,
  };
}
