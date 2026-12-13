// Pancing Senja — world.js
// One job: paint the scene — sky, water, pier, angler, rod, line,
// bobber and the fish moving under the surface. No rules live here,
// only what the eye sees.

import { W, H, WATER_Y, PIER_X, DAY_PARTS, SPOTS } from './config.js';
import { drawFish } from './fish.js';

// A wave crest at position x and time t, in px above/below WATER_Y.
export function waveHeight(x, t) {
  return Math.sin(x * 0.012 + t * 1.4) * 3.5 + Math.sin(x * 0.03 - t * 2.1) * 1.8;
}

export function drawSky(ctx, part, t, clouds) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, part.skyTop);
  g.addColorStop(0.55, part.skyMid);
  g.addColorStop(1, part.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Sun.
  const { sun } = part;
  const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, sun.r * 3.2);
  glow.addColorStop(0, sun.color);
  glow.addColorStop(1, 'rgba(255, 200, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - sun.r * 3.2, sun.y - sun.r * 3.2, sun.r * 6.4, sun.r * 6.4);
  ctx.fillStyle = sun.color;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  for (const c of clouds) {
    const cx = ((c.x + t * c.speed) % (W + 260)) - 130;
    cloud(ctx, cx, c.y, c.s);
  }

  // Distant treeline across the far bank.
  ctx.fillStyle = 'rgba(38, 74, 52, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) {
    const h = 14 + 10 * Math.sin(x * 0.05 + 2);
    ctx.lineTo(x, WATER_Y - h);
    ctx.lineTo(x + 20, WATER_Y - h * 0.6);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 46 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 30 * s, y + 5 * s, 28 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 32 * s, y + 4 * s, 30 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWater(ctx, part, t, silhouettes, spotId) {
  // The body of the water.
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, part.waterTop);
  g.addColorStop(1, part.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sunlight shafts under the surface.
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = '#fff8d0';
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 230 + Math.sin(t * 0.4 + i * 2) * 26;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 60, WATER_Y);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Fish silhouettes gliding under the surface.
  for (const f of silhouettes) {
    const fx = f.x + Math.sin(t * f.speed + f.phase) * 30;
    const fy = f.y + Math.sin(t * 0.8 + f.phase * 2) * 6;
    drawFish(ctx, f.species, fx, fy, f.len, t + f.phase, 0.5, f.flip);
  }

  // Reeds at the right edge when the spot is the marsh.
  if (spotId === 'rawa') drawReeds(ctx, t);

  // The surface itself: a bright, moving line with foam.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = WATER_Y + waveHeight(x, t);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = part.light;
  ctx.lineWidth = 8;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = WATER_Y + waveHeight(x, t) + 6;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawReeds(ctx, t) {
  ctx.strokeStyle = '#2e6b34';
  ctx.lineWidth = 4;
  for (let i = 0; i < 9; i++) {
    const x = 1120 + i * 16;
    const sway = Math.sin(t * 0.9 + i) * 6;
    const top = WATER_Y - 46 - (i % 3) * 14;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 4);
    ctx.quadraticCurveTo(x + sway * 0.4, (WATER_Y + top) / 2, x + sway, top);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a3d24';
  for (let i = 0; i < 4; i++) {
    const x = 1130 + i * 34;
    ctx.beginPath();
    ctx.ellipse(x, WATER_Y - 60 - (i % 2) * 12, 5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The wooden pier jutting from the left bank.
export function drawPier(ctx, t) {
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, WATER_Y - 26, PIER_X, 14);
  ctx.fillStyle = '#8a6238';
  for (let x = 0; x < PIER_X; x += 34) {
    ctx.fillRect(x, WATER_Y - 26, 30, 14);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, WATER_Y - 26, 30, 3);
    ctx.fillStyle = '#8a6238';
  }
  // Posts going down into the water.
  ctx.fillStyle = '#5a3d24';
  for (const x of [40, 150, 260, 330]) {
    ctx.fillRect(x - 6, WATER_Y - 26, 12, 120);
  }
  // A bucket and a tackle box on the deck.
  ctx.fillStyle = '#b03030';
  ctx.beginPath();
  ctx.moveTo(312, WATER_Y - 26);
  ctx.lineTo(338, WATER_Y - 26);
  ctx.lineTo(334, WATER_Y - 6);
  ctx.lineTo(316, WATER_Y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6b4a';
  ctx.fillRect(272, WATER_Y - 20, 26, 14);
}

// The angler: hat, shirt, arms holding the rod. `lean` grows with tension.
export function drawAngler(ctx, rodTip, lean) {
  const bx = 296;
  const by = WATER_Y - 26; // deck level
  // Legs.
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - 8, by - 52);
  ctx.lineTo(bx - 14, by);
  ctx.moveTo(bx + 8, by - 52);
  ctx.lineTo(bx + 16, by);
  ctx.stroke();
  // Body, leaning into the rod.
  ctx.strokeStyle = '#c96f2e';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(bx, by - 52);
  ctx.lineTo(bx + 10 + lean * 14, by - 96);
  ctx.stroke();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#c96f2e';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(bx + 10 + lean * 14, by - 92);
  ctx.lineTo(rodTip.gripX, rodTip.gripY);
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(bx + 12 + lean * 14, by - 108, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(bx + 12 + lean * 14, by - 114, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a44a';
  ctx.beginPath();
  ctx.arc(bx + 12 + lean * 14, by - 116, 9, Math.PI, 0);
  ctx.fill();
}

// The rod: a bent curve from the grip to the tip. `bend` 0..1 is how
// hard the fish is pulling. Returns the tip position for the line.
export function drawRod(ctx, bend, bobberX, bobberY, phase) {
  const gripX = 326;
  const gripY = WATER_Y - 112;
  // The tip tracks the bobber when the line is out, else rests forward.
  const tipX = bobberX != null ? gripX + (bobberX - gripX) * 0.62 : 420;
  const tipY = bobberY != null ? gripY - 96 + bend * 42 : WATER_Y - 190;
  const midX = (gripX + tipX) / 2 + 18 - bend * 26;
  const midY = (gripY + tipY) / 2 - 26 + bend * 30;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripX, gripY);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gripX, gripY);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#888';
  ctx.beginPath();
  ctx.arc(gripX + 6, gripY + 12, 7, 0, Math.PI * 2);
  ctx.fill();
  return { gripX, gripY, tipX, tipY };
}

// The line from the rod tip to the bobber. Slack sags, tension pulls straight.
export function drawLine(ctx, tip, bobberX, bobberY, tension, t) {
  const sag = (1 - tension) * 46 + 6;
  const mx = (tip.tipX + bobberX) / 2;
  const my = (tip.tipY + bobberY) / 2 + sag;
  ctx.strokeStyle = tension > 0.8 ? '#fff2c0' : 'rgba(240, 240, 220, 0.85)';
  ctx.lineWidth = tension > 0.8 ? 2.4 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo(mx, my, bobberX, bobberY);
  ctx.stroke();
}

// The bobber: red and white, riding the waves, dipping on a bite.
export function drawBobber(ctx, x, y, dip, t) {
  const yy = y + waveHeight(x, t) * 0.6 - dip * 10;
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, yy - 14);
  ctx.lineTo(x, yy + 4);
  ctx.stroke();
  ctx.fillStyle = '#e23b2e';
  ctx.beginPath();
  ctx.arc(x, yy - 6, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x, yy + 1, 7, 0, Math.PI);
  ctx.fill();
  // Ripple rings around it.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 2; i++) {
    const r = 12 + ((t * 22 + i * 18) % 36);
    ctx.globalAlpha = Math.max(0, 0.55 - r / 90);
    ctx.beginPath();
    ctx.ellipse(x, yy + 6, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return yy;
}

// Splash particles: {x, y, vx, vy, life, size}
export function spawnSplash(particles, x, y, n, rng) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x, y,
      vx: (rng() - 0.5) * 260,
      vy: -rng() * 260 - 40,
      life: 0.5 + rng() * 0.3,
      size: 2 + rng() * 3,
    });
  }
}

export function drawParticles(ctx, particles, dt) {
  ctx.fillStyle = 'rgba(220, 245, 255, 0.9)';
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.vy += 520 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    ctx.globalAlpha = Math.min(1, p.life * 2.5);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export { SPOTS };
