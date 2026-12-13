// Who bites, and what they look like. `pickSpecies` weighs every species by
// how deep the cast landed, what time of day it is, and what is on the hook,
// so spot, hour and bait all change the catch. `drawFish` paints each species
// from its table row: body, belly, fins and one of five marking patterns.

import { SPECIES } from './config.js';
import { range, weightedPick } from './random.js';

const RARITY_BASE = { common: 10, uncommon: 5.5, rare: 2.4, legendary: 0.55 };

/**
 * How strongly one species wants this exact cast. Depth match is the spine;
 * feeding hours, bait traits and the dock lantern bend it from there.
 */
export function speciesWeight(species, cast) {
  const depthGap = Math.abs(species.depth - cast.depth);
  let weight = RARITY_BASE[species.rarity] * Math.exp(-depthGap * depthGap * 5.2);
  const inHours = cast.minute >= species.hours[0] && cast.minute <= species.hours[1];
  weight *= inHours ? 2.1 : 0.32;
  weight *= 1 + species.glow * cast.bait.glow * 0.55;
  weight *= 1 + species.flash * cast.bait.flash * 0.55;
  weight *= 1 + species.scent * cast.bait.scent * 0.35;
  if (cast.hasLantern && cast.minute > 960 && species.rarity !== 'common') weight *= 1.7;
  return weight;
}

/** The species that takes this cast: {depth, minute, bait, hasLantern}. */
export function pickSpecies(next, cast) {
  return weightedPick(next, SPECIES, (species) => speciesWeight(species, cast));
}

/**
 * One landed fish: species, a weight skewed toward the small end (the big
 * ones stay special), and its market value in whole dollars.
 */
export function rollCatch(next, cast) {
  const species = pickSpecies(next, cast);
  const skew = Math.pow(next(), 1.45);
  const weightKg = species.weightKg[0] + skew * (species.weightKg[1] - species.weightKg[0]);
  const value = Math.max(2, Math.round(weightKg * species.pricePerKg));
  return { species, weightKg: Math.round(weightKg * 100) / 100, value };
}

/** How long the bobber sits before this fish commits, in seconds. */
export function biteDelay(next, cast) {
  const rarityWait = { common: 0, uncommon: 0.8, rare: 1.8, legendary: 3.2 };
  const base = range(next, 2.2, 5.2);
  return base + rarityWait[cast.species.rarity] - cast.bait.scent * 0.3;
}

/**
 * Paint one fish centred on (x, y), `length` pixels nose to tail, facing
 * `facing` (+1 right, -1 left), tail beating with `wiggle` radians of phase.
 * `alpha` lets underwater shadows reuse the same shapes.
 */
