// Pancing Senja — shots.js
// One job: stage deterministic scenes for screenshots (?shot=...) and
// drive a scripted play-through for testing (?autotest=1).
// Each shot plays the real rules forward from a seeded state — nothing
// here is a mock render; the game itself is what the camera sees.

import { SPECIES, WATER_Y } from './config.js';
import { startDay, startAim, releaseCast, hook, endDay } from './fishing.js';
import { rollCatch } from './fish.js';

// A fixed catch history used by the catch and log shots.
function seedLog(state) {
  const rng = state.rng;
  state.log = [
    rollCatch(rng, 'nila'),
    rollCatch(rng, 'gurame'),
    rollCatch(rng, 'lele'),
  ];
  state.money = state.log.reduce((s, c) => s + c.value, 0);
  state.castsLeft = 5;
  state.castsUsed = 3;
  state.timeIndex = 1;
}

export function stageShot(state, name) {
  startDay(state, 1);
  state.screen = 'play';
  if (name === 'cast') {
    // Morning, mid-cast: the bobber arcs over the water on a taut line.
    state.timeIndex = 0;
    state.castSlow = true;
    state.bobber = { x: 700, y: WATER_Y - 60, fromX: 450, fromY: WATER_Y - 140, toX: 980, toY: WATER_Y + 30, fly: 0.35 };
    state.phase = 'cast';
    state.log = [rollCatch(state.rng, 'nila')];
    state.money = state.log[0].value;
    state.castsLeft = 7;
    state.castsUsed = 1;
    state.spotId = 'dermaga';
  } else if (name === 'fight') {
    // Dusk at the deep spot: a Gurame on the line, rod bent, tension green.
    state.timeIndex = 2;
    state.spotId = 'dalam';
    state.bobber = { x: 880, y: WATER_Y + 34, fromX: 450, fromY: WATER_Y - 140, toX: 880, toY: WATER_Y + 34, fly: 1 };
    state.phase = 'bite';
    state.biteTimer = 1.0;
    state.bobberDip = 1;
    hook(state);
    const f = state.fish;
    f.species = 'gurame';
    f.distance = 14;
    f.startDistance = 46;
    f.tension = 0.58;
    f.stamina = 30;
    f.running = false;
    f.thrash = 1;
    state.log = [rollCatch(state.rng, 'nila'), rollCatch(state.rng, 'mujair')];
    state.money = state.log.reduce((s, c) => s + c.value, 0);
    state.castsLeft = 4;
    state.castsUsed = 4;
  } else if (name === 'catch') {
    // A Koi just landed: the banner, the tally and the day's value.
    seedLog(state);
    const caught = rollCatch(state.rng, 'koi');
    state.log.push(caught);
    state.money = state.log.reduce((s, c) => s + c.value, 0);
    state.phase = 'caught';
    state.banner = {
      kind: 'catch',
      species: caught.species,
      title: `DAPAT! ${SPECIES[caught.species].name}`,
      lines: [`${caught.kg.toFixed(1).replace('.', ',')} kg  •  ${caught.value.toLocaleString('id-ID')} rupiah`],
      timer: 2.6,
    };
    state.bobber = { x: 700, y: WATER_Y + 30, fromX: 450, fromY: WATER_Y - 140, toX: 700, toY: WATER_Y + 30, fly: 1 };
  } else if (name === 'log') {
    // End of day one: the report, the log and the shop with the day's worth.
    seedLog(state);
    state.log.push(rollCatch(state.rng, 'koi'));
    state.money = state.log.reduce((s, c) => s + c.value, 0);
    state.castsLeft = 0;
    state.castsUsed = 8;
    state.timeIndex = 2;
    endDay(state);
  }
  // Two paints so the staged state is fully on the canvas, then signal.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.__shotReady = true;
  }));
}

// ---- Scripted play-through (?autotest=1) ----
// Drives the real input paths: cast -> wait -> strike -> fight -> catch,
// then a second cast that ends the day, and checks the summary screen.
// Reports into window.__autotestResult and sets window.__shotReady.

export function createAutotest(state) {
  const t0 = performance.now();
  const driver = {
    catches: 0,
    finished: false,
    fail(msg) {
      if (driver.finished) return;
      driver.finished = true;
      window.__autotestResult = {
        ok: false, error: msg,
        phase: state.phase, screen: state.screen,
        catches: driver.catches, log: state.log.length,
        castsLeft: state.castsLeft,
      };
      window.__shotReady = true;
    },
    ok(msg) {
      if (driver.finished) return;
      driver.finished = true;
      window.__autotestResult = {
        ok: true, note: msg,
        catches: driver.catches, log: state.log.length,
        dayValue: state.log.reduce((s, c) => s + c.value, 0),
        screen: state.screen, day: state.day,
        seconds: Math.round((performance.now() - t0) / 100) / 10,
      };
      window.__shotReady = true;
    },
    update() {
      if (driver.finished) return;
      const elapsed = (performance.now() - t0) / 1000;
      if (elapsed > 120) return driver.fail(`timeout at phase=${state.phase} screen=${state.screen}`);

      if (state.screen === 'title') {
        state.screen = 'play';
        return;
      }
      if (state.screen === 'summary') {
        // The day completed: verify the summary shows real catches.
        if (state.log.length >= 1 && driver.catches >= 1) {
          return driver.ok('full cast->bite->fight->catch won, day reached its summary');
        }
        return driver.fail('summary reached with no catch logged');
      }
      if (state.screen !== 'play') return;

      switch (state.phase) {
        case 'idle': {
          // On the second round, spend the last cast so the day ends.
          if (driver.catches >= 1 && state.castsLeft > 1) {
            state.castsLeft = 1;
            state.castsUsed = 7;
          }
          startAim(state);
          break;
        }
        case 'aim': {
          state.power = 0.7;
          releaseCast(state);
          break;
        }
        case 'cast':
          break;
        case 'wait': {
          // Hurry the bite along: the wait is real, just shortened.
          state.waitTimer = Math.min(state.waitTimer, 0.4);
          break;
        }
        case 'bite': {
          hook(state);
          break;
        }
        case 'fight': {
          // Read the tension, don't mash: reel in the green, ease off high.
          const f = state.fish;
          if (!f) break;
          state.reeling = f.tension < 0.62 && !f.running;
          if (f.running && f.tension > 0.5) state.reeling = false;
          break;
        }
        case 'caught': {
          driver.catches = state.log.length;
          // Wait for the banner to clear on its own.
          break;
        }
        case 'lost': {
          return driver.fail('fish lost during scripted fight');
        }
        default:
          break;
      }
    },
  };
  return driver;
}
