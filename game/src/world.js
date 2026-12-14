// The whole game state and the lake that lives around the fishing:
// ambient fish shadows you can read before casting, ripples, splashes,
// jumping fish, fireflies at dusk, and the day clock.

import { CAST, DAY, SPECIES, SPOTS, VIEW, quotaForDay, timeOfDay } from './config.js';
import { makeRng } from './random.js';

export function createGame(seed) {
  const rng = makeRng(seed);
  const state = {
    rng,
    t: 0,
    phase: 'title', // title idle charging casting waiting bite reeling caught shop log dayend
    prevPhase: 'idle',
    paused: false,
    help: false,
    muted: false,
    day: 1,
    hour: DAY.startHour + 0.4,
    coins: 40,
    lifetimeCoins: 0,
    spot: 0,
    gear: { rod: 0, line: 0, bait: 0, creel: 0 },
    creel: [], // {species, kg, coins}
    log: {}, // speciesId -> {count, bestKg, totalCoins}
    caughtToday: 0,
    earnedToday: 0,
    quota: quotaForDay(1),
    aimX: 760,
    power: 0,
    powerDir: 1,
    bobber: null, // {x, y, vx, vy, landed, dip}
    wait: null, // {timer, nibbles, nextNibble, hookedSpecies}
    biteWindow: 0,
    fight: null, // {species, kg, coins, progress, tension, mood, moodTimer, snapTimer, slackTimer, fishX, fishY, perfect}
    lastCatch: null,
    toast: null, // {text, timer, color}
    shadows: [],
    ripples: [],
    splashes: [],
    jumpers: [],
    fireflies: [],
    message: '',
    shopCursor: 0,
    daySummary: null,
    castCount: 0,
    perfectHooks: 0,
  };
  seedShadows(state);
  for (let i = 0; i < 26; i += 1) {
    state.fireflies.push({ x: rng.range(60, 1240), y: rng.range(300, 520), p: rng.range(0, 6.28), s: rng.range(0.4, 1) });
  }
  return state;
}

/** Ambient fish shadows: what you see is roughly what might bite. */
export function seedShadows(state) {
  state.shadows = [];
  for (let i = 0; i < 9; i += 1) state.shadows.push(newShadow(state, true));
}

function newShadow(state, anywhere) {
  const rng = state.rng;
  const species = rollSpecies(state, true);
  return {
    species,
    x: anywhere ? rng.range(360, 1220) : (rng.chance(0.5) ? 330 : 1250),
    y: rng.range(500, 735),
    dir: rng.chance(0.5) ? 1 : -1,
    speed: rng.range(14, 38),
    size: 26 + species.fight * 22 + rng.range(0, 14),
    phase: rng.range(0, 6.28),
    interest: 0,
  };
}

