// The state of one Lantern Tide save and the clock that drives it. This file
// owns the shape of the game state, the day cycle (dawn to dusk, then the
// tally), the creel and log bookkeeping, and the ambient life (shadow fish,
// splash particles, toasts). Casting lives in cast.js, the fight in reel.js,
// the shop in shop.js; updateGame here stitches them together each tick.

import { BAITS, DAY, SPOTS, SPECIES, STARTING_COINS, VIEW } from './config.js';
import { makeRandom, range } from './random.js';
import { updateCast } from './cast.js';
import { updateFight } from './reel.js';

export function createGame(seed = 1) {
  const state = {
    seed,
    next: makeRandom(seed),
    screen: 'title', // title | play | dayEnd
    phase: 'aim', // aim | charging | flight | wait | bite | fight | caughtCard
    overlay: null, // null | shop | log
    day: 1,
    minute: DAY.startMinute,
    coins: STARTING_COINS,
    gear: { rod: 1, line: 1, lantern: false },
    ownedBaits: ['worm'],
    baitId: 'worm',
    spotIndex: 0,
    aimX: 640,
    charge: 0,
    chargeDir: 1,
    bobber: null,
    pending: null, // the secret fish on its way to the bait
    biteTimer: 0,
    nibbleAt: [],
    biteWindow: 0,
    fight: null,
    cardTimer: 0,
    lastCatch: null,
    creel: [], // landed today, not yet sold
    log: [], // every fish landed today, sold or not
    haulValue: 0, // what today has been worth so far, sold or not
    lifetimeCaught: 0,
    lifetimeEarned: 0,
    toast: null,
    events: [], // sound cues for audio.js, drained by main.js
    particles: [],
    shadows: [],
    animT: 0,
    muted: false,
    frozen: false, // screenshot scenes hold the world still
  };
  seedShadows(state);
  return state;
}

/** Ambient fish silhouettes cruising under the surface, purely for life. */
function seedShadows(state) {
  state.shadows = [];
  for (let i = 0; i < 8; i += 1) {
    state.shadows.push({
      species: SPECIES[i % SPECIES.length],
      x: range(state.next, 380, 1240),
      y: range(state.next, VIEW.horizonY + 55, VIEW.height - 45),
      dir: state.next() < 0.5 ? -1 : 1,
      speed: range(state.next, 14, 38),
      length: range(state.next, 46, 105),
      phase: range(state.next, 0, Math.PI * 2),
    });
  }
}

export function spotOf(state) {
  return SPOTS[state.spotIndex];
}

export function baitOf(state) {
  return BAITS.find((bait) => bait.id === state.baitId) ?? BAITS[0];
}

/** "06:40" for the HUD clock. */
export function clockLabel(minute) {
  const h = Math.floor(minute / 60);
  const m = Math.floor(minute % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** The named stretch of day a minute falls in; drives sky and fish alike. */
export function phaseOfDay(minute) {
  if (minute < 480) return 'Dawn';
  if (minute < 660) return 'Morning';
  if (minute < 900) return 'Midday';
  if (minute < 1080) return 'Afternoon';
  return 'Dusk';
}

/** A short hint about what the water wants right now, shown under the HUD. */
export function waterHint(state) {
  const phase = phaseOfDay(state.minute);
  if (phase === 'Dawn') return 'Dawn feed: trout and perch rise in deep, clear water.';
  if (phase === 'Morning') return 'Morning: darters patrol the reed channel.';
  if (phase === 'Midday') return 'Midday glare: carp grub the bottom for scented bait.';
  if (phase === 'Afternoon') return 'Afternoon: pike hunt flashes along the reeds.';
  return state.gear.lantern
    ? 'Dusk: your lantern is lit. Eels and old Lanternback stir.'
    : 'Dusk: eels wake in the deep. A lantern would help.';
}

export function creelValue(state) {
  return state.creel.reduce((sum, fish) => sum + fish.value, 0);
}

export function bestCatchToday(state) {
  return state.log.reduce((best, fish) => (!best || fish.value > best.value ? fish : best), null);
}

export function showToast(state, text, seconds = 2.6) {
  state.toast = { text, until: state.animT + seconds };
}

export function splash(state, x, y, count = 16, colour = '#dff4ff') {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x, y,
      vx: range(state.next, -95, 95),
      vy: range(state.next, -240, -60),
      life: range(state.next, 0.35, 0.8),
      age: 0,
      size: range(state.next, 1.6, 3.6),
      colour,
    });
  }
}

/** Record a landed fish in the creel, the log and the day's haul. */
export function addCatch(state, caught) {
  const entry = { ...caught, minute: Math.floor(state.minute), spot: spotOf(state).name };
  state.creel.push(entry);
  state.log.push(entry);
  state.haulValue += caught.value;
  state.lifetimeCaught += 1;
  state.lastCatch = entry;
  return entry;
}

/** Dusk: stop fishing and show the tally. Unsold fish still count in haul. */
export function finishDay(state) {
  state.screen = 'dayEnd';
  state.phase = 'aim';
  state.overlay = null;
  state.bobber = null;
  state.fight = null;
  state.pending = null;
  state.events.push('dayEnd');
}

/** Next dawn: coins and gear carry over, the creel and log start fresh.
 *  Anything left unsold is sold overnight at the dock price. */
export function startNextDay(state) {
  const overnight = creelValue(state);
  state.coins += overnight;
  state.lifetimeEarned += overnight;
  state.day += 1;
  state.minute = DAY.startMinute;
  state.creel = [];
  state.log = [];
  state.haulValue = 0;
  state.lastCatch = null;
  state.screen = 'play';
  state.phase = 'aim';
  state.overlay = null;
  seedShadows(state);
  showToast(state, overnight > 0
    ? `Day ${state.day}. Yesterday's creel sold overnight for $${overnight}.`
    : `Day ${state.day}. The lake is glassy and waiting.`);
}

/**
 * Advance the whole game by dt seconds. `input.reeling` is whether the
 * player is holding the reel control right now. Sound cues accumulate in
 * state.events for the caller to drain.
 */
export function updateGame(state, dt, input = {}) {
  if (state.frozen) return;
  state.animT += dt;
  updateAmbient(state, dt);
  if (state.screen !== 'play' || state.overlay) return;

  // The clock runs while you fish; a fight in progress may run past dusk,
  // and the day ends the moment the line is clear again.
  state.minute += dt * DAY.minutesPerSecond;
  if (state.minute >= DAY.endMinute && state.phase !== 'fight' && state.phase !== 'caughtCard') {
    finishDay(state);
    return;
  }

  if (state.phase === 'fight') updateFight(state, dt, Boolean(input.reeling));
  else if (state.phase === 'caughtCard') {
    state.cardTimer -= dt;
    if (state.cardTimer <= 0) {
      state.phase = 'aim';
      state.bobber = null;
      if (state.minute >= DAY.endMinute) finishDay(state);
    }
  } else {
    updateCast(state, dt);
  }
}

function updateAmbient(state, dt) {
  for (const shadow of state.shadows) {
    shadow.x += shadow.dir * shadow.speed * dt;
    shadow.phase += dt * 3;
    if (shadow.x < 330) { shadow.x = 330; shadow.dir = 1; }
    if (shadow.x > 1260) { shadow.x = 1260; shadow.dir = -1; }
  }
  state.particles = state.particles.filter((particle) => {
    particle.age += dt;
    particle.vy += 620 * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    return particle.age < particle.life;
  });
  if (state.toast && state.animT > state.toast.until) state.toast = null;
}
