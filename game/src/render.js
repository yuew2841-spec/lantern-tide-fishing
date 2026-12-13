// Everything the player sees, painted on one canvas: the sky and water
// through the day, mountains and the lighthouse, the dock and fisher, the
// line and bobber, shadow fish, splash particles, and every panel (HUD,
// charge and tension meters, catch card, log, shop, title, dusk tally).
// It reads state and never changes it. Clickable rectangles are exported as
// UI so main.js can route mouse presses to the same places drawn here.

import { LINE_TIERS, RARITY_LABEL, ROD_TIERS, ROD_TIP, SPOTS, VIEW } from './config.js';
import { approachingShadow, sweetBand } from './cast.js';
import { drawFish } from './fish.js';
import { lineStyle } from './reel.js';
import { shopRows } from './shop.js';
import { baitOf, bestCatchToday, clockLabel, creelValue, phaseOfDay, spotOf, waterHint } from './world.js';

export const UI = {
  logButton: { x: 1052, y: 10, w: 96, h: 36 },
  shopButton: { x: 1158, y: 10, w: 104, h: 36 },
  spotTabs: SPOTS.map((spot, i) => ({ x: 18 + i * 196, y: 672, w: 186, h: 38, spot })),
  baitButton: { x: 616, y: 672, w: 252, h: 38 },
  shopPanel: { x: 238, y: 84, w: 804, h: 540 },
  sellButton: { x: 272, y: 150, w: 330, h: 44 },
  shopClose: { x: 958, y: 100, w: 56, h: 36 },
  logPanel: { x: 884, y: 64, w: 378, h: 430 },
  nextDayButton: { x: 490, y: 596, w: 300, h: 52 },
  startButton: { x: 440, y: 560, w: 400, h: 56 },
};
export function shopRowRect(index) {
  return { x: 272, y: 210 + index * 54, w: 736, h: 48 };
}

// Sky and water palettes keyed by minute of day, blended between stops.
const SKY_STOPS = [
  { minute: 360, top: '#3d4a7a', mid: '#c96f5a', low: '#f7b267', water: '#2e5f74', deep: '#17384a', sun: '#ffd9a0' },
  { minute: 540, top: '#5f9fd6', mid: '#a8d3ee', low: '#fdeec9', water: '#2f7d96', deep: '#1b4a5e', sun: '#fff3c4' },
  { minute: 780, top: '#4a90d9', mid: '#9fd0f2', low: '#e8f6ff', water: '#2b84a3', deep: '#174e63', sun: '#ffffff' },
  { minute: 1020, top: '#5a7fc0', mid: '#e8a56b', low: '#ffd9a0', water: '#33657e', deep: '#1a3d50', sun: '#ffdf9e' },
  { minute: 1200, top: '#2c2a55', mid: '#8a4a6e', low: '#f2795c', water: '#274b63', deep: '#122a3c', sun: '#ff9e64' },
];

