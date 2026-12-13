// Pancing Senja — main.js
// One job: own the game state, run the loop, and paint each frame.
// Rules live in fishing.js, the scene in world.js, the interface in
// render.js, input in input.js, screenshots and tests in shots.js.

import { W, H, WATER_Y, PIER_X, DAY_PARTS, SPOTS, SPECIES } from './config.js';
import { mulberry32, range, pick } from './random.js';
import {
  startDay, updateAim, updateCast, updateWait, updateBite, updateFight,
  updateBanner, timeOf, spotOf,
} from './fishing.js';
import { drawSky, drawWater, drawPier, drawAngler, drawRod, drawLine, drawBobber, drawParticles, spawnSplash, waveHeight } from './world.js';
import { drawTopBar, drawSidePanel, drawPowerMeter, drawTensionMeter, drawPrompt, drawBanner, drawMessage, drawHookedFish, drawTitle, drawSummary } from './render.js';
import { attachInput } from './input.js';
import { stageShot, createAutotest } from './shots.js';
import { ensureAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (Date.now() % 2147483647);
const shotName = params.get('shot');
const autotest = params.get('autotest') === '1';

// ---- State ----
const state = {
  rng: mulberry32(seed),
  screen: 'title',
  day: 1,
  timeIndex: 0,
  castsLeft: 8,
  castsUsed: 0,
  spotId: 'dermaga',
  gear: { rod: 'bambu', line: 'nilon', bait: 'cacing' },
  owned: { rods: ['bambu'], lines: ['nilon'], baits: ['cacing'] },
  money: 0,
  log: [],
  lifetimeCaught: 0,
  lifetimeValue: 0,
  best: null,
  phase: 'idle',
  power: 0,
  powerDir: 1,
  bobber: { x: 0, y: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, fly: 0 },
  bobberDip: 0,
  waitTimer: 0,
  biteTimer: 0,
  castDistance: 0,
  castDepth: 1,
  fish: null,
  banner: null,
  afterBanner: null,
  message: '',
  shopMessage: '',
  reeling: false,
  mouseDown: false,
  muted: false,
  reelClickAt: 0,
  particles: [],
  clouds: [],
  silhouettes: [],
  spotRects: [],
  shopRects: [],
  nextDayRect: null,
};

function initScenery() {
  const rng = state.rng;
  state.clouds = [
    { x: 120, y: 110, s: 1.1, speed: 6 },
    { x: 560, y: 80, s: 0.8, speed: 9 },
    { x: 980, y: 140, s: 1.3, speed: 5 },
  ];
  const species = ['nila', 'mujair', 'lele', 'gurame', 'koi'];
  state.silhouettes = [];
  for (let i = 0; i < 5; i++) {
    state.silhouettes.push({
      species: pick(rng, species),
      x: range(rng, 420, 1150),
      y: range(rng, WATER_Y + 60, 640),
      len: range(rng, 40, 70),
      speed: range(rng, 0.2, 0.6),
      phase: range(rng, 0, Math.PI * 2),
      flip: rng() > 0.5,
    });
  }
}

function update(dt) {
  const t = state.time;
  // Ambient life: silhouettes drift, clouds move with the clock.
  for (const f of state.silhouettes) {
    f.x += Math.sin(t * f.speed + f.phase) * 12 * dt;
    if (f.x < 380) { f.x = 380; f.flip = false; }
    if (f.x > 1180) { f.x = 1180; f.flip = true; }
  }
  if (state.screen !== 'play') return;
  const prevPhase = state.phase;
  switch (state.phase) {
    case 'aim': updateAim(state, dt); break;
    case 'cast': updateCast(state, dt); break;
    case 'wait': updateWait(state, dt); break;
    case 'bite': updateBite(state, dt); break;
    case 'fight': updateFight(state, dt, state.reeling); break;
    default: break;
  }
  updateBanner(state, dt);
  // Splashes on the moments that matter, and while a fish thrashes.
  if (prevPhase !== state.phase) {
    if (state.phase === 'bite') spawnSplash(state.particles, state.bobber.x, state.bobber.y, 10, state.rng);
    else if (state.phase === 'fight') spawnSplash(state.particles, state.bobber.x, state.bobber.y, 16, state.rng);
    else if (state.phase === 'caught') spawnSplash(state.particles, state.bobber.x, state.bobber.y, 22, state.rng);
  }
  if (state.phase === 'fight' && state.fish && state.fish.thrash > 0) {
    state.splashAt = (state.splashAt ?? 0) - dt;
    if (state.splashAt <= 0) {
      spawnSplash(state.particles, state.bobber.x + 20, state.bobber.y, 3, state.rng);
      state.splashAt = 0.12;
    }
  }
  // The bobber rides the waves.
  if ((state.phase === 'wait' || state.phase === 'bite') && state.bobber) {
    state.bobber.y = state.bobber.toY + waveHeight(state.bobber.x, t) * 0.5;
  }
}

function render() {
  const t = state.time;
  const part = timeOf(state);
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, part, t, state.clouds);
  drawWater(ctx, part, t, state.silhouettes, state.spotId);
  drawPier(ctx, t);

  // The rod and line: bent by the fight, slack otherwise.
  const tension = state.fish ? state.fish.tension : 0;
  const bend = state.phase === 'fight' ? 0.35 + tension * 0.6 : state.phase === 'aim' ? 0.25 : 0.1;
  const bobberOut = state.phase === 'cast' || state.phase === 'wait' || state.phase === 'bite' || state.phase === 'fight' || state.phase === 'caught' || state.phase === 'lost';
  const tip = drawRod(ctx, bend, bobberOut ? state.bobber.x : null, bobberOut ? state.bobber.y : null, t);
  drawAngler(ctx, tip, state.phase === 'fight' ? tension : 0);
  if (state.phase === 'cast') {
    drawLine(ctx, tip, state.bobber.x, state.bobber.y, 0.1, t);
    drawBobber(ctx, state.bobber.x, state.bobber.y, 0, t);
  } else if (bobberOut) {
    drawLine(ctx, tip, state.bobber.x, state.bobber.y, tension, t);
    drawBobber(ctx, state.bobber.x, state.bobber.y, state.bobberDip, t);
    drawHookedFish(ctx, state, t);
  }
  drawParticles(ctx, state.particles, 1 / 60);

  if (state.screen === 'play') {
    drawTopBar(ctx, state);
    drawSidePanel(ctx, state);
    drawPowerMeter(ctx, state);
    drawTensionMeter(ctx, state);
    drawPrompt(ctx, state);
    drawBanner(ctx, state);
    drawMessage(ctx, state);
  } else if (state.screen === 'title') {
    drawTopBar(ctx, state);
    drawTitle(ctx, state, t);
  } else if (state.screen === 'summary') {
    drawSummary(ctx, state);
    if (state.shopMessage) {
      ctx.fillStyle = '#8fe3a0';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.shopMessage, W / 2, 32);
    }
  }
}

let last = performance.now();
let driver = null;
function frame(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time = (state.time ?? 0) + rawDt;
  // The autotest runs the rules faster than real time.
  const dt = autotest ? rawDt * 2.5 : rawDt;
  if (driver) driver.update();
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// ---- Boot ----
initScenery();
startDay(state, 1);
// A debug handle: the play-test and screenshots read the live state.
window.__game = state;
state.screen = shotName || autotest ? 'play' : 'title';
attachInput(canvas, state);
canvas.addEventListener('pointerdown', ensureAudio, { once: true });
if (shotName) {
  stageShot(state, shotName);
} else if (autotest) {
  driver = createAutotest(state);
  // The driver needs the game on the play screen.
  state.screen = 'play';
}
requestAnimationFrame(frame);
