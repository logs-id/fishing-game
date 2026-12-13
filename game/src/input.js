// Pancing Senja — input.js
// One job: turn keyboard and mouse into game actions. It owns no rules:
// every action is a call into fishing.js or shop.js, routed by the
// screen and phase the game is in.

import { SPOTS } from './config.js';
import { startAim, releaseCast, hook, nextDay } from './fishing.js';
import { buyOrEquip } from './shop.js';
import { ensureAudio, toggleMute } from './audio.js';

function inside(r, x, y) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, state) {
  const toGame = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  // Space / click press: aim, strike, or advance.
  function press() {
    ensureAudio();
    if (state.screen === 'title') {
      state.screen = 'play';
      return;
    }
    if (state.screen === 'summary') return; // summary uses buttons / Enter
    if (state.phase === 'idle') startAim(state);
    else if (state.phase === 'bite') hook(state);
    // During a fight the hold is handled by state.reeling (see below).
  }

  function release() {
    if (state.screen !== 'play') return;
    if (state.phase === 'aim') releaseCast(state);
  }

  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    // Spot buttons first.
    if (state.screen === 'play') {
      for (const r of state.spotRects ?? []) {
        if (inside(r, p.x, p.y)) {
          if (state.phase === 'idle') {
            state.spotId = r.spot;
            state.message = `Pindah ke ${SPOTS.find((s) => s.id === r.spot).name}.`;
          }
          return;
        }
      }
    }
    state.mouseDown = true;
    if (state.phase === 'fight') state.reeling = true;
    else press();
  });
  window.addEventListener('mouseup', () => {
    state.mouseDown = false;
    state.reeling = false;
    release();
  });
  canvas.addEventListener('click', (e) => {
    const p = toGame(e);
    if (state.screen === 'summary') {
      if (inside(state.nextDayRect, p.x, p.y)) {
        nextDay(state);
        return;
      }
      for (const r of state.shopRects ?? []) {
        if (inside(r, p.x, p.y)) {
          state.shopMessage = buyOrEquip(state, r.group, r.item);
          return;
        }
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) {
      if (e.code === 'Space') state.reeling = state.phase === 'fight';
      return;
    }
    ensureAudio();
    if (e.code === 'KeyM') {
      state.muted = toggleMute();
      return;
    }
    if (state.screen === 'title') {
      if (e.code === 'Space' || e.code === 'Enter') state.screen = 'play';
      return;
    }
    if (state.screen === 'summary') {
      if (e.code === 'Enter' || e.code === 'Space') nextDay(state);
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (state.phase === 'idle') startAim(state);
      else if (state.phase === 'bite') hook(state);
      else if (state.phase === 'fight') state.reeling = true;
    }
    const spot = SPOTS.find((s) => s.key === e.key);
    if (spot && state.phase === 'idle') {
      state.spotId = spot.id;
      state.message = `Pindah ke ${spot.name}.`;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      state.reeling = false;
      release();
    }
  });
}
