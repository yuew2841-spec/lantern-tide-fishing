// The tackle shop and the creel sale. Gear is permanent, baits are bought
// once and kept, and the day's catch turns into coins here — which is what
// the log's "what the day was worth" eventually becomes.

import { SHOP_ITEMS } from './config.js';
import { creelValue, showToast } from './world.js';

export function ownsItem(state, item) {
  if (item.kind === 'rod') return state.gear.rod >= item.tier;
  if (item.kind === 'line') return state.gear.line >= item.tier;
  if (item.kind === 'bait') return state.ownedBaits.includes(item.baitId);
  if (item.kind === 'lantern') return state.gear.lantern;
  return false;
}

/** A rod or line tier is only on sale once the tier below it is owned. */
export function itemLocked(state, item) {
  if (item.kind === 'rod') return state.gear.rod < item.tier - 1;
  if (item.kind === 'line') return state.gear.line < item.tier - 1;
  return false;
}

/** Every shop row with its state, in catalogue order, for the renderer. */
export function shopRows(state) {
  return SHOP_ITEMS.map((item) => ({
    item,
    owned: ownsItem(state, item),
    locked: itemLocked(state, item),
    affordable: state.coins >= item.price,
  }));
}

/** Sell everything in the creel. Returns the dollars earned (0 if empty). */
export function sellCreel(state) {
  const earned = creelValue(state);
  if (earned <= 0) {
    showToast(state, 'The creel is empty. The lake owes you a fish.');
    return 0;
  }
  state.coins += earned;
  state.lifetimeEarned += earned;
  state.creel = [];
  state.events.push('sell');
  showToast(state, `Sold the creel for $${earned}. Coins: $${state.coins}.`);
  return earned;
}

/** Buy one catalogue item by id. Returns true when the sale went through. */
export function buyItem(state, itemId) {
  const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
  if (!item) return false;
  if (ownsItem(state, item)) {
    showToast(state, `You already own the ${item.name}.`);
    return false;
  }
  if (itemLocked(state, item)) {
    showToast(state, 'Buy the tier below it first.');
    return false;
  }
  if (state.coins < item.price) {
    showToast(state, `Not enough coins — the ${item.name} is $${item.price}.`);
    state.events.push('denied');
    return false;
  }
  state.coins -= item.price;
  if (item.kind === 'rod') state.gear.rod = item.tier;
  if (item.kind === 'line') state.gear.line = item.tier;
  if (item.kind === 'bait') state.ownedBaits.push(item.baitId);
  if (item.kind === 'lantern') state.gear.lantern = true;
  state.events.push('buy');
  showToast(state, `Bought the ${item.name}.`);
  return true;
}
