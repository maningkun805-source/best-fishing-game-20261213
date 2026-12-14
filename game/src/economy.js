// Money side of the day: selling the creel, buying gear, the catch log,
// the market quota, and rolling over into tomorrow.

import { DAY, SPECIES, UPGRADES, quotaForDay } from './config.js';
import { creelValue, seedShadows, toast } from './world.js';

export function sellCreel(state) {
  const value = creelValue(state);
  if (value <= 0) return 0;
  state.coins += value;
  state.lifetimeCoins += value;
  state.earnedToday += value;
  state.creel = [];
  return value;
}

export function buyUpgrade(state, index) {
  const up = UPGRADES[index];
  const tier = state.gear[up.id];
  if (tier >= up.tiers.length - 1) return 'maxed';
  const price = up.tiers[tier + 1].price;
  if (state.coins < price) return 'poor';
  state.coins -= price;
  state.gear[up.id] = tier + 1;
  toast(state, `${up.tiers[tier + 1].name} — yours`, '#b8f0c8');
  return 'bought';
}

/** Rows for the log panel: every species, caught or still a rumour. */
export function logRows(state) {
  return SPECIES.map((sp) => {
    const rec = state.log[sp.id];
    return {
      species: sp,
      count: rec ? rec.count : 0,
      bestKg: rec ? rec.bestKg : 0,
      totalCoins: rec ? rec.totalCoins : 0,
    };
  });
}

export function speciesSeen(state) {
  return Object.keys(state.log).length;
}

/** Dusk: sell everything, judge the quota, summarise the day's worth. */
export function finishDay(state) {
  const sold = sellCreel(state);
  const metQuota = state.earnedToday >= state.quota;
  const bonus = metQuota ? Math.round(state.quota * 0.25) : 0;
  if (bonus > 0) {
    state.coins += bonus;
    state.lifetimeCoins += bonus;
  }
  state.daySummary = {
    day: state.day,
    caught: state.caughtToday,
    earned: state.earnedToday,
    soldAtDusk: sold,
    quota: state.quota,
    metQuota,
    bonus,
    coins: state.coins,
    speciesSeen: speciesSeen(state),
  };
  state.phase = 'dayend';
  return state.daySummary;
}

export function startNextDay(state) {
  state.day += 1;
  state.hour = DAY.startHour + 0.4;
  state.caughtToday = 0;
  state.earnedToday = 0;
  state.quota = quotaForDay(state.day);
  state.bobber = null;
  state.wait = null;
  state.fight = null;
  state.daySummary = null;
  seedShadows(state);
  state.phase = 'idle';
  toast(state, `Day ${state.day} — market wants ${state.quota} coins of fish`, '#ffe9b8');
}
