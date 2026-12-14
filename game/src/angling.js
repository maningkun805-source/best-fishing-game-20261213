// The fishing itself: aim and charge the cast, watch the bobber through
// nibbles to the bite, strike in the window, then play the fish — hold to
// reel, ease off when it runs, keep the tension needle in the green.

import {
  BAIT_RARE, BAIT_SPEED, CAST, CREEL_CAPACITY, DOCK, LINE_FORGIVE,
  ROD_REEL, ROD_SOFT, SPOTS, TENSION, VIEW,
} from './config.js';
import { addRipple, addSplash, rollCatch, rollSpecies, toast } from './world.js';

export function rodTip(state) {
  const bend = state.phase === 'reeling' && state.fight
    ? state.fight.tension / 100
    : state.phase === 'charging' ? state.power * 0.5 : 0.12;
  return {
    x: DOCK.rodBaseX + 128 - bend * 34,
    y: DOCK.rodBaseY - 96 + bend * 58,
    bend,
  };
}

/** Power that lands the bobber exactly on the aim marker. */
export function sweetPower(state) {
  return (state.aimX - CAST.minX) / (CAST.maxX - CAST.minX);
}

export function beginCharge(state) {
  if (state.phase !== 'idle') return null;
  if (state.creel.length >= CREEL_CAPACITY[state.gear.creel]) {
    toast(state, 'Creel full — press B to sell at the shop', '#ffb08a');
    return 'denied';
  }
  state.phase = 'charging';
  state.power = 0;
  state.powerDir = 1;
  return 'charge';
}

export function releaseCast(state) {
  if (state.phase !== 'charging') return null;
  const tip = rodTip(state);
  const landX = CAST.minX + state.power * (CAST.maxX - CAST.minX);
  const accuracy = 1 - Math.min(1, Math.abs(state.power - sweetPower(state)) * 2.4);
  state.bobber = {
    x: tip.x, y: tip.y, fromX: tip.x, fromY: tip.y,
    landX, t: 0, landed: false, dip: 0, accuracy,
  };
  state.phase = 'casting';
  state.castCount += 1;
  return 'cast';
}

function landBobber(state, events) {
  const b = state.bobber;
  b.x = b.landX;
  b.y = VIEW.waterline;
  b.landed = true;
  addRipple(state, b.x, 1.1);
  addSplash(state, b.x, VIEW.waterline, 10, 0.7);
  events.push('plop');
  const spot = SPOTS[state.spot];
  const speed = spot.biteSpeed * BAIT_SPEED[state.gear.bait] * (0.75 + b.accuracy * 0.55);
  const base = state.rng.range(2.2, 6.5) / speed;
  state.wait = {
    timer: base,
    nibbles: state.rng.int(0, 3),
    nextNibble: base * state.rng.range(0.3, 0.7),
    species: null,
  };
  state.phase = 'waiting';
  if (b.accuracy > 0.92) toast(state, 'Perfect cast — right on the rise', '#b8f0c8');
}

/** Strike: golden during the bite window, a scare during nibbles. */
export function strike(state) {
  if (state.phase === 'bite') {
    const species = state.wait.species;
    const caught = rollCatch(state, species);
    const perfect = state.biteWindow > 0.45;
    if (perfect) state.perfectHooks += 1;
    state.fight = {
      ...caught,
      progress: 0.06,
      tension: 42,
      mood: 'calm',
      moodTimer: state.rng.range(0.9, 1.8),
      snapTimer: 0,
      slackTimer: 0,
      perfectTime: 0,
      fightTime: 0,
      perfect,
      fishX: state.bobber.x,
      fishY: VIEW.waterline + 46,
    };
    state.phase = 'reeling';
    addSplash(state, state.bobber.x, VIEW.waterline, 26, 1.2);
    return perfect ? 'perfectHook' : 'hook';
  }
  if (state.phase === 'waiting') {
    addSplash(state, state.bobber.x, VIEW.waterline, 8, 0.6);
    toast(state, 'Too soon — you scared it off', '#ffb08a');
    endCast(state);
    return 'scare';
  }
  return null;
}

export function endCast(state) {
  state.bobber = null;
  state.wait = null;
  state.fight = null;
  state.phase = 'idle';
}

function landFish(state, events) {
  const f = state.fight;
  const entry = { species: f.species, kg: f.kg, coins: f.coins };
  const isNew = !state.log[f.species.id];
  const isBest = !isNew && f.kg > state.log[f.species.id].bestKg;
  state.creel.push(entry);
  state.caughtToday += 1;
  const rec = state.log[f.species.id] || { count: 0, bestKg: 0, totalCoins: 0 };
  rec.count += 1;
  rec.bestKg = Math.max(rec.bestKg, f.kg);
  rec.totalCoins += f.coins;
  state.log[f.species.id] = rec;
  state.lastCatch = { ...entry, isNew, isBest, perfect: f.perfect, count: rec.count };
  state.fight = null;
  state.bobber = null;
  state.phase = 'caught';
  addSplash(state, 330, VIEW.waterline, 30, 1.1);
  events.push(f.species.rarity === 'legendary' || f.species.rarity === 'epic' ? 'fanfare' : 'catch');
}

