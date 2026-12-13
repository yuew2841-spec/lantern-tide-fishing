// Lantern Tide's wiring: the canvas, the frame loop, and the translation of
// input verbs into game actions. The rules live in world/cast/reel/shop,
// the painting in render.js, the sounds in audio.js — this file only
// connects them and routes clicks to the rectangles render.js drew.

import { BAITS, SPOTS, VIEW } from './config.js';
import { createAudio } from './audio.js';
import { beginCharge, clampAim, releaseCast, setAim, strike } from './cast.js';
import { attachInput } from './input.js';
import { UI, render, shopRowRect } from './render.js';
import { applyShot } from './shots.js';
import { buyItem, sellCreel, shopRows } from './shop.js';
import { createGame, showToast, startNextDay, updateGame } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;

let state = createGame(seed);
const shot = params.get('shot');
if (shot) applyShot(state, shot);

const audio = createAudio();
let reelClickTimer = 0;

function inside(rect, x, y) {
  return x !== null && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function cycleBait(step) {
  const owned = BAITS.filter((bait) => state.ownedBaits.includes(bait.id));
  const index = owned.findIndex((bait) => bait.id === state.baitId);
  const next = owned[(index + step + owned.length) % owned.length];
  state.baitId = next.id;
  showToast(state, `Bait: ${next.name}. ${next.blurb}`, 2.2);
  audio.play('ui');
}

function pickSpot(index) {
  if (state.phase !== 'aim') return;
  state.spotIndex = index;
  state.aimX = clampAim(state, (SPOTS[index].minX + SPOTS[index].maxX) / 2);
  showToast(state, `${SPOTS[index].name}. ${SPOTS[index].blurb}`, 2.4);
  audio.play('ui');
}

function toggleOverlay(name) {
  if (state.screen !== 'play') return;
  if (name === 'shop' && state.phase !== 'aim') {
    showToast(state, 'Finish with this cast before shopping.');
    return;
  }
  state.overlay = state.overlay === name ? null : name;
  audio.play('ui');
}

function onPress(x, y) {
  audio.unlock();
  if (state.screen === 'title') {
    state.screen = 'play';
    showToast(state, 'Dawn. Aim with the mouse, hold to charge your cast.', 3.2);
    audio.play('ui');
    return;
  }
  if (state.screen === 'dayEnd') {
    if (x === null || inside(UI.nextDayButton, x, y)) startNextDay(state);
    return;
  }
  // HUD and bottom-bar buttons first, wherever the line is.
  if (inside(UI.logButton, x, y)) return toggleOverlay('log');
  if (inside(UI.shopButton, x, y)) return toggleOverlay('shop');
  for (let i = 0; i < UI.spotTabs.length; i += 1) {
    if (inside(UI.spotTabs[i], x, y)) return pickSpot(i);
  }
  if (inside(UI.baitButton, x, y)) return cycleBait(1);

  if (state.overlay === 'shop') {
    if (inside(UI.shopClose, x, y)) state.overlay = null;
    else if (inside(UI.sellButton, x, y)) sellCreel(state);
    else {
      const rows = shopRows(state);
      for (let i = 0; i < rows.length; i += 1) {
        if (inside(shopRowRect(i), x, y)) buyItem(state, rows[i].item.id);
      }
    }
    return;
  }
  if (state.overlay === 'log') {
    state.overlay = null;
    return;
  }

  if (state.phase === 'aim') beginCharge(state);
  else if (state.phase === 'wait' || state.phase === 'bite') strike(state);
  else if (state.phase === 'caughtCard') state.cardTimer = Math.min(state.cardTimer, 0.05);
  // During a fight, holding is the action; input.isHolding() reports it.
}

function onRelease() {
  if (state.screen === 'play' && !state.overlay && state.phase === 'charging') {
    releaseCast(state);
  }
}

function onKey(action) {
  audio.unlock();
  if (action === 'mute') {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    showToast(state, state.muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (action === 'restart') {
    const muted = state.muted;
    state = createGame(seed);
    state.muted = muted;
    return;
  }
  if (state.screen === 'title' && action === 'confirm') return onPress(null, null);
  if (state.screen === 'dayEnd' && action === 'confirm') return startNextDay(state);
  if (state.screen !== 'play') return;
  if (action === 'close') state.overlay = null;
  else if (action === 'log') toggleOverlay('log');
  else if (action === 'shop') toggleOverlay('shop');
  else if (action === 'spot1') pickSpot(0);
  else if (action === 'spot2') pickSpot(1);
  else if (action === 'spot3') pickSpot(2);
  else if (action === 'baitPrev') cycleBait(-1);
  else if (action === 'baitNext') cycleBait(1);
  else if (action === 'aimLeft') setAim(state, state.aimX - 26);
  else if (action === 'aimRight') setAim(state, state.aimX + 26);
}

const input = attachInput(canvas, {
  onAim: (x) => { if (!state.overlay) setAim(state, x); },
  onPress,
  onRelease,
  onKey,
});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  updateGame(state, dt, { reeling: input.isHolding() });
  for (const event of state.events.splice(0)) audio.play(event);
  if (state.phase === 'fight' && input.isHolding()) {
    reelClickTimer -= dt;
    if (reelClickTimer <= 0) {
      audio.play('reel');
      reelClickTimer = 0.09;
    }
  }
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for the maker's own checks in the console.
window.__lanternTide = { get state() { return state; } };
