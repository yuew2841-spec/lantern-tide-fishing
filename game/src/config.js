// Lantern Tide — every tuning table in one place: the lake layout, the day
// clock, the three fishing spots, the baits, the nine original fish species
// and the tackle-shop catalogue. Logic files read these tables; nothing here
// knows how the game is drawn or played.

export const VIEW = { width: 1280, height: 720, horizonY: 438, dockDeckY: 472 };
export const DAY = { startMinute: 360, endMinute: 1200, minutesPerSecond: 2.1 };
export const ROD_TIP = { x: 342, y: 292 };
export const FISHER = { x: 228, feetY: 472 };

// A spot is a stretch of water the cast can land in. `depth` is how deep the
// water feels there (0 shallow shelf, 1 the dark middle), which the species
// table uses to decide who lives where.
export const SPOTS = [
  { id: 'shallows', name: 'Dock Shallows', key: '1', minX: 430, maxX: 780, depth: 0.18,
    blurb: 'Warm shelf water. Small, eager fish all day.' },
  { id: 'reeds', name: 'Reed Channel', key: '2', minX: 660, maxX: 1010, depth: 0.52,
    blurb: 'A slow channel through the reeds. Ambush fish hide here.' },
  { id: 'deep', name: 'Lantern Buoy Deep', key: '3', minX: 900, maxX: 1215, depth: 0.92,
    blurb: 'Cold, dark and far. The old ones rise at dusk.' },
];

// Baits are bought once and kept. Each one bends the species odds: `glow`
// wakes night feeders, `flash` draws hunters, `scent` draws bottom feeders.
export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 0, glow: 0, flash: 0, scent: 1,
    blurb: 'Honest and free. Everything nibbles it.' },
  { id: 'shrimp', name: 'Glow Shrimp', price: 45, glow: 2, flash: 0, scent: 1,
    blurb: 'Pale shrimp that shine in dark water. Eels approve.' },
  { id: 'lure', name: 'Silver Lure', price: 90, glow: 0, flash: 2, scent: 0,
    blurb: 'A flashing spoon for fish that hunt by sight.' },
];

// Nine invented species. `hours` is the minute-of-day window each one feeds
// hardest in; outside it the fish still bite, just rarely. `fight` scales how
// hard and how often the fish surges against the line. `pattern` names the
// markings the renderer paints: plain, stripes, spots, bands or speckles.
export const SPECIES = [
  { id: 'ember-minnow', name: 'Ember Minnow', rarity: 'common', weightKg: [0.08, 0.3], pricePerKg: 26,
    depth: 0.15, hours: [360, 1200], glow: 0, flash: 0, scent: 1, fight: 0.35, size: 0.55,
    body: '#e8873a', belly: '#ffd9a0', fin: '#c85a1e', pattern: 'plain', patternColor: '#fff3d6' },
  { id: 'reed-darter', name: 'Reed Darter', rarity: 'common', weightKg: [0.2, 0.7], pricePerKg: 22,
    depth: 0.45, hours: [420, 1080], glow: 0, flash: 1, scent: 0, fight: 0.55, size: 0.8,
    body: '#5d9c59', belly: '#dcebb8', fin: '#3c6e3a', pattern: 'stripes', patternColor: '#2e5527' },
  { id: 'moonscale-perch', name: 'Moonscale Perch', rarity: 'common', weightKg: [0.3, 1.1], pricePerKg: 30,
    depth: 0.4, hours: [360, 720], glow: 1, flash: 0, scent: 1, fight: 0.6, size: 0.9,
    body: '#7fa8c9', belly: '#eef6ff', fin: '#4a7196', pattern: 'bands', patternColor: '#33536e' },
  { id: 'copperfin-carp', name: 'Copperfin Carp', rarity: 'uncommon', weightKg: [0.8, 2.6], pricePerKg: 24,
    depth: 0.55, hours: [600, 1140], glow: 0, flash: 0, scent: 2, fight: 0.85, size: 1.15,
    body: '#b06a35', belly: '#f0c48f', fin: '#7e451c', pattern: 'speckles', patternColor: '#6e3a14' },
  { id: 'mist-trout', name: 'Mist Trout', rarity: 'uncommon', weightKg: [0.5, 1.8], pricePerKg: 44,
    depth: 0.7, hours: [360, 600], glow: 0, flash: 2, scent: 0, fight: 1.0, size: 1.0,
    body: '#8fb8ad', belly: '#f4fbf4', fin: '#4f7d72', pattern: 'spots', patternColor: '#31584f' },
  { id: 'bramble-catfish', name: 'Bramble Catfish', rarity: 'uncommon', weightKg: [1.2, 4.2], pricePerKg: 28,
    depth: 0.8, hours: [900, 1200], glow: 0, flash: 0, scent: 2, fight: 1.15, size: 1.3,
    body: '#5b5470', belly: '#b9b2cc', fin: '#3a3550', pattern: 'speckles', patternColor: '#2c2840' },
  { id: 'velvet-pike', name: 'Velvet Pike', rarity: 'rare', weightKg: [1.0, 3.4], pricePerKg: 52,
    depth: 0.6, hours: [480, 1020], glow: 0, flash: 2, scent: 0, fight: 1.35, size: 1.35,
    body: '#3f7d5c', belly: '#d8ecd2', fin: '#26503a', pattern: 'spots', patternColor: '#e9f5c8' },
  { id: 'lantern-eel', name: 'Lantern Eel', rarity: 'rare', weightKg: [0.6, 2.2], pricePerKg: 68,
    depth: 0.95, hours: [1020, 1200], glow: 2, flash: 0, scent: 1, fight: 1.25, size: 1.45,
    body: '#31456e', belly: '#9fd8e8', fin: '#1d2c4a', pattern: 'bands', patternColor: '#ffd76a' },
  { id: 'old-lanternback', name: 'Old Lanternback', rarity: 'legendary', weightKg: [3.5, 7.5], pricePerKg: 95,
    depth: 1.0, hours: [1080, 1200], glow: 2, flash: 1, scent: 0, fight: 1.8, size: 1.9,
    body: '#8a5a2b', belly: '#ffe9b0', fin: '#5e3a14', pattern: 'bands', patternColor: '#ffcf4d' },
];