function mixColour(a, b, t) {
  const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const ca = parse(a);
  const cb = parse(b);
  const mixed = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

function paletteAt(minute) {
  let i = 0;
  while (i < SKY_STOPS.length - 2 && minute > SKY_STOPS[i + 1].minute) i += 1;
  const a = SKY_STOPS[i];
  const b = SKY_STOPS[i + 1];
  const t = Math.max(0, Math.min(1, (minute - a.minute) / (b.minute - a.minute)));
  const out = {};
  for (const key of ['top', 'mid', 'low', 'water', 'deep', 'sun']) out[key] = mixColour(a[key], b[key], t);
  return out;
}

const FONT = '"Segoe UI", system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

function text(ctx, value, x, y, { size = 18, colour = '#ffffff', align = 'left', weight = 600, font = FONT } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(10,18,28,0.55)';
  ctx.fillText(value, x + 1.5, y + 1.5);
  ctx.fillStyle = colour;
  ctx.fillText(value, x, y);
}

function panel(ctx, rect, fill = 'rgba(13,26,38,0.88)', stroke = 'rgba(255,217,160,0.5)') {
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function button(ctx, rect, label, { active = false, disabled = false, size = 17 } = {}) {
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fillStyle = disabled ? 'rgba(70,84,98,0.75)' : active ? '#e8873a' : 'rgba(24,48,66,0.92)';
  ctx.fill();
  ctx.strokeStyle = active ? '#ffd9a0' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1,
    { size, align: 'center', colour: disabled ? '#aebac4' : '#ffffff', weight: 700 });
}

export function render(ctx, state) {
  const palette = paletteAt(state.minute);
  drawSky(ctx, state, palette);
  drawWater(ctx, state, palette);
  drawShadowFish(ctx, state);
  drawDockAndFisher(ctx, state);
  drawLineAndBobber(ctx, state);
  drawParticles(ctx, state);
  if (state.screen !== 'title') {
    drawHud(ctx, state);
    drawBottomBar(ctx, state);
  }
  if (state.phase === 'charging') drawChargeMeter(ctx, state);
  if (state.phase === 'fight' && state.fight) drawFightMeters(ctx, state);
  if (state.phase === 'bite') drawBiteCue(ctx, state);
  if (state.phase === 'caughtCard' && state.lastCatch) drawCatchCard(ctx, state);
  if (state.overlay === 'log') drawLogPanel(ctx, state);
  if (state.overlay === 'shop') drawShopPanel(ctx, state);
  if (state.toast) drawToast(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'dayEnd') drawDayEnd(ctx, state);
}

function drawSky(ctx, state, palette) {
  const { width, horizonY } = VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, palette.top);
  sky.addColorStop(0.62, palette.mid);
  sky.addColorStop(1, palette.low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizonY + 2);

  // Stars fade in as dusk deepens.
  const starAlpha = Math.max(0, (state.minute - 1060) / 140) * 0.9
    + Math.max(0, (420 - state.minute) / 60) * 0.5;
  if (starAlpha > 0.02) {
    ctx.fillStyle = `rgba(255,250,230,${Math.min(0.9, starAlpha)})`;
    for (let i = 0; i < 90; i += 1) {
      const x = ((i * 173) % 1270) + 5;
      const y = ((i * 97) % 250) + 8;
      ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }

  // The sun rides an arc from the left hills to behind the lighthouse.
  const dayT = (state.minute - 360) / 840;
  const sunX = 150 + dayT * 980;
  const sunY = horizonY - 26 - Math.sin(dayT * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, palette.sun);
  glow.addColorStop(0.25, 'rgba(255,220,160,0.55)');
  glow.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();

  // Slow clouds, three puffs each, drifting with the animation clock.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 263 + state.animT * (4 + i)) % 1450) - 90;
    const cy = 58 + (i % 3) * 52;
    const s = 0.75 + (i % 3) * 0.3;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Two mountain ridges and a tree line, then the lighthouse on its rocks.
  ridge(ctx, horizonY, 98, 'rgba(52,74,104,0.55)', 7);
  ridge(ctx, horizonY, 58, 'rgba(34,58,66,0.8)', 13);
  drawLighthouse(ctx, state);
  ctx.fillStyle = 'rgba(24,48,44,0.95)';
  for (let i = 0; i < 26; i += 1) {
    const x = 330 + i * 34 + ((i * 37) % 13);
    const h = 20 + ((i * 53) % 17);
    ctx.beginPath();
    ctx.moveTo(x, horizonY + 2);
    ctx.lineTo(x + 8, horizonY - h);
    ctx.lineTo(x + 16, horizonY + 2);
    ctx.closePath();
    ctx.fill();
  }
}

function ridge(ctx, baseY, height, colour, seedStep) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, baseY + 2);
  for (let x = 0; x <= VIEW.width; x += 80) {
    const peak = height * (0.55 + 0.45 * Math.abs(Math.sin((x / 80) * seedStep * 0.37)));
    ctx.lineTo(x + 40, baseY - peak);
    ctx.lineTo(x + 80, baseY - height * 0.3);
  }
  ctx.lineTo(VIEW.width, baseY + 2);
  ctx.closePath();
  ctx.fill();
}

