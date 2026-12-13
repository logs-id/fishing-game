// Pancing Senja — fishing.js
// One job: the fishing loop as a state machine — aim, cast, wait, bite,
// fight, catch or lose, and the day that holds it all together.
// It knows the rules; world.js paints them and render.js explains them.

import {
  CASTS_PER_DAY, DAY_PARTS, SPOTS, SPECIES, RODS, LINES, BAITS,
  FIGHT, BITE_WINDOW, WAIT_MIN, WAIT_MAX, WATER_Y,
} from './config.js';
import { chooseSpecies, rollCatch } from './fish.js';
import { range } from './random.js';
import * as sfx from './audio.js';

export function spotOf(state) {
  return SPOTS.find((s) => s.id === state.spotId) ?? SPOTS[0];
}
export function timeOf(state) {
  return DAY_PARTS[state.timeIndex];
}
export function gearOf(state) {
  return {
    rod: RODS.find((r) => r.id === state.gear.rod) ?? RODS[0],
    line: LINES.find((l) => l.id === state.gear.line) ?? LINES[0],
    bait: BAITS.find((b) => b.id === state.gear.bait) ?? BAITS[0],
  };
}
export function dayValue(state) {
  return state.log.reduce((sum, c) => sum + c.value, 0);
}
export function dayCaught(state) {
  return state.log.length;
}

// ---- Day ----

export function startDay(state, day) {
  state.day = day;
  state.castsLeft = CASTS_PER_DAY;
  state.castsUsed = 0;
  state.timeIndex = 0;
  state.log = [];
  state.phase = 'idle';
  state.fish = null;
  state.banner = null;
  state.bobber = { x: 0, y: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, fly: 0 };
  state.screen = 'play';
  state.message = 'Pilih tempat, lalu lempar umpanmu.';
}

// The day moves pagi -> siang -> senja as casts are spent.
export function updateTimeOfDay(state) {
  state.timeIndex = Math.min(2, Math.floor(state.castsUsed / 3));
}

// ---- Aim & cast ----

export function startAim(state) {
  if (state.screen !== 'play' || state.phase !== 'idle') return;
  state.phase = 'aim';
  state.power = 0;
  state.powerDir = 1;
  state.message = 'Lepas untuk melempar — makin penuh meternya, makin jauh umpanmu.';
}

export function updateAim(state, dt) {
  state.power += state.powerDir * dt * 1.5;
  if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
  if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
}

export function releaseCast(state) {
  if (state.phase !== 'aim') return;
  const { rod } = gearOf(state);
  const reach = 300 + state.power * 420 * rod.power;
  const toX = Math.min(1180, 380 + reach);
  const toY = WATER_Y + 26 + state.power * 30;
  state.bobber.fromX = 450;
  state.bobber.fromY = WATER_Y - 140;
  state.bobber.toX = toX;
  state.bobber.toY = toY;
  state.bobber.x = state.bobber.fromX;
  state.bobber.y = state.bobber.fromY;
  state.bobber.fly = 0;
  state.castDistance = toX;
  state.castDepth = toX < 660 ? 0 : toX < 960 ? 1 : 2;
  state.phase = 'cast';
  state.message = '';
  sfx.playSplash(false);
}

export function updateCast(state, dt) {
  const b = state.bobber;
  // Screenshot scenes fly slower so the camera catches the arc.
  const duration = state.castSlow ? 1.8 : 0.55;
  b.fly = Math.min(1, b.fly + dt / duration);
  const e = b.fly;
  b.x = b.fromX + (b.toX - b.fromX) * e;
  // An arc: up first, then down onto the water.
  b.y = b.fromY + (b.toY - b.fromY) * e - Math.sin(e * Math.PI) * 130;
  if (b.fly >= 1) {
    b.x = b.toX;
    b.y = b.toY;
    state.phase = 'wait';
    const spot = spotOf(state);
    state.waitTimer = range(state.rng, WAIT_MIN, WAIT_MAX) / spot.biteRate;
    state.biteAt = null;
    state.message = 'Menunggu gigitan… perhatikan pelampungmu.';
    sfx.playPlip();
  }
}

