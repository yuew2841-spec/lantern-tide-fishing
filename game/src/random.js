// A tiny seeded random source (mulberry32) so a day can be replayed exactly:
// the same seed always deals the same bites, weights and surges. The
// screenshot scenes lean on that, and so do the logic tests.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [low, high). */
export function range(next, low, high) {
  return low + next() * (high - low);
}

/** An integer in [low, high], both ends included. */
export function intRange(next, low, high) {
  return low + Math.floor(next() * (high - low + 1));
}

/** One entry of `items`, chosen by each entry's weight from `weightOf`. */
export function weightedPick(next, items, weightOf) {
  let total = 0;
  for (const item of items) total += Math.max(0, weightOf(item));
  if (total <= 0) return items[0];
  let roll = next() * total;
  for (const item of items) {
    roll -= Math.max(0, weightOf(item));
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}