function drawLighthouse(ctx, state) {
  const x = 1168;
  const base = VIEW.horizonY + 4;
  const dusk = state.minute > 1000 || state.minute < 430;
  if (dusk) {
    const sweep = Math.sin(state.animT * 0.45) * 0.5;
    const beam = ctx.createLinearGradient(x, base - 118, x - 430, base - 60);
    beam.addColorStop(0, 'rgba(255,236,170,0.5)');
    beam.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, base - 118);
    ctx.lineTo(x - 450, base - 118 + sweep * 90 - 26);
    ctx.lineTo(x - 450, base - 118 + sweep * 90 + 34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.ellipse(x + 6, base + 4, 74, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i % 2 ? '#c94f42' : '#f2ead8';
    const w = 30 - i * 3;
    ctx.fillRect(x - w / 2, base - 26 - i * 24, w, 24);
  }
  ctx.fillStyle = '#2c3038';
  ctx.fillRect(x - 13, base - 136, 26, 16);
  ctx.beginPath();
  ctx.moveTo(x - 17, base - 136);
  ctx.lineTo(x, base - 156);
  ctx.lineTo(x + 17, base - 136);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dusk ? '#ffe9a0' : '#cfe4ee';
  ctx.beginPath();
  ctx.arc(x, base - 128, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawWater(ctx, state, palette) {
  const { width, height, horizonY } = VIEW;
  const water = ctx.createLinearGradient(0, horizonY, 0, height);
  water.addColorStop(0, palette.water);
  water.addColorStop(1, palette.deep);
  ctx.fillStyle = water;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // Sun glitter column under the sun's x position.
  const dayT = (state.minute - 360) / 840;
  const sunX = 150 + dayT * 980;
  ctx.fillStyle = 'rgba(255,226,170,0.35)';
  for (let i = 0; i < 34; i += 1) {
    const y = horizonY + 8 + i * 7.6;
    const spread = 16 + i * 3.4;
    const wobble = Math.sin(state.animT * 2.2 + i * 1.7) * spread * 0.5;
    const len = 14 + ((i * 29) % 40) + i * 1.1;
    ctx.fillRect(sunX + wobble - len / 2, y, len, 2.4);
  }

  // Travelling wave strokes.
  ctx.strokeStyle = 'rgba(220,244,255,0.34)';
  ctx.lineWidth = 1.8;
  for (let row = 0; row < 7; row += 1) {
    const y = horizonY + 26 + row * 36;
    ctx.beginPath();
    for (let x = 300; x <= width; x += 26) {
      const yy = y + Math.sin(x * 0.02 + state.animT * 1.6 + row * 1.9) * 3.2;
      if (x === 300) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // The deep spot's mooring buoy, with its own small lantern.
  const buoyX = 1064;
  const bob = Math.sin(state.animT * 1.8) * 3;
  ctx.fillStyle = '#c94f42';
  ctx.beginPath();
  ctx.ellipse(buoyX, horizonY + 10 + bob, 17, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(buoyX - 2, horizonY - 16 + bob, 4, 18);
  const lampGlow = ctx.createRadialGradient(buoyX, horizonY - 20 + bob, 1, buoyX, horizonY - 20 + bob, 34);
  lampGlow.addColorStop(0, 'rgba(255,214,120,0.95)');
  lampGlow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(buoyX, horizonY - 20 + bob, 34, 0, Math.PI * 2);
  ctx.fill();

  drawReeds(ctx, state, 356, 9);
  drawReeds(ctx, state, 1246, 7);
  // Lily pads near the shallows.
  ctx.fillStyle = 'rgba(62,128,74,0.9)';
  for (const [x, y, r] of [[520, 512, 22], [586, 540, 16], [468, 556, 14], [742, 522, 18]]) {
    ctx.beginPath();
    ctx.ellipse(x, y + Math.sin(state.animT + x) * 1.6, r, r * 0.36, 0, 0.4, Math.PI * 2 - 0.4);
    ctx.fill();
  }
}

function drawReeds(ctx, state, baseX, count) {
  ctx.strokeStyle = 'rgba(46,96,58,0.95)';
  ctx.lineWidth = 3.4;
  for (let i = 0; i < count; i += 1) {
    const x = baseX + (i - count / 2) * 11;
    const h = 66 + ((i * 41) % 44);
    const sway = Math.sin(state.animT * 1.3 + i * 1.4) * 5;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.horizonY + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, VIEW.horizonY - h * 0.5, x + sway, VIEW.horizonY - h);
    ctx.stroke();
    ctx.fillStyle = '#6e4a26';
    ctx.beginPath();
    ctx.ellipse(x + sway, VIEW.horizonY - h - 7, 4, 11, sway * 0.02, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShadowFish(ctx, state) {
  for (const shadow of state.shadows) {
    drawFish(ctx, shadow.species, shadow.x, shadow.y, shadow.length,
      shadow.dir, shadow.phase, 0.17);
  }
  const approaching = approachingShadow(state);
  if (approaching) {
    drawFish(ctx, approaching.species, approaching.x, approaching.y,
      approaching.length, 1, state.animT * 7, approaching.alpha);
  }
}

function drawDockAndFisher(ctx, state) {
  const deckY = VIEW.dockDeckY;
  // Posts down into the water, then the plank deck.
  ctx.fillStyle = '#4c3620';
  for (const x of [26, 130, 238, 330]) ctx.fillRect(x, deckY, 16, 190);
  ctx.fillStyle = '#7a5836';
  ctx.fillRect(0, deckY - 12, 372, 16);
  ctx.strokeStyle = 'rgba(40,26,14,0.55)';
  ctx.lineWidth = 2;
  for (let x = 34; x < 372; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, deckY - 12);
    ctx.lineTo(x, deckY + 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#5e4226';
  ctx.fillRect(0, deckY + 4, 372, 7);

  // The creel basket, fuller as the day's catch grows.
  ctx.fillStyle = '#a87c48';
  ctx.beginPath();
  ctx.moveTo(128, deckY - 12);
  ctx.lineTo(138, deckY - 52);
  ctx.lineTo(190, deckY - 52);
  ctx.lineTo(200, deckY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,48,22,0.7)';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(134 + i * 3, deckY - 24 - i * 11);
    ctx.lineTo(194 - i * 3, deckY - 24 - i * 11);
    ctx.stroke();
  }
  if (state.creel.length > 0) {
    const top = state.creel[state.creel.length - 1];
    drawFish(ctx, top.species, 164, deckY - 58, 58, 1, 2.4, 1);
  }
  text(ctx, `Creel $${creelValue(state)}`, 164, deckY - 98, { size: 15, align: 'center', colour: '#ffe9c4' });

  drawLanternPost(ctx, state, 66, deckY - 12);
  drawFisher(ctx, state);
}

function drawLanternPost(ctx, state, x, baseY) {
  ctx.fillStyle = '#3d2c1a';
  ctx.fillRect(x - 4, baseY - 132, 8, 132);
  ctx.fillRect(x - 4, baseY - 136, 40, 7);
  const lit = state.gear.lantern || state.minute > 1000 || state.minute < 450;
  if (lit) {
    const glow = ctx.createRadialGradient(x + 32, baseY - 112, 2, x + 32, baseY - 112, 92);
    glow.addColorStop(0, 'rgba(255,206,110,0.75)');
    glow.addColorStop(1, 'rgba(255,206,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x + 32, baseY - 112, 92, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2c3038';
  ctx.fillRect(x + 20, baseY - 130, 24, 34);
  ctx.fillStyle = lit ? '#ffd76a' : '#9fb6c4';
  ctx.fillRect(x + 24, baseY - 124, 16, 22);
}

function drawFisher(ctx, state) {
  const x = 228;
  const feet = VIEW.dockDeckY - 12;
  const fighting = state.phase === 'fight';
  const lean = fighting ? 7 : state.phase === 'charging' ? -5 : 0;
  // Legs and boots.
  ctx.strokeStyle = '#33404f';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, feet - 58);
  ctx.lineTo(x - 16, feet - 2);
  ctx.moveTo(x + 8, feet - 58);
  ctx.lineTo(x + 24, feet - 2);
  ctx.stroke();
  ctx.fillStyle = '#24303c';
  ctx.fillRect(x - 28, feet - 8, 26, 9);
  ctx.fillRect(x + 14, feet - 8, 28, 9);
  // Coat.
  ctx.fillStyle = '#2e6e6a';
  ctx.beginPath();
  ctx.moveTo(x - 24, feet - 52);
  ctx.quadraticCurveTo(x - 28 + lean, feet - 118, x - 8 + lean, feet - 132);
  ctx.lineTo(x + 22 + lean, feet - 130);
  ctx.quadraticCurveTo(x + 30, feet - 92, x + 24, feet - 50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8873a';
  ctx.fillRect(x - 8 + lean, feet - 134, 34, 11); // scarf
  // Head and straw hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(x + 8 + lean, feet - 152, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a84e';
  ctx.beginPath();
  ctx.ellipse(x + 8 + lean, feet - 164, 34, 8, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 6 + lean, feet - 172, 19, 12, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#2e6e6a';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 16 + lean, feet - 118);
  ctx.lineTo(x + 58, feet - 108);
  ctx.moveTo(x + 10 + lean, feet - 104);
  ctx.lineTo(x + 82, feet - 122);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(x + 58, feet - 108, 7, 0, Math.PI * 2);
  ctx.arc(x + 82, feet - 122, 7, 0, Math.PI * 2);
  ctx.fill();
  drawRod(ctx, state, x + 46, feet - 100);
}

function rodTipNow(state) {
  const fighting = state.phase === 'fight' && state.fight;
  const bend = fighting ? state.fight.tension * 0.34 : state.phase === 'charging' ? state.charge * 16 : 0;
  return { x: ROD_TIP.x - bend * 0.4, y: ROD_TIP.y + bend };
}

function drawRod(ctx, state, gripX, gripY) {
  const tip = rodTipNow(state);
  ctx.strokeStyle = '#5e4226';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripX - 22, gripY + 16);
  ctx.quadraticCurveTo(gripX + 60, gripY - 62, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,196,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gripX + 18, gripY - 28);
  ctx.quadraticCurveTo(gripX + 66, gripY - 66, tip.x, tip.y);
  ctx.stroke();
  // Reel drum.
  ctx.fillStyle = '#c94f42';
  ctx.beginPath();
  ctx.arc(gripX + 16, gripY - 20, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath();
  ctx.arc(gripX + 16, gripY - 20, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawLineAndBobber(ctx, state) {
  const tip = rodTipNow(state);
  const style = lineStyle(state);
  const shake = style.shake ? Math.sin(state.animT * 42) * style.shake : 0;

  let end = null;
  if (state.phase === 'fight' && state.fight) {
    const fight = state.fight;
    const leapY = Math.sin(Math.min(1, fight.leap) * Math.PI) * 64;
    end = { x: fight.fishX + shake, y: VIEW.horizonY + 8 - leapY };
    // The hooked fish itself, thrashing at the surface on the line's end.
    const species = fight.caught.species;
    const length = 92 * species.size + fight.caught.weightKg * 9;
    ctx.save();
    ctx.translate(end.x, end.y);
    ctx.rotate(-0.5 - fight.leap * 0.55 + Math.sin(state.animT * 9) * 0.14);
    ctx.translate(-end.x, -end.y);
    drawFish(ctx, species, end.x, end.y, length, -1, state.animT * 16, 1);
    ctx.restore();
    // Boiling water where it fights.
    ctx.strokeStyle = 'rgba(235,250,255,0.75)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i += 1) {
      const r = 26 + i * 22 + Math.sin(state.animT * 6 + i) * 5;
      ctx.beginPath();
      ctx.ellipse(fight.fishX, VIEW.horizonY + 12, r, r * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (fight.mood !== 'calm') {
      text(ctx, fight.mood === 'surge' ? 'SURGING!' : 'It gathers itself…',
        fight.fishX, VIEW.horizonY - 172,
        { size: 26, align: 'center', colour: fight.mood === 'surge' ? '#ff7a5c' : '#ffd76a', weight: 800 });
    }
  } else if (state.bobber) {
    const bobber = state.bobber;
    const bobY = state.phase === 'flight' ? bobber.y
      : bobber.y + Math.sin(state.animT * 2.6) * 2.6 + bobber.dip * 13;
    end = { x: bobber.x, y: bobY };
    if (state.phase === 'wait' || state.phase === 'bite') {
      ctx.strokeStyle = 'rgba(235,250,255,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        const r = 12 + ((state.animT * 26 + i * 17) % 52);
        ctx.globalAlpha = 0.65 - r / 110;
        ctx.beginPath();
        ctx.ellipse(bobber.x, VIEW.horizonY + 10, r, r * 0.27, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // The bobber: red top, white belly, a thin stem.
    ctx.fillStyle = '#f6f2e8';
    ctx.beginPath();
    ctx.arc(end.x, end.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d93b2e';
    ctx.beginPath();
    ctx.arc(end.x, end.y, 9, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c3038';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(end.x, end.y - 8);
    ctx.lineTo(end.x, end.y - 22);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(end.x, end.y - 24, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if ((state.phase === 'aim' || state.phase === 'charging') && !state.overlay && state.screen === 'play') {
    // Aim marker on the water with the spot's reach shaded behind it.
    const spot = spotOf(state);
    const reach = Math.min(spot.maxX, ROD_TIERS[state.gear.rod].maxCastX);
    ctx.fillStyle = 'rgba(255,217,160,0.13)';
    ctx.fillRect(spot.minX, VIEW.horizonY + 2, reach - spot.minX, 30);
    const pulse = 1 + Math.sin(state.animT * 4) * 0.12;
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(state.aimX, VIEW.horizonY + 12, 30 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(state.aimX, VIEW.horizonY - 26);
    ctx.lineTo(state.aimX, VIEW.horizonY + 2);
    ctx.stroke();
    text(ctx, spot.name, state.aimX, VIEW.horizonY - 44, { size: 17, align: 'center', colour: '#ffe9c4' });
    end = { x: tip.x + 6, y: tip.y + 30 };
  }

  if (end) {
    ctx.strokeStyle = style.colour;
    ctx.lineWidth = style.width;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + style.sag, end.x, end.y);
    ctx.stroke();
  }
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(10,22,34,0.72)';
  ctx.fillRect(0, 0, VIEW.width, 56);
  text(ctx, 'LANTERN TIDE', 20, 29, { size: 23, colour: '#ffd9a0', weight: 800, font: SERIF });
  text(ctx, `Day ${state.day}`, 238, 29, { size: 19, colour: '#cfe4ee' });
  text(ctx, `${clockLabel(state.minute)} ${phaseOfDay(state.minute)}`, 330, 29, { size: 20 });
  text(ctx, `Caught: ${state.log.length}`, 540, 29, { size: 21, colour: '#b8f0c8', weight: 800 });
  text(ctx, `Today's haul: $${state.haulValue}`, 700, 29, { size: 21, colour: '#ffd76a', weight: 800 });
  text(ctx, `Coins $${state.coins}`, 930, 29, { size: 19, colour: '#ffe9c4' });
  button(ctx, UI.logButton, 'Log [L]', { active: state.overlay === 'log' });
  button(ctx, UI.shopButton, 'Shop [B]', { active: state.overlay === 'shop' });
  // The water's mood, one line under the bar.
  text(ctx, waterHint(state), 20, 78, { size: 16, colour: 'rgba(255,244,220,0.92)', weight: 500 });
  if (state.muted) text(ctx, 'Muted [M]', 1216, 78, { size: 15, align: 'right', colour: '#ffd76a' });
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,22,34,0.72)';
  ctx.fillRect(0, 664, VIEW.width, 56);
  for (const tab of UI.spotTabs) {
    const index = SPOTS.indexOf(tab.spot);
    button(ctx, tab, `${tab.spot.key} ${tab.spot.name}`, { active: index === state.spotIndex, size: 16 });
  }
  const bait = baitOf(state);
  button(ctx, UI.baitButton, `Bait: ${bait.name}  [Q/E]`, { size: 16 });
  text(ctx, `${ROD_TIERS[state.gear.rod].name} · ${LINE_TIERS[state.gear.line].name}`,
    1262, 692, { size: 15, align: 'right', colour: '#cfe4ee' });
}

function drawChargeMeter(ctx, state) {
  const rect = { x: 430, y: 618, w: 430, h: 26 };
  const band = sweetBand(state);
  panel(ctx, { x: rect.x - 14, y: rect.y - 40, w: rect.w + 28, h: 82 });
  text(ctx, 'Release in the green to land on your mark', rect.x + rect.w / 2, rect.y - 20,
    { size: 16, align: 'center', colour: '#ffe9c4' });
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  ctx.fillStyle = '#57c46a';
  ctx.fillRect(rect.x + band.low * rect.w, rect.y, (band.high - band.low) * rect.w, rect.h);
  ctx.fillStyle = '#ffb84d';
  ctx.fillRect(rect.x, rect.y, state.charge * rect.w, rect.h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(rect.x + state.charge * rect.w - 2, rect.y - 4, 4, rect.h + 8);
}

function drawFightMeters(ctx, state) {
  const fight = state.fight;
  const rect = { x: 392, y: 588, w: 500, h: 68 };
  panel(ctx, rect);
  const barX = rect.x + 118;
  const barW = rect.w - 140;
  text(ctx, 'Reel in', rect.x + 14, rect.y + 20, { size: 16, colour: '#b8f0c8' });
  text(ctx, 'Tension', rect.x + 14, rect.y + 48, { size: 16, colour: '#ffb0a0' });
  // Progress.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(barX, rect.y + 10, barW, 18, 6); ctx.fill();
  ctx.fillStyle = '#57c46a';
  ctx.beginPath(); ctx.roundRect(barX, rect.y + 10, barW * fight.progress / 100, 18, 6); ctx.fill();
  // Tension, with the line's safe band marked.
  const safe = LINE_TIERS[state.gear.line].safeBand;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(barX, rect.y + 38, barW, 18, 6); ctx.fill();
  ctx.fillStyle = 'rgba(87,196,106,0.5)';
  ctx.fillRect(barX, rect.y + 38, barW * safe, 18);
  const hot = fight.tension / 100 > safe;
  ctx.fillStyle = hot ? '#ff5a4d' : '#ffb84d';
  ctx.beginPath(); ctx.roundRect(barX, rect.y + 38, barW * fight.tension / 100, 18, 6); ctx.fill();
  const cue = fight.mood === 'surge' ? 'SURGING — ease off!'
    : fight.mood === 'warning' ? 'It gathers… get ready to ease'
      : fight.reeling ? 'Reeling…' : 'Hold SPACE / mouse to reel';
  text(ctx, cue, rect.x + rect.w / 2, rect.y - 16,
    { size: 18, align: 'center', colour: fight.mood === 'surge' ? '#ff9a7a' : '#ffe9c4', weight: 800 });
}

function drawBiteCue(ctx, state) {
  if (!state.bobber) return;
  const x = state.bobber.x;
  const bounce = Math.abs(Math.sin(state.animT * 10)) * 10;
  text(ctx, '!', x, VIEW.horizonY - 74 - bounce, { size: 54, align: 'center', colour: '#ffd76a', weight: 900 });
  text(ctx, 'STRIKE!  Space / Click', x, VIEW.horizonY - 118,
    { size: 23, align: 'center', colour: '#ffffff', weight: 800 });
}

function drawCatchCard(ctx, state) {
  const caught = state.lastCatch;
  const rect = { x: 440, y: 150, w: 400, h: 250 };
  panel(ctx, rect, 'rgba(16,34,48,0.94)');
  text(ctx, RARITY_LABEL[caught.species.rarity].toUpperCase(), rect.x + rect.w / 2, rect.y + 34,
    { size: 16, align: 'center', colour: caught.species.rarity === 'legendary' ? '#ffd76a' : '#9fd8e8', weight: 800 });
  text(ctx, caught.species.name, rect.x + rect.w / 2, rect.y + 68,
    { size: 34, align: 'center', colour: '#ffffff', weight: 800, font: SERIF });
  drawFish(ctx, caught.species, rect.x + rect.w / 2, rect.y + 138,
    170 * caught.species.size, 1, state.animT * 8, 1);
  text(ctx, `${caught.weightKg.toFixed(2)} kg   ·   worth $${caught.value}`,
    rect.x + rect.w / 2, rect.y + 204, { size: 21, align: 'center', colour: '#ffd76a', weight: 800 });
  text(ctx, `Caught: ${state.log.length}   ·   Today's haul: $${state.haulValue}`,
    rect.x + rect.w / 2, rect.y + 232, { size: 16, align: 'center', colour: '#cfe4ee' });
}

function drawLogPanel(ctx, state) {
  const rect = UI.logPanel;
  panel(ctx, rect);
  text(ctx, "Day Log", rect.x + 22, rect.y + 32, { size: 26, colour: '#ffd9a0', weight: 800, font: SERIF });
  text(ctx, `Day ${state.day} · ${clockLabel(state.minute)}`, rect.x + rect.w - 22, rect.y + 32,
    { size: 16, align: 'right', colour: '#cfe4ee' });
  const rows = state.log.slice(-8);
  if (rows.length === 0) {
    text(ctx, 'Nothing landed yet. The first cast is free.', rect.x + 22, rect.y + 84, { size: 16, colour: '#cfe4ee' });
  }
  rows.forEach((entry, i) => {
    const y = rect.y + 78 + i * 34;
    drawFish(ctx, entry.species, rect.x + 48, y, 56, 1, 1.2 + i, 1);
    text(ctx, entry.species.name, rect.x + 92, y - 8, { size: 16, weight: 700 });
    text(ctx, `${clockLabel(entry.minute)} · ${entry.weightKg.toFixed(2)} kg`, rect.x + 92, y + 11,
      { size: 13, colour: '#9fb6c4', weight: 500 });
    text(ctx, `$${entry.value}`, rect.x + rect.w - 22, y, { size: 18, align: 'right', colour: '#ffd76a', weight: 800 });
  });
  const footY = rect.y + rect.h - 58;
  ctx.strokeStyle = 'rgba(255,217,160,0.45)';
  ctx.beginPath();
  ctx.moveTo(rect.x + 20, footY - 24);
  ctx.lineTo(rect.x + rect.w - 20, footY - 24);
  ctx.stroke();
  text(ctx, `Caught: ${state.log.length}`, rect.x + 22, footY, { size: 18, colour: '#b8f0c8', weight: 800 });
  text(ctx, `Today's haul: $${state.haulValue}`, rect.x + rect.w - 22, footY,
    { size: 19, align: 'right', colour: '#ffd76a', weight: 800 });
  text(ctx, `In creel (unsold): $${creelValue(state)}`, rect.x + 22, footY + 26, { size: 14, colour: '#cfe4ee', weight: 500 });
}

function drawShopPanel(ctx, state) {
  const rect = UI.shopPanel;
  panel(ctx, rect, 'rgba(14,30,44,0.96)');
  text(ctx, 'Tackle Shop', rect.x + 34, rect.y + 38, { size: 32, colour: '#ffd9a0', weight: 800, font: SERIF });
  text(ctx, `Coins $${state.coins}`, rect.x + rect.w - 110, rect.y + 38,
    { size: 21, align: 'right', colour: '#ffd76a', weight: 800 });
  button(ctx, UI.shopClose, '✕', { size: 18 });
  const creel = creelValue(state);
  button(ctx, UI.sellButton,
    creel > 0 ? `Sell creel (${state.creel.length} fish) — $${creel}` : 'Creel is empty',
    { active: creel > 0, disabled: creel <= 0, size: 18 });
  text(ctx, `Today's haul so far: $${state.haulValue} · Caught: ${state.log.length}`,
    rect.x + 380, rect.y + 88, { size: 16, colour: '#cfe4ee' });
  shopRows(state).forEach((row, i) => {
    const r = shopRowRect(i);
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = row.owned ? 'rgba(46,92,64,0.55)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.stroke();
    text(ctx, row.item.name, r.x + 18, r.y + 17, { size: 18, weight: 800 });
    text(ctx, row.item.blurb, r.x + 18, r.y + 37, { size: 14, colour: '#b9cdd9', weight: 500 });
    const label = row.owned ? 'OWNED' : row.locked ? 'LOCKED' : `$${row.item.price}`;
    text(ctx, label, r.x + r.w - 18, r.y + 24,
      { size: 19, align: 'right', weight: 800, colour: row.owned ? '#b8f0c8' : row.affordable && !row.locked ? '#ffd76a' : '#8fa3b3' });
  });
  text(ctx, 'Click a row to buy · B or Esc to close · gear and baits are kept for good',
    rect.x + rect.w / 2, rect.y + rect.h - 22, { size: 14, align: 'center', colour: '#9fb6c4', weight: 500 });
}

function drawToast(ctx, state) {
  const label = state.toast.text;
  ctx.font = `600 18px ${FONT}`;
  const w = ctx.measureText(label).width + 44;
  const rect = { x: (VIEW.width - w) / 2, y: 96, w, h: 40 };
  panel(ctx, rect, 'rgba(13,26,38,0.85)');
  text(ctx, label, VIEW.width / 2, rect.y + 21, { size: 18, align: 'center', colour: '#fff4dc' });
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,18,30,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'LANTERN TIDE', VIEW.width / 2, 128,
    { size: 84, align: 'center', colour: '#ffd9a0', weight: 800, font: SERIF });
  text(ctx, 'One dock, one lake, one day at a time. Read the water, read the fish.',
    VIEW.width / 2, 182, { size: 21, align: 'center', colour: '#fff4dc' });
  const rect = { x: 330, y: 222, w: 620, h: 308 };
  panel(ctx, rect, 'rgba(13,26,38,0.9)');
  const lines = [
    ['Aim', 'Mouse moves the marker · 1/2/3 pick the spot · Q/E change bait'],
    ['Cast', 'Hold Space / mouse to charge, release in the green band'],
    ['Bite', 'Watch the bobber dip — strike with Space / click on the !'],
    ['Fight', 'Hold to reel while it is calm; ease off when it surges'],
    ['Sell & upgrade', 'B opens the shop, L the day log. Dusk ends the day'],
    ['Goal', 'Nine species hide by spot, hour and bait. Find Old Lanternback'],
  ];
  lines.forEach(([head, body], i) => {
    const y = rect.y + 42 + i * 44;
    text(ctx, head, rect.x + 34, y, { size: 19, colour: '#ffd76a', weight: 800 });
    text(ctx, body, rect.x + 190, y, { size: 16.5, colour: '#eef6ff', weight: 500 });
  });
  button(ctx, UI.startButton, 'Start Day 1 — click or press Enter', { active: true, size: 21 });
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(8,14,26,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const rect = { x: 340, y: 86, w: 600, h: 486 };
  panel(ctx, rect, 'rgba(14,28,42,0.95)');
  text(ctx, `Day ${state.day} — Dusk Tally`, VIEW.width / 2, rect.y + 46,
    { size: 38, align: 'center', colour: '#ffd9a0', weight: 800, font: SERIF });
  const best = bestCatchToday(state);
  text(ctx, `Caught: ${state.log.length} fish`, VIEW.width / 2, rect.y + 100,
    { size: 24, align: 'center', colour: '#b8f0c8', weight: 800 });
  text(ctx, `Today's haul: $${state.haulValue}`, VIEW.width / 2, rect.y + 140,
    { size: 30, align: 'center', colour: '#ffd76a', weight: 800 });
  text(ctx, best ? `Best of the day: ${best.species.name}, ${best.weightKg.toFixed(2)} kg ($${best.value})`
    : 'Best of the day: the one that got away',
  VIEW.width / 2, rect.y + 176, { size: 17, align: 'center', colour: '#eef6ff' });
  if (best) drawFish(ctx, best.species, VIEW.width / 2, rect.y + 248, Math.min(168, 118 * best.species.size), 1, 2.2, 1);
  const rows = state.log.slice(-5);
  rows.forEach((entry, i) => {
    const y = rect.y + 314 + i * 28;
    text(ctx, `${clockLabel(entry.minute)}  ${entry.species.name}  ${entry.weightKg.toFixed(2)} kg`,
      rect.x + 70, y, { size: 16, colour: '#d7e6f0', weight: 500 });
    text(ctx, `$${entry.value}`, rect.x + rect.w - 70, y, { size: 16, align: 'right', colour: '#ffd76a', weight: 700 });
  });
  text(ctx, `Coins $${state.coins} · unsold creel $${creelValue(state)} sells overnight`,
    VIEW.width / 2, rect.y + rect.h - 28, { size: 15, align: 'center', colour: '#9fb6c4', weight: 500 });
  button(ctx, UI.nextDayButton, `Start Day ${state.day + 1}`, { active: true, size: 22 });
}

