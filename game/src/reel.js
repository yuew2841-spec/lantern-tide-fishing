// The fight: a fish on the line that must be read, not mashed. It cycles
// through calm, a telegraphed warning (the water boils, the line hums), and
// a surge. Reeling gains line but builds tension — fast during a surge.
// Easing off sheds tension but lets the fish take line back. Tension at the
// top snaps the line; progress at the top lands the fish.

import { LINE_TIERS, ROD_TIERS, VIEW } from './config.js';
import { range } from './random.js';
import { addCatch, showToast, splash } from './world.js';

export function startFight(state) {
  const caught = state.pending;
  state.phase = 'fight';
  state.fight = {
    caught,
    progress: 6,
    tension: 18,
    mood: 'calm', // calm | warning | surge
    moodTimer: range(state.next, 1.1, 2.0),
    fishX: state.bobber.x,
    leap: 0,
    reeling: false,
  };
  splash(state, state.bobber.x, VIEW.horizonY + 4, 26);
  state.events.push('hook');
  showToast(state, `Hooked: something ${caught.species.rarity} is on!`, 1.8);
}

function nextMood(state, fight) {
  const strength = fight.caught.species.fight;
  if (fight.mood === 'calm') {
    fight.mood = 'warning';
    fight.moodTimer = 0.5;
    state.events.push('warning');
  } else if (fight.mood === 'warning') {
    fight.mood = 'surge';
    fight.moodTimer = range(state.next, 0.65, 1.15) * Math.min(1.5, strength);
    fight.leap = 1;
    splash(state, fight.fishX, VIEW.horizonY + 2, 20);
    state.events.push('surge');
  } else {
    fight.mood = 'calm';
    fight.moodTimer = range(state.next, 1.2, 2.3) / Math.sqrt(strength);
  }
}

export function updateFight(state, dt, reeling) {
  const fight = state.fight;
  if (!fight) return;
  const species = fight.caught.species;
  const rod = ROD_TIERS[state.gear.rod];
  const line = LINE_TIERS[state.gear.line];
  fight.reeling = reeling;
  fight.leap = Math.max(0, fight.leap - dt * 1.6);

  fight.moodTimer -= dt;
  if (fight.moodTimer <= 0) nextMood(state, fight);

  if (reeling) {
    const gain = fight.mood === 'surge' ? 3.2 : 12.5;
    fight.progress += (gain * rod.reelRate / Math.sqrt(species.fight)) * dt;
    const strain = fight.mood === 'surge' ? 52 : fight.mood === 'warning' ? 30 : 19;
    fight.tension += strain * species.fight * line.tensionGain * dt;
    if (state.next() < dt * 6) splash(state, fight.fishX, VIEW.horizonY + 4, 3);
  } else {
    fight.progress -= 2.6 * dt;
    fight.tension -= 40 * dt;
    if (fight.mood === 'surge') fight.tension += 7 * species.fight * dt;
  }
  fight.progress = Math.max(0, Math.min(100, fight.progress));
  fight.tension = Math.max(0, Math.min(100, fight.tension));

  // The fish is drawn in from where it took the bait toward the dock.
  const startX = state.bobber ? state.bobber.x : 900;
  fight.fishX = startX + (392 - startX) * (fight.progress / 100);

  if (fight.tension >= 100) {
    showToast(state, 'The line sang, then snapped. It is gone.');
    state.events.push('snap');
    state.phase = 'aim';
    state.bobber = null;
    state.pending = null;
    state.fight = null;
    return;
  }
  if (fight.progress >= 100) landFish(state, fight);
}

function landFish(state, fight) {
  const entry = addCatch(state, fight.caught);
  state.phase = 'caughtCard';
  state.cardTimer = 3.4;
  state.pending = null;
  state.fight = null;
  splash(state, 392, VIEW.horizonY + 2, 34, '#ffe9b0');
  state.events.push(entry.species.rarity === 'legendary' ? 'legendary' : 'caught');
}

/** How the line should look: sag when slack, straight and hot when strained. */
export function lineStyle(state) {
  if (state.phase === 'fight' && state.fight) {
    const tension = state.fight.tension / 100;
    return {
      sag: 46 * (1 - tension) + 4,
      colour: tension > 0.78 ? '#ff5a4d' : tension > 0.5 ? '#ffb84d' : '#f4f8ff',
      width: 1.6 + tension * 1.4,
      shake: state.fight.mood === 'surge' ? 3.2 : state.fight.mood === 'warning' ? 1.4 : 0,
    };
  }
  return { sag: 54, colour: 'rgba(244,248,255,0.85)', width: 1.6, shake: 0 };
}
