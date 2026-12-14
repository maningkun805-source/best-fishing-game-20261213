// Gloamwater — main loop and glue. Cast, wait, strike, play the fish,
// count it in the creel, sell it, upgrade, and fish the next day.

import { CAST, DAY, SPOTS, VIEW } from './config.js';
import { beginCharge, endCast, releaseCast, strike, updateAngling } from './angling.js';
import { ensureAudio, playEvent, setMuted, updateAmbient } from './audio.js';
import { buyUpgrade, finishDay, sellCreel, startNextDay } from './economy.js';
import { drawHud, shopRects, spotTabRects } from './hud.js';
import { attachInput } from './input.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';
import { advanceClock, createGame, toast, updateLake } from './world.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261214;
const shot = params.get('shot');
const state = createGame(seed);
if (shot) stageShot(shot, state);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let mouseHeld = false;
let spaceHeld = false;
let lastPhase = state.phase;

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function setSpot(index) {
  if (state.spot === index) return;
  if (!['idle', 'title'].includes(state.phase)) {
    toast(state, 'Finish this cast before moving spots', '#ffb08a');
    return;
  }
  state.spot = index;
  toast(state, `${SPOTS[index].name} — ${SPOTS[index].note}`, '#cfe8f2');
  playEvent('nibble');
}

function openShop() {
  if (state.phase === 'shop' || state.phase === 'log') {
    state.phase = 'idle';
    return;
  }
  if (state.phase !== 'idle' && state.phase !== 'caught') {
    toast(state, 'Reel in first, then shop', '#ffb08a');
    return;
  }
  state.phase = 'shop';
  playEvent('coin');
}

function press(point) {
  ensureAudio();
  if (state.paused || state.help) return;
  // Spot tabs are clickable whenever the top bar shows.
  if (point && point.y < 56 && state.phase !== 'shop') {
    const idx = spotTabRects().findIndex(
      (r) => point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h,
    );
    if (idx >= 0) { setSpot(idx); return; }
  }
  switch (state.phase) {
    case 'title':
      state.phase = 'idle';
      toast(state, `Day ${state.day} — market wants ${state.quota} coins of fish`, '#ffe9b8');
      announce('Fishing started. Aim with the mouse, hold to charge a cast.');
      break;
    case 'idle': {
      const ev = beginCharge(state);
      if (ev) playEvent(ev);
      break;
    }
    case 'waiting':
    case 'bite': {
      const ev = strike(state);
      if (ev) playEvent(ev);
      break;
    }
    case 'caught':
      state.phase = 'idle';
      break;
    case 'shop':
    case 'log':
      if (point) shopClick(point);
      break;
    case 'dayend':
      startNextDay(state);
      break;
    default:
      break;
  }
}

function shopClick(point) {
  for (const rect of shopRects()) {
    if (point.x < rect.x || point.x > rect.x + rect.w || point.y < rect.y || point.y > rect.y + rect.h) continue;
    if (rect.id === 'sell') doSell();
    else if (rect.id === 'close') state.phase = 'idle';
    else doBuy(rect.index);
    return;
  }
}

function doSell() {
  const value = sellCreel(state);
  if (value > 0) {
    toast(state, `Sold the creel for ${value} coins`, '#b8f0c8');
    playEvent('coin');
  } else {
    playEvent('denied');
  }
}

function doBuy(index) {
  const result = buyUpgrade(state, index);
  if (result === 'bought') playEvent('buy');
  else if (result === 'poor') { toast(state, 'Not enough coins yet — sell some fish', '#ffb08a'); playEvent('denied'); }
  else playEvent('denied');
}

function release() {
  if (state.paused || state.help) return;
  if (state.phase === 'charging') {
    const ev = releaseCast(state);
    if (ev) playEvent(ev);
  }
}

function restartDay() {
  endCast(state);
  state.hour = DAY.startHour + 0.4;
  state.creel = [];
  state.caughtToday = 0;
  state.earnedToday = 0;
  state.phase = 'idle';
  toast(state, `Day ${state.day} restarted — dawn again`, '#ffe9b8');
}

attachInput(canvas, {
  onAim(x) {
    if (state.phase === 'idle' || state.phase === 'charging') state.aimX = x;
  },
  onPress(point) {
    mouseHeld = true;
    press(point);
  },
  onRelease() {
    if (mouseHeld) release();
    mouseHeld = false;
  },
  onKey(code, down) {
    if (code === 'Space') {
      if (down && !spaceHeld) { spaceHeld = true; press(null); }
      if (!down) { spaceHeld = false; release(); }
      return;
    }
    if (!down) return;
    ensureAudio();
    if (code === 'KeyM') {
      state.muted = !state.muted;
      setMuted(state.muted);
      toast(state, state.muted ? 'Sound off' : 'Sound on', '#cfe8f2');
      return;
    }
    if (code === 'KeyP' || (code === 'Escape' && !state.help && state.phase !== 'shop')) {
      if (state.phase !== 'title') state.paused = !state.paused;
      return;
    }
    if (code === 'KeyH') { state.help = !state.help; return; }
    if (state.help) {
      if (code === 'Escape') state.help = false;
      return;
    }
    if (state.paused) return;
    if (code === 'Enter') {
      if (state.phase === 'title' || state.phase === 'dayend' || state.phase === 'caught') press(null);
      return;
    }
    if (code === 'KeyB' || code === 'KeyL') { openShop(); return; }
    if (code === 'Escape' && state.phase === 'shop') { state.phase = 'idle'; return; }
    if (state.phase === 'shop' || state.phase === 'log') {
      if (code === 'KeyS') doSell();
      const digit = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[code];
      if (digit !== undefined) doBuy(digit);
      return;
    }
    if (code === 'Digit1') setSpot(0);
    else if (code === 'Digit2') setSpot(1);
    else if (code === 'Digit3') setSpot(2);
    else if (code === 'ArrowLeft' || code === 'KeyA') {
      state.aimX = Math.max(CAST.minX, state.aimX - 34);
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      state.aimX = Math.min(CAST.maxX, state.aimX + 34);
    } else if (code === 'KeyR' && state.phase !== 'title') {
      restartDay();
    }
  },
});

const CLOCK_PHASES = ['idle', 'charging', 'casting', 'waiting', 'bite', 'reeling'];
let last = performance.now();

function frame(now) {
  const dt = shot ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  if (dt > 0 && !state.paused && !state.help) {
    state.t += dt;
    if (state.toast) state.toast.timer -= dt;
    updateLake(state, dt);
    const events = updateAngling(state, dt, mouseHeld || spaceHeld);
    for (const ev of events) playEvent(ev);
    if (CLOCK_PHASES.includes(state.phase)) {
      const dayOver = advanceClock(state, dt);
      if (dayOver && state.phase === 'idle') {
        finishDay(state);
        playEvent('dayend');
        announce(`Day ${state.daySummary.day} done. Earned ${state.daySummary.earned} coins.`);
      }
      if (state.hour > DAY.endHour) state.hour = DAY.endHour;
    }
    updateAmbient(dt, state.hour);
    if (state.phase !== lastPhase) {
      if (state.phase === 'bite') announce('Bite! Strike now!');
      if (state.phase === 'caught' && state.lastCatch) {
        announce(`Caught a ${state.lastCatch.species.name}, ${state.lastCatch.kg} kilograms, worth ${state.lastCatch.coins} coins.`);
      }
      lastPhase = state.phase;
    }
  }
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawScene(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
