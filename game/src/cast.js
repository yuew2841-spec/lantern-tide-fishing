// The cast and the wait: aiming the marker, the charge meter with its green
// sweet band, the bobber's flight, the nibbles that telegraph interest, and
// the bite window the player must answer. Hooking hands over to reel.js.

import { ROD_TIERS, ROD_TIP, VIEW } from './config.js';
import { biteDelay, rollCatch } from './fish.js';
import { baitOf, showToast, splash, spotOf } from './world.js';
import { startFight } from './reel.js';

/** The sweet band on the charge meter; better rods widen it. */
export function sweetBand(state) {
  const half = 0.09 + (state.gear.rod - 1) * 0.035;
  return { centre: 0.72, low: 0.72 - half, high: 0.72 + half };
}

/** Where the marker may sit: inside the spot, and inside the rod's reach. */
export function clampAim(state, x) {
  const spot = spotOf(state);
  const reach = ROD_TIERS[state.gear.rod].maxCastX;
  return Math.max(spot.minX, Math.min(Math.min(spot.maxX, reach), x));
}

export function setAim(state, x) {
  if (state.phase === 'aim') state.aimX = clampAim(state, x);
}

export function beginCharge(state) {
  if (state.phase !== 'aim' || state.overlay) return;
  state.phase = 'charging';
  state.charge = 0;
  state.chargeDir = 1;
}

/**
 * Let go: power near the sweet band lands on the marker, underpowered casts
 * fall short, overpowered ones sail past it. The bobber then flies a simple
 * arc to the landing point.
 */
export function releaseCast(state) {
  if (state.phase !== 'charging') return;
  const band = sweetBand(state);
  const error = state.charge - band.centre;
  const landingX = clampAim(state, state.aimX + error * 460);
  const flightTime = 0.55 + Math.abs(landingX - ROD_TIP.x) / 1600;
  state.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y,
    fromX: ROD_TIP.x, fromY: ROD_TIP.y,
    toX: landingX, toY: VIEW.horizonY + 6,
    t: 0, flightTime,
    dip: 0, rippleT: 0,
  };
  state.phase = 'flight';
  state.events.push('cast');
}

/** Depth of the water a landing point sits in, blending spot and distance. */
function depthAt(state, x) {
  const spot = spotOf(state);
  const across = (x - spot.minX) / Math.max(1, spot.maxX - spot.minX);
  return Math.max(0.05, Math.min(1, spot.depth + (across - 0.5) * 0.22));
}

/** The bobber has landed: secretly roll who is coming and when. */
function settleBobber(state) {
  const cast = {
    depth: depthAt(state, state.bobber.x),
    minute: state.minute,
    bait: baitOf(state),
    hasLantern: state.gear.lantern,
  };
  const caught = rollCatch(state.next, cast);
  cast.species = caught.species;
  state.pending = caught;
  state.biteTimer = biteDelay(state.next, cast);
  // Two or three nibbles on the way in, so the wait reads as a story.
  state.nibbleAt = [0.45, 0.72, 0.9]
    .filter(() => state.next() < 0.8)
    .map((fraction) => state.biteTimer * fraction);
  state.phase = 'wait';
  splash(state, state.bobber.x, state.bobber.y, 10);
  state.events.push('plop');
}

export function updateCast(state, dt) {
  if (state.phase === 'charging') {
    state.charge += state.chargeDir * dt * 0.95;
    if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
    if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
    return;
  }
  if (state.phase === 'flight' && state.bobber) {
    const bobber = state.bobber;
    bobber.t += dt / bobber.flightTime;
    const t = Math.min(1, bobber.t);
    bobber.x = bobber.fromX + (bobber.toX - bobber.fromX) * t;
    bobber.y = bobber.fromY + (bobber.toY - bobber.fromY) * t - Math.sin(t * Math.PI) * 150;
    if (t >= 1) settleBobber(state);
    return;
  }
  if (state.phase === 'wait' && state.bobber) {
    state.bobber.rippleT += dt;
    state.bobber.dip = Math.max(0, state.bobber.dip - dt * 2.4);
    state.biteTimer -= dt;
    while (state.nibbleAt.length && state.biteTimer <= state.nibbleAt[0]) {
      state.nibbleAt.shift();
      state.bobber.dip = 0.55;
      splash(state, state.bobber.x, state.bobber.y, 4);
      state.events.push('nibble');
    }
    if (state.biteTimer <= 0) {
      state.phase = 'bite';
      // Rare fish give you less time to answer.
      const rarity = state.pending.species.rarity;
      state.biteWindow = rarity === 'legendary' ? 0.75 : rarity === 'rare' ? 0.9 : 1.1;
      state.bobber.dip = 1;
      splash(state, state.bobber.x, state.bobber.y, 22);
      state.events.push('bite');
    }
    return;
  }
  if (state.phase === 'bite' && state.bobber) {
    state.bobber.rippleT += dt;
    state.biteWindow -= dt;
    if (state.biteWindow <= 0) {
      showToast(state, 'It spat the hook and melted into the dark.');
      state.events.push('escape');
      clearLine(state);
    }
  }
}

export function clearLine(state) {
  state.phase = 'aim';
  state.bobber = null;
  state.pending = null;
  state.fight = null;
}

/**
 * The player strikes. During the bite window that hooks the fish; during
 * the wait it only frightens whatever was circling the bait.
 */
export function strike(state) {
  if (state.phase === 'bite') {
    startFight(state);
    return true;
  }
  if (state.phase === 'wait') {
    showToast(state, 'Too soon — you yanked the bait away from it.');
    state.events.push('escape');
    clearLine(state);
    return false;
  }
  return false;
}

/** A shadow fish homing on the bobber, for the renderer to hint at. */
export function approachingShadow(state) {
  if (!state.bobber || (state.phase !== 'wait' && state.phase !== 'bite')) return null;
  const closeness = state.phase === 'bite' ? 1 : Math.max(0, 1 - state.biteTimer / 6);
  return {
    species: state.pending.species,
    x: state.bobber.x - 130 * (1 - closeness) - 24,
    y: VIEW.horizonY + 74 - closeness * 34,
    length: 64 * state.pending.species.size + 30,
    alpha: 0.16 + closeness * 0.3,
  };
}

