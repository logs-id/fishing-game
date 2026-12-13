// Pancing Senja — fish.js
// One job: what each species looks like, drawn in code, and how a catch
// is valued. Every fish is drawn from its species table in config.js,
// so Nila, Lele, Koi and Arwana each read as their own kind.

import { SPECIES } from './config.js';
import { pickWeighted, range } from './random.js';

// Choose the species for a bite, from the spot, the time of day, the
// cast depth (0 shallow, 1 mid, 2 deep) and the bait's attraction.
// Rarer fish weigh less in the draw; bait lifts the rare odds.
export function chooseSpecies(rng, spot, timeId, depth, attract) {
  const entries = [];
  for (const id of spot.species) {
    const s = SPECIES[id];
    if (!s.times.includes(timeId)) continue;
    if (!s.depths.includes(depth)) continue;
    const base = 6 - s.rarity; // common 5 .. legendary 1
    const rareBoost = s.rarity >= 4 ? attract : 1;
    entries.push([id, base * rareBoost]);
  }
  if (entries.length === 0) return 'nila';
  return pickWeighted(rng, entries);
}

// Roll a catch: weight inside the species range, value scaled by weight.
export function rollCatch(rng, speciesId) {
  const s = SPECIES[speciesId];
  const kg = range(rng, s.minKg, s.maxKg);
  const mid = (s.minKg + s.maxKg) / 2;
  const weightFactor = 0.6 + 0.8 * (kg / mid);
  const value = Math.round((range(rng, s.value[0], s.value[1]) * weightFactor) / 500) * 500;
  return { species: speciesId, kg: Math.round(kg * 10) / 10, value };
}

// Draw one fish, centered at (x, y), pointing right, length in px.
// `phase` animates the tail; `alpha` fades silhouettes under water.
export function drawFish(ctx, speciesId, x, y, len, phase, alpha = 1, flip = false) {
  const s = SPECIES[speciesId];
  const h = len * 0.34;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(phase * 6) * 0.35;

  // Tail fin, wagging.
  ctx.fillStyle = s.tail;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.62, -h * 0.55 + wag * h);
  ctx.lineTo(-len * 0.62, h * 0.55 + wag * h);
  ctx.closePath();
  ctx.fill();

  // Body.
  ctx.fillStyle = s.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.46, h * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Belly.
  ctx.fillStyle = s.belly;
  ctx.beginPath();
  ctx.ellipse(len * 0.02, h * 0.22, len * 0.34, h * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Species markings.
  if (s.pattern === 'stripes') {
    ctx.strokeStyle = 'rgba(40, 70, 40, 0.55)';
    ctx.lineWidth = Math.max(2, len * 0.03);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(len * 0.14 * i - len * 0.05, -h * 0.42);
      ctx.lineTo(len * 0.14 * i + len * 0.05, h * 0.42);
      ctx.stroke();
    }
  } else if (s.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(90, 60, 20, 0.4)';
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.beginPath();
        ctx.arc(-len * 0.28 + c * len * 0.16, -h * 0.1 + r * h * 0.3, len * 0.07, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (s.pattern === 'patches') {
    ctx.fillStyle = '#f7f2e8';
    ctx.beginPath();
    ctx.ellipse(-len * 0.12, -h * 0.18, len * 0.14, h * 0.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(len * 0.2, h * 0.05, len * 0.1, h * 0.16, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.pattern === 'gold') {
    ctx.strokeStyle = 'rgba(255, 235, 150, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-len * 0.36, 0);
    ctx.lineTo(len * 0.36, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 240, 170, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.3, len * 0.2, h * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dorsal fin.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(0, -h * 0.85, len * 0.2, -h * 0.4);
  ctx.closePath();
  ctx.fill();

  // Whiskers for the catfish.
  if (s.pattern === 'whiskers') {
    ctx.strokeStyle = '#2c2c32';
    ctx.lineWidth = 2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.42, dir * h * 0.08);
      ctx.quadraticCurveTo(len * 0.58, dir * h * 0.3, len * 0.66, dir * h * 0.5);
      ctx.stroke();
    }
  }

  // Eye.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(len * 0.32, -h * 0.12, Math.max(2.5, len * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(len * 0.33, -h * 0.12, Math.max(1.4, len * 0.025), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
