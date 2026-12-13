// The screenshot scenes behind ?shot=cover|bite|shop|dusk&seed=N. Each one
// builds a real game state through the same bookkeeping the game itself
// uses (addCatch fills the creel, log and haul), then freezes the clock so
// the frame is repeatable. Nothing here draws: render.js paints these states
// exactly as it paints live play.

import { SPECIES } from './config.js';
import { addCatch } from './world.js';

function species(id) {
  return SPECIES.find((entry) => entry.id === id);
}

/** Land a fish at a set minute, optionally already sold out of the creel. */
function landAt(state, id, weightKg, value, minute, sold = false) {
  state.minute = minute;
  const entry = addCatch(state, { species: species(id), weightKg, value });
  if (sold) state.creel = state.creel.filter((fish) => fish !== entry);
  return entry;
}

/** Seven fish by dusk, the eighth on the line and surging: the cover. */
function coverScene(state) {
  state.screen = 'play';
  state.spotIndex = 2;
  state.baitId = 'shrimp';
  state.ownedBaits = ['worm', 'shrimp'];
  state.gear = { rod: 2, line: 2, lantern: true };
  state.coins = 64;
  landAt(state, 'moonscale-perch', 0.62, 19, 402, true);
  landAt(state, 'ember-minnow', 0.21, 5, 468, true);
  landAt(state, 'reed-darter', 0.48, 11, 551, true);
  landAt(state, 'copperfin-carp', 1.35, 32, 724, true);
  landAt(state, 'velvet-pike', 0.94, 49, 913);
  landAt(state, 'bramble-catfish', 1.61, 45, 1042);
  landAt(state, 'lantern-eel', 0.88, 60, 1116);
  state.minute = 1148;
  state.phase = 'fight';
  state.overlay = 'log';
  state.bobber = { x: 1010, y: 444, dip: 1, rippleT: 0 };
  state.fight = {
    caught: { species: species('old-lanternback'), weightKg: 4.6, value: 437 },
    progress: 58,
    tension: 71,
    mood: 'surge',
    moodTimer: 0.8,
    fishX: 668,
    leap: 0.72,
    reeling: false,
  };
  state.animT = 14.2;
}

/** The strike moment: bobber under, water boiling, morning light. */
function biteScene(state) {
  state.screen = 'play';
  state.spotIndex = 1;
  state.baitId = 'lure';
  state.ownedBaits = ['worm', 'lure'];
  state.gear = { rod: 2, line: 1, lantern: false };
  state.coins = 41;
  landAt(state, 'moonscale-perch', 0.55, 17, 398, true);
  landAt(state, 'reed-darter', 0.39, 9, 462);
  landAt(state, 'ember-minnow', 0.18, 5, 505);
  state.minute = 528;
  state.phase = 'bite';
  state.bobber = { x: 838, y: 444, dip: 1, rippleT: 2.1 };
  state.pending = { species: species('mist-trout'), weightKg: 1.24, value: 55 };
  state.biteWindow = 0.9;
  state.animT = 9.6;
}

/** Midday at the tackle shop, creel full and coins to spend. */
function shopScene(state) {
  state.screen = 'play';
  state.spotIndex = 0;
  state.gear = { rod: 2, line: 1, lantern: false };
  state.ownedBaits = ['worm', 'shrimp'];
  state.baitId = 'shrimp';
  state.coins = 132;
  landAt(state, 'ember-minnow', 0.24, 6, 388, true);
  landAt(state, 'moonscale-perch', 0.71, 21, 431, true);
  landAt(state, 'reed-darter', 0.52, 11, 512, true);
  landAt(state, 'copperfin-carp', 1.58, 38, 640, true);
  landAt(state, 'mist-trout', 0.92, 40, 688);
  landAt(state, 'reed-darter', 0.44, 10, 731);
  landAt(state, 'copperfin-carp', 1.12, 27, 764);
  landAt(state, 'ember-minnow', 0.27, 7, 792);
  state.minute = 806;
  state.phase = 'aim';
  state.aimX = 640;
  state.overlay = 'shop';
  state.animT = 6.4;
}

/** The dusk tally after a good day on the deep water. */
function duskScene(state) {
  state.screen = 'play';
  state.spotIndex = 2;
  state.baitId = 'shrimp';
  state.ownedBaits = ['worm', 'shrimp', 'lure'];
  state.gear = { rod: 2, line: 2, lantern: true };
  state.coins = 88;
  landAt(state, 'mist-trout', 1.05, 46, 412, true);
  landAt(state, 'moonscale-perch', 0.66, 20, 474, true);
  landAt(state, 'velvet-pike', 1.42, 74, 806, true);
  landAt(state, 'copperfin-carp', 1.9, 46, 902);
  landAt(state, 'bramble-catfish', 2.3, 64, 1018);
  landAt(state, 'lantern-eel', 1.36, 92, 1132);
  state.minute = 1196;
  state.screen = 'dayEnd';
  state.phase = 'aim';
  state.animT = 18.8;
}

const SCENES = { cover: coverScene, bite: biteScene, shop: shopScene, dusk: duskScene };

export function applyShot(state, name) {
  const scene = SCENES[name];
  if (!scene) return false;
  scene(state);
  state.frozen = true;
  state.toast = null;
  state.events = [];
  return true;
}