export function updateLake(state, dt) {
  const rng = state.rng;
  for (const s of state.shadows) {
    s.phase += dt * 3;
    let vx = s.dir * s.speed;
    // A landed bobber draws curious shadows in — reading them is the game.
    if (state.bobber && state.bobber.landed && (state.phase === 'waiting' || state.phase === 'bite')) {
      const dx = state.bobber.x - s.x;
      if (Math.abs(dx) < 300) {
        s.interest = Math.min(1, s.interest + dt * 0.25);
        vx += Math.sign(dx) * 26 * s.interest;
        s.y += (520 + (s.size % 90) - s.y) * dt * 0.15;
      }
    } else {
      s.interest = Math.max(0, s.interest - dt * 0.3);
    }
    s.x += vx * dt;
    s.y += Math.sin(s.phase) * 4 * dt;
    if (s.x < 320) { s.x = 320; s.dir = 1; }
    if (s.x > 1255) { s.x = 1255; s.dir = -1; }
    if (s.y < 478) s.y = 478;
    if (s.y > 748) s.y = 748;
  }
  // Occasionally a shadow leaves and a fresh one drifts in.
  if (rng.chance(dt * 0.05)) {
    const i = rng.int(0, state.shadows.length - 1);
    state.shadows[i] = newShadow(state, false);
  }
  // Ripples and splashes decay.
  for (const r of state.ripples) { r.r += dt * 34; r.a -= dt * 0.55; }
  state.ripples = state.ripples.filter((r) => r.a > 0);
  for (const p of state.splashes) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt;
  }
  state.splashes = state.splashes.filter((p) => p.life > 0 && p.y < VIEW.waterline + 26);
  // Jumping fish for life, more at dawn and dusk.
  const tod = timeOfDay(state.hour);
  if (rng.chance(dt * (tod === 'day' ? 0.05 : 0.16))) {
    state.jumpers.push({
      x: rng.range(430, 1180), t: 0, dur: rng.range(0.75, 1.05),
      h: rng.range(46, 96), dir: rng.chance(0.5) ? 1 : -1,
      species: rollSpecies(state, true),
    });
    addRipple(state, state.jumpers[state.jumpers.length - 1].x, 0.8);
  }
  for (const j of state.jumpers) j.t += dt;
  state.jumpers = state.jumpers.filter((j) => j.t < j.dur);
  for (const f of state.fireflies) {
    f.p += dt * f.s;
    f.x += Math.sin(f.p * 1.7) * 9 * dt;
    f.y += Math.cos(f.p * 2.3) * 6 * dt;
  }
}

export function addRipple(state, x, strength = 1) {
  state.ripples.push({ x, r: 4, a: 0.75 * strength, w: 46 * strength });
}

export function addSplash(state, x, y, count, power = 1) {
  const rng = state.rng;
  for (let i = 0; i < count; i += 1) {
    state.splashes.push({
      x: x + rng.range(-8, 8), y,
      vx: rng.range(-90, 90) * power, vy: rng.range(-260, -70) * power,
      life: rng.range(0.35, 0.8), r: rng.range(1.4, 3.4),
    });
  }
}

/**
 * Roll which species bites. Spot and time of day weight the table; a shadow
 * loitering near the bobber can be the very fish that takes the bait.
 */
export function rollSpecies(state, ambient = false) {
  const rng = state.rng;
  const tod = timeOfDay(state.hour);
  if (!ambient && state.bobber) {
    const near = state.shadows
      .filter((s) => Math.abs(s.x - state.bobber.x) < 120)
      .sort((a, b) => Math.abs(a.x - state.bobber.x) - Math.abs(b.x - state.bobber.x))[0];
    if (near && rng.chance(0.55)) return near.species;
  }
  const rareBoost = SPOTS[state.spot].rareBonus;
  let total = 0;
  const weights = SPECIES.map((sp) => {
    let w = sp.weight;
    if (!sp.spots.includes(state.spot)) w *= 0.06;
    if (!sp.times.includes(tod)) w *= sp.rarity === 'legendary' ? 0.0 : 0.22;
    if (sp.rarity === 'rare' || sp.rarity === 'epic' || sp.rarity === 'legendary') {
      w *= 1 + rareBoost * 1.6;
    }
    total += w;
    return w;
  });
  let roll = rng.next() * total;
  for (let i = 0; i < SPECIES.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollCatch(state, species) {
  const rng = state.rng;
  const [lo, hi] = species.kg;
  // Weight skews small; a perfect hook and good bait skew it back up.
  const skew = Math.pow(rng.next(), 1.35);
  const kg = Math.round((lo + (hi - lo) * skew) * 100) / 100;
  const coins = Math.max(1, Math.round(kg * species.coinsPerKg));
  return { species, kg, coins };
}

export function creelValue(state) {
  return state.creel.reduce((sum, c) => sum + c.coins, 0);
}

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function advanceClock(state, dt) {
  const span = DAY.endHour - DAY.startHour;
  state.hour += (dt / DAY.realSeconds) * span;
  return state.hour >= DAY.endHour;
}

export function toast(state, text, color = '#ffe9b8') {
  state.toast = { text, timer: 2.6, color };
}

export { CAST };