export function updateAngling(state, dt, holding) {
  const events = [];
  const rng = state.rng;

  if (state.phase === 'charging') {
    state.power += state.powerDir * (dt / CAST.chargeSeconds);
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  }

  if (state.phase === 'casting' && state.bobber) {
    const b = state.bobber;
    b.t += dt / CAST.flightSeconds;
    const t = Math.min(1, b.t);
    b.x = b.fromX + (b.landX - b.fromX) * t;
    const arc = Math.sin(t * Math.PI) * (150 + state.power * 90);
    b.y = b.fromY + (VIEW.waterline - b.fromY) * t - arc;
    if (b.t >= 1) landBobber(state, events);
  }

  if (state.phase === 'waiting' && state.wait) {
    const w = state.wait;
    w.timer -= dt;
    state.bobber.dip = Math.max(0, state.bobber.dip - dt * 3);
    if (w.nibbles > 0 && w.timer < w.nextNibble) {
      w.nibbles -= 1;
      w.nextNibble = w.timer * rng.range(0.35, 0.75);
      state.bobber.dip = 1;
      addRipple(state, state.bobber.x, 0.55);
      events.push('nibble');
    }
    if (w.timer <= 0) {
      w.species = rollSpecies(state);
      // Good bait tilts the roll toward rarer fish.
      if (rng.chance(BAIT_RARE[state.gear.bait] * 0.22)) {
        const again = rollSpecies(state);
        const rank = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };
        if (rank[again.rarity] > rank[w.species.rarity]) w.species = again;
      }
      state.phase = 'bite';
      state.biteWindow = 0.85;
      state.bobber.dip = 2.4;
      addSplash(state, state.bobber.x, VIEW.waterline, 16, 0.9);
      events.push('bite');
    }
  }

  if (state.phase === 'bite') {
    state.biteWindow -= dt;
    state.bobber.dip = 2.4 + Math.sin(state.t * 26) * 0.5;
    if (rng.chance(dt * 14)) addRipple(state, state.bobber.x + rng.range(-16, 16), 0.5);
    if (state.biteWindow <= 0) {
      toast(state, 'It spat the hook…', '#ffb08a');
      events.push('miss');
      endCast(state);
    }
  }

  if (state.phase === 'reeling' && state.fight) {
    const f = state.fight;
    f.fightTime += dt;
    // The fish cycles moods; a run must be read, not muscled.
    f.moodTimer -= dt;
    if (f.moodTimer <= 0) {
      const roll = rng.next();
      f.mood = roll < 0.42 ? 'run' : roll < 0.68 ? 'shake' : 'calm';
      f.moodTimer = f.mood === 'run' ? rng.range(0.8, 1.5) : rng.range(1.0, 2.1);
      if (f.mood === 'run') events.push('run');
    }
    const strength = f.species.fight * (0.55 + f.kg / Math.max(0.4, f.species.kg[1]));
    const pull = f.mood === 'run' ? 46 : f.mood === 'shake' ? 30 : 15;
    if (holding) {
      const gain = (f.mood === 'run' ? 0.028 : 0.075) * ROD_REEL[state.gear.rod] / (0.7 + strength * 0.55);
      f.progress += gain * dt * 2.2;
      f.tension += (pull * strength + 17) * ROD_SOFT[state.gear.rod] * dt;
      if (rng.chance(dt * 9)) events.push('reelClick');
    } else {
      f.tension -= 58 * dt;
      f.progress -= (f.mood === 'run' ? 0.045 : 0.012) * dt;
    }
    f.tension += Math.sin(state.t * 7.3) * 6 * dt; // living wobble
    f.tension = Math.max(0, Math.min(112, f.tension));
    f.progress = Math.max(0, f.progress);

    const inGreen = f.tension >= TENSION.greenLow && f.tension <= TENSION.greenHigh;
    if (inGreen && holding) {
      f.perfectTime += dt;
      f.progress += 0.016 * dt; // playing it well lands it sooner
    }
    if (f.tension >= TENSION.snapAt) {
      f.snapTimer += dt;
      if (f.snapTimer > LINE_FORGIVE[state.gear.line]) {
        toast(state, `Line snapped! The ${f.species.name} is gone`, '#ff9a8a');
        events.push('snap');
        endCast(state);
        return events;
      }
    } else {
      f.snapTimer = Math.max(0, f.snapTimer - dt * 2);
    }
    if (f.tension <= TENSION.slackAt) {
      f.slackTimer += dt;
      if (f.slackTimer > 2.4) {
        toast(state, 'Too much slack — it shook free', '#ffb08a');
        events.push('miss');
        endCast(state);
        return events;
      }
    } else {
      f.slackTimer = Math.max(0, f.slackTimer - dt * 1.5);
    }
    // Fish position: drawn toward the dock as progress grows, thrashing.
    const targetX = 1180 - f.progress * 830;
    f.fishX += (targetX - f.fishX) * Math.min(1, dt * 2.4);
    f.fishY = VIEW.waterline + 30 + Math.sin(state.t * (f.mood === 'run' ? 11 : 6)) * 13
      + (1 - f.progress) * 44;
    if (rng.chance(dt * (f.mood === 'run' ? 16 : 6))) {
      addSplash(state, f.fishX, VIEW.waterline, 5, 0.8);
      addRipple(state, f.fishX, 0.7);
    }
    if (f.progress >= 1) landFish(state, events);
  }

  return events;
}

export function moodLabel(fight) {
  if (!fight) return '';
  if (fight.mood === 'run') return 'IT RUNS — ease off!';
  if (fight.mood === 'shake') return 'Head-shaking…';
  return 'Steady — reel it in';
}