// ---- Wait & bite ----

export function updateWait(state, dt) {
  state.waitTimer -= dt;
  // A silhouette closes in on the bobber as the bite nears.
  const near = state.silhouettes[0];
  if (near && state.waitTimer < 1.2) {
    near.x += (state.bobber.x - near.x) * dt * 1.6;
    near.y += (state.bobber.y + 26 - near.y) * dt * 1.6;
  }
  if (state.waitTimer <= 0) {
    state.phase = 'bite';
    state.biteTimer = BITE_WINDOW;
    state.bobberDip = 1;
    state.message = 'STRIKE! Tekan SPASI sekarang!';
    sfx.playBite();
  }
}

export function updateBite(state, dt) {
  state.biteTimer -= dt;
  state.bobberDip = 0.6 + 0.4 * Math.sin(state.biteTimer * 18);
  if (state.biteTimer <= 0) {
    // Too slow: the fish took the bait and left.
    state.bobberDip = 0;
    state.phase = 'idle';
    state.message = 'Terlambat — ikannya kabur membawa umpanmu.';
    sfx.playEscape();
    resolveCast(state);
    if (state.castsLeft <= 0) endDay(state);
  }
}

// ---- Hook & fight ----

export function hook(state) {
  if (state.phase !== 'bite') return false;
  const { bait } = gearOf(state);
  const speciesId = chooseSpecies(state.rng, spotOf(state), timeOf(state).id, state.castDepth, bait.attract);
  const s = SPECIES[speciesId];
  const startDist = Math.round(28 + state.castDistance / 22);
  state.fish = {
    species: speciesId,
    distance: startDist,
    startDistance: startDist,
    stamina: (34 + state.rng() * 22) * s.fight,
    maxStamina: 60 * s.fight,
    tension: 0.35,
    running: false,
    runTimer: range(state.rng, 1.2, 2.6),
    runLeft: 0,
    snapTimer: 0,
    slackTimer: 0,
    diveTimer: range(state.rng, 2.5, 5),
    thrash: 0,
    tell: '',
  };
  state.phase = 'fight';
  state.bobberDip = 0;
  state.message = `${s.name} menyambar! Jaga tegangan di zona hijau.`;
  sfx.playSplash(true);
  return true;
}

