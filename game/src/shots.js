// Deterministic screenshot staging behind ?shot=cover|play|catch|shop.
// Each scene sets the real state the game itself would reach — a golden-hour
// title with a line in the water, a trout mid-fight with the tension needle
// in the green, a gilt carp counted on its card, and the log-and-shop panel
// showing what the day was worth — then freezes time for the render.

import { SPECIES, VIEW } from './config.js';
import { addRipple, addSplash } from './world.js';

const byId = (id) => SPECIES.find((sp) => sp.id === id);

/** Pre-advance splash droplets so the frozen frame shows them mid-air. */
function settleSplashes(state, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) {
    for (const p of state.splashes) {
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      p.vy += 620 / 60;
      p.life -= 1 / 60;
    }
  }
  state.splashes = state.splashes.filter((p) => p.life > 0);
}

function stockCreel(state) {
  state.creel = [
    { species: byId('perch'), kg: 0.62, coins: 34 },
    { species: byId('trout'), kg: 1.48, coins: 126 },
    { species: byId('minnow'), kg: 0.21, coins: 13 },
    { species: byId('chub'), kg: 1.05, coins: 44 },
    { species: byId('dace'), kg: 0.38, coins: 18 },
    { species: byId('carp'), kg: 2.9, coins: 348 },
    { species: byId('catfish'), kg: 1.9, coins: 133 },
  ];
  state.log = {
    minnow: { count: 9, bestKg: 0.28, totalCoins: 104 },
    perch: { count: 7, bestKg: 0.81, totalCoins: 238 },
    dace: { count: 5, bestKg: 0.52, totalCoins: 118 },
    chub: { count: 4, bestKg: 1.44, totalCoins: 196 },
    trout: { count: 3, bestKg: 1.92, totalCoins: 402 },
    catfish: { count: 2, bestKg: 2.6, totalCoins: 301 },
    carp: { count: 1, bestKg: 2.9, totalCoins: 348 },
    eel: { count: 1, bestKg: 0.74, totalCoins: 141 },
  };
  state.coins = 386;
  state.lifetimeCoins = 1848;
  state.earnedToday = 235;
  state.caughtToday = 7;
  state.day = 3;
  state.quota = 320;
  state.gear = { rod: 1, line: 1, bait: 1, creel: 1 };
}

export function stageShot(name, state) {
  state.t = 12.4;
  stockCreel(state);
  if (name === 'play') {
    state.phase = 'reeling';
    state.hour = 17.6;
    state.spot = 1;
    state.bobber = { x: 812, y: VIEW.waterline, landed: true, dip: 2 };
    const trout = byId('trout');
    state.fight = {
      species: trout, kg: 1.86, coins: 158, progress: 0.58, tension: 58,
      mood: 'run', moodTimer: 1, snapTimer: 0, slackTimer: 0,
      perfectTime: 2.1, fightTime: 6.4, perfect: true,
      fishX: 812, fishY: VIEW.waterline + 34,
    };
    addSplash(state, 812, VIEW.waterline, 52, 1.45);
    addRipple(state, 812, 1.3);
    addRipple(state, 760, 0.8);
    settleSplashes(state, 0.22);
    state.jumpers.push({ x: 972, t: 0.42, dur: 0.9, h: 84, dir: -1, species: byId('perch') });
  } else if (name === 'catch') {
    state.phase = 'caught';
    state.hour = 8.1;
    state.spot = 0;
    state.lastCatch = {
      species: byId('carp'), kg: 3.24, coins: 389,
      isNew: false, isBest: true, perfect: true, count: 2,
    };
    state.creel.push({ species: byId('carp'), kg: 3.24, coins: 389 });
    state.jumpers.push({ x: 1010, t: 0.4, dur: 0.9, h: 58, dir: 1, species: byId('minnow') });
    addRipple(state, 1046, 0.9);
  } else if (name === 'shop') {
    state.phase = 'shop';
    state.hour = 18.4;
    state.spot = 2;
  } else {
    // cover: title over a golden lake, line in the water, fish rising.
    state.phase = 'title';
    state.hour = 18.05;
    state.spot = 0;
    state.aimX = 880;
    state.bobber = { x: 880, y: VIEW.waterline, landed: true, dip: 0.6 };
    addRipple(state, 880, 1.1);
    addRipple(state, 880, 0.7);
    state.jumpers.push({ x: 968, t: 0.44, dur: 0.95, h: 92, dir: -1, species: byId('trout') });
    addSplash(state, 1006, VIEW.waterline, 20, 1);
    addRipple(state, 1006, 1);
    settleSplashes(state, 0.2);
  }
  return state;
}