// The tackle shop. Rods lengthen the cast (maxX) and quicken the reel; lines
// widen the safe tension band; the lantern makes dusk fish bolder.
export const SHOP_ITEMS = [
  { id: 'rod2', kind: 'rod', tier: 2, name: 'Bamboo Long Rod', price: 60,
    blurb: 'Casts farther, reels 25% faster.' },
  { id: 'rod3', kind: 'rod', tier: 3, name: 'Carbon Lantern Rod', price: 150,
    blurb: 'Reaches the buoy deep with ease, reels 55% faster.' },
  { id: 'line2', kind: 'line', tier: 2, name: 'Braided Line', price: 50,
    blurb: 'A wider safe band on the tension meter.' },
  { id: 'line3', kind: 'line', tier: 3, name: 'Silk-Core Line', price: 120,
    blurb: 'Forgives hard surges. The meter turns kind.' },
  { id: 'bait-shrimp', kind: 'bait', baitId: 'shrimp', name: 'Glow Shrimp (bait)', price: 45,
    blurb: 'Shines in dark water. Wakes the eels.' },
  { id: 'bait-lure', kind: 'bait', baitId: 'lure', name: 'Silver Lure (bait)', price: 90,
    blurb: 'Flashing spoon. Pike and trout cannot resist.' },
  { id: 'lantern', kind: 'lantern', name: 'Dock Lantern', price: 70,
    blurb: 'Its glow pulls rare dusk fish closer, sooner.' },
];

export const ROD_TIERS = [
  null,
  { name: 'Willow Rod', maxCastX: 980, reelRate: 1.0 },
  { name: 'Bamboo Long Rod', maxCastX: 1120, reelRate: 1.25 },
  { name: 'Carbon Lantern Rod', maxCastX: 1230, reelRate: 1.55 },
];
export const LINE_TIERS = [
  null,
  { name: 'Twine Line', tensionGain: 1.0, safeBand: 0.62 },
  { name: 'Braided Line', tensionGain: 0.82, safeBand: 0.72 },
  { name: 'Silk-Core Line', tensionGain: 0.66, safeBand: 0.82 },
];

export const STARTING_COINS = 30;
export const RARITY_LABEL = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', legendary: 'Legendary' };