export function updateFight(state, dt, reeling) {
  const f = state.fish;
  if (!f) return;
  const { rod, line } = gearOf(state);
  const snapAt = Math.min(0.97, 0.88 + 0.06 * (line.strength - 1));
  const gain = FIGHT.reelGain / Math.sqrt(rod.strength);

  // The fish decides to run.
  f.runTimer -= dt;
  if (!f.running && f.runTimer <= 0 && f.stamina > f.maxStamina * 0.25) {
    f.running = true;
    f.runLeft = range(state.rng, FIGHT.runLength[0], FIGHT.runLength[1]);
    f.tell = 'Ikan lari! Lepas gulungan sebentar!';
  }
  if (f.running) {
    f.runLeft -= dt;
    f.tension += FIGHT.runTension * dt;
    f.distance += FIGHT.runDistance * dt;
    if (f.runLeft <= 0) {
      f.running = false;
      f.runTimer = range(state.rng, 1.4, 3.0);
      f.tell = '';
    }
  }

  // A sudden dive: a sharp spike you must answer by easing off.
  f.diveTimer -= dt;
  if (f.diveTimer <= 0) {
    f.tension = Math.min(0.98, f.tension + 0.22);
    f.tell = 'Ikan menyelam! Kendurkan!';
    f.diveTimer = range(state.rng, 3.5, 6.5);
    sfx.playSplash(true);
  }

  // Reeling: tension climbs, distance closes while in the green.
  if (reeling) {
    f.tension += gain * dt;
    if (f.tension >= FIGHT.greenLow && f.tension <= FIGHT.greenHigh) {
      f.distance -= FIGHT.reelSpeed * dt;
      f.stamina -= 11 * dt;
      f.thrash = 1;
    }
    state.reelClickAt = (state.reelClickAt ?? 0) - dt;
    if (state.reelClickAt <= 0) {
      sfx.playReelClick();
      state.reelClickAt = 0.09;
    }
  } else {
    f.tension -= FIGHT.relaxLoss * dt;
    // A loose line lets the fish swim off.
    f.distance += 2.5 * dt;
  }
  f.tension = Math.max(0, Math.min(1, f.tension));
  f.thrash = Math.max(0, f.thrash - dt * 2);

  // Snapping: too much tension for too long.
  if (f.tension > snapAt) {
    f.snapTimer += dt;
    if (f.snapTimer > FIGHT.snapTime) {
      loseFish(state, 'putus');
      return;
    }
  } else {
    f.snapTimer = Math.max(0, f.snapTimer - dt * 2);
  }

  // Escaping: slack line while the fish runs.
  if (f.running && f.tension < FIGHT.slackAt) {
    f.slackTimer += dt;
    if (f.slackTimer > FIGHT.slackTime) {
      loseFish(state, 'lepas');
      return;
    }
  } else {
    f.slackTimer = Math.max(0, f.slackTimer - dt * 2);
  }

  // Caught: reeled all the way in.
  if (f.distance <= 0) {
    catchFish(state);
  }
}

function catchFish(state) {
  const f = state.fish;
  const caught = rollCatch(state.rng, f.species);
  state.log.push(caught);
  state.money += caught.value;
  state.lifetimeCaught = (state.lifetimeCaught ?? 0) + 1;
  state.lifetimeValue = (state.lifetimeValue ?? 0) + caught.value;
  if (!state.best || caught.value > state.best.value) state.best = caught;
  state.fish = null;
  state.phase = 'caught';
  state.banner = {
    kind: 'catch',
    species: caught.species,
    title: `DAPAT! ${SPECIES[caught.species].name}`,
    lines: [`${caught.kg.toFixed(1).replace('.', ',')} kg  •  ${caught.value.toLocaleString('id-ID')} rupiah`],
    timer: 2.6,
  };
  state.message = '';
  sfx.playFanfare();
  sfx.playCoin();
  resolveCast(state, true);
}

function loseFish(state, reason) {
  state.fish = null;
  state.phase = 'lost';
  const title = reason === 'putus' ? 'SENAR PUTUS!' : 'IKANNYA LEPAS!';
  const lines = reason === 'putus'
    ? ['Tegangan terlalu tinggi. Senar yang lebih kuat membantu.']
    : ['Tali terlalu kendur saat ikan lari.'];
  state.banner = { kind: 'lost', title, lines, timer: 2.2 };
  state.message = '';
  if (reason === 'putus') sfx.playSnap();
  else sfx.playEscape();
  resolveCast(state, false);
}

// One cast is spent when it resolves, whatever the outcome.
function resolveCast(state, caught = false) {
  state.castsLeft -= 1;
  state.castsUsed += 1;
  updateTimeOfDay(state);
  state.afterBanner = state.castsLeft <= 0 ? 'summary' : 'idle';
}

export function updateBanner(state, dt) {
  if (!state.banner) return;
  state.banner.timer -= dt;
  if (state.banner.timer <= 0) {
    state.banner = null;
    if (state.phase === 'caught' || state.phase === 'lost') {
      state.phase = 'idle';
      if (state.afterBanner === 'summary') {
        endDay(state);
      }
    }
  }
}

// ---- Day summary ----

export function endDay(state) {
  state.screen = 'summary';
  state.phase = 'idle';
  state.afterBanner = null;
  state.message = '';
  sfx.playFanfare();
}

export function nextDay(state) {
  startDay(state, state.day + 1);
}