export function drawFish(ctx, species, x, y, length, facing, wiggle, alpha = 1) {
  const half = length / 2;
  const depth = length * 0.34;
  const tailSwing = Math.sin(wiggle) * length * 0.1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.globalAlpha = alpha;

  // Tail fin, hinged at the body's rear and sweeping with the wiggle.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-half * 0.82, 0);
  ctx.lineTo(-half * 1.28, -depth * 0.85 + tailSwing);
  ctx.lineTo(-half * 1.12, tailSwing * 0.4);
  ctx.lineTo(-half * 1.28, depth * 0.85 + tailSwing);
  ctx.closePath();
  ctx.fill();

  // Body: a plump teardrop, nose to the right.
  const bodyPath = new Path2D();
  bodyPath.moveTo(half, 0);
  bodyPath.bezierCurveTo(half * 0.55, -depth, -half * 0.45, -depth * 0.92, -half * 0.88, 0);
  bodyPath.bezierCurveTo(-half * 0.45, depth * 0.92, half * 0.55, depth, half, 0);
  ctx.fillStyle = species.body;
  ctx.fill(bodyPath);

  // Belly sheen along the lower half.
  ctx.save();
  ctx.clip(bodyPath);
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  ctx.ellipse(half * 0.08, depth * 0.72, half * 0.85, depth * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  paintPattern(ctx, species, half, depth);
  ctx.restore();

  // Dorsal fin and a pectoral fin that paddles.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(half * 0.28, -depth * 0.78);
  ctx.quadraticCurveTo(-half * 0.05, -depth * 1.45, -half * 0.42, -depth * 0.72);
  ctx.quadraticCurveTo(-half * 0.05, -depth * 0.55, half * 0.28, -depth * 0.78);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(half * 0.3, depth * 0.32, length * 0.11, length * 0.05,
    0.7 + Math.sin(wiggle * 1.7) * 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Gill curve, eye and mouth.
  ctx.strokeStyle = 'rgba(20,26,34,0.35)';
  ctx.lineWidth = Math.max(1, length * 0.018);
  ctx.beginPath();
  ctx.arc(half * 0.52, 0, depth * 0.72, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10151d';
  ctx.beginPath();
  ctx.arc(half * 0.68, -depth * 0.22, Math.max(1.6, length * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(half * 0.7, -depth * 0.3, Math.max(0.8, length * 0.014), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,26,34,0.5)';
  ctx.beginPath();
  ctx.arc(half * 0.94, depth * 0.08, length * 0.05, 0.4, 2.4);
  ctx.stroke();

  // The lantern eel and Old Lanternback carry a glowing lure on a stalk.
  if (species.id === 'lantern-eel' || species.id === 'old-lanternback') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(1.2, length * 0.02);
    ctx.beginPath();
    ctx.moveTo(half * 0.55, -depth * 0.7);
    ctx.quadraticCurveTo(half * 0.95, -depth * 1.5, half * 1.18, -depth * 0.95);
    ctx.stroke();
    const glow = ctx.createRadialGradient(half * 1.18, -depth * 0.95, 0, half * 1.18, -depth * 0.95, length * 0.22);
    glow.addColorStop(0, 'rgba(255,224,130,0.95)');
    glow.addColorStop(1, 'rgba(255,224,130,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(half * 1.18, -depth * 0.95, length * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  // The bramble catfish wears whiskers.
  if (species.id === 'bramble-catfish') {
    ctx.strokeStyle = 'rgba(230,226,245,0.8)';
    ctx.lineWidth = Math.max(1, length * 0.014);
    for (const lift of [-0.16, 0.02, 0.2]) {
      ctx.beginPath();
      ctx.moveTo(half * 0.9, depth * lift);
      ctx.quadraticCurveTo(half * 1.25, depth * (lift - 0.25), half * 1.45, depth * (lift - 0.05));
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The five marking styles, clipped to the body by the caller. */
function paintPattern(ctx, species, half, depth) {
  ctx.fillStyle = species.patternColor;
  ctx.strokeStyle = species.patternColor;
  if (species.pattern === 'stripes') {
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 5; i += 1) {
      const x = half * 0.45 - i * half * 0.3;
      ctx.beginPath();
      ctx.moveTo(x, -depth);
      ctx.quadraticCurveTo(x - half * 0.12, 0, x, depth);
      ctx.lineTo(x - half * 0.14, depth);
      ctx.quadraticCurveTo(x - half * 0.26, 0, x - half * 0.14, -depth);
      ctx.closePath();
      ctx.fill();
    }
  } else if (species.pattern === 'bands') {
    ctx.globalAlpha *= 0.6;
    for (let i = 0; i < 3; i += 1) {
      const x = half * 0.3 - i * half * 0.42;
      ctx.fillRect(x - half * 0.07, -depth, half * 0.14, depth * 2);
    }
  } else if (species.pattern === 'spots' || species.pattern === 'speckles') {
    const count = species.pattern === 'spots' ? 14 : 30;
    const radius = species.pattern === 'spots' ? depth * 0.13 : depth * 0.06;
    ctx.globalAlpha *= species.pattern === 'spots' ? 0.75 : 0.5;
    for (let i = 0; i < count; i += 1) {
      // A fixed scatter (golden-angle) so a fish keeps its spots frame to frame.
      const t = (i * 0.618) % 1;
      const u = (i * 0.381966 + 0.17) % 1;
      const x = half * 0.72 - t * half * 1.5;
      const y = -depth * 0.62 + u * depth * 1.05;
      ctx.beginPath();
      ctx.arc(x, y, radius * (0.7 + ((i * 7) % 5) / 8), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Plain: one bright lateral line, like the ember minnow's glow stripe.
    ctx.globalAlpha *= 0.8;
    ctx.lineWidth = Math.max(1.4, depth * 0.12);
    ctx.beginPath();
    ctx.moveTo(half * 0.85, -depth * 0.05);
    ctx.quadraticCurveTo(0, -depth * 0.22, -half * 0.8, 0);
    ctx.stroke();
  }
}
