// state.js — one angler's season: coins, gear, creel, collection log and
// the clock that turns a cast into a day.

import { SPECIES, SPOTS } from './species.js';

export const GEAR = {
  rod: {
    name: 'Rod', tiers: ['Bamboo Rod', 'Cedar Rod', 'Carbon Rod', 'Master Rod'],
    prices: [0, 90, 260, 620],
    blurb: ['A bent stick and hope.', 'Casts farther, reels faster.',
      'Feather-light, stubborn-strong.', 'The lake respects this rod.'],
  },
  line: {
    name: 'Line', tiers: ['Twine Line', 'Braided Line', 'Silk Line', 'Dragon Line'],
    prices: [0, 75, 220, 520],
    blurb: ['Snaps if you look at it.', 'Holds a real fight.',
      'Thin as spider thread, twice as sure.', 'Old Whisker fears this line.'],
  },
  bait: {
    name: 'Bait', tiers: ['Bread Crust', 'Worms', 'Glow Lure', 'Moon Moth'],
    prices: [0, 65, 200, 480],
    blurb: ['The bluegill approve.', 'Everything bites sooner.',
      'Rare fish come to look.', 'Legends rise for this.'],
  },
};

export function newSeason(seed) {
  return {
    seed,
    day: 1,
    // Clock: 0 = 05:00 dawn, 1 = midnight. A cast or a catch moves it on.
    clock: 0.02,
    coins: 25,
    gear: { rod: 0, line: 0, bait: 0 },
    spot: 1,
    creel: [],          // today's catches, sold at day's end
    log: {},            // speciesId -> { count, bestKg }
    totalCaught: 0,
    totalEarned: 0,
    bestCatch: null,
    weather: 'calm',    // calm | rain | breeze
  };
}

export function phaseOf(clock) {
  if (clock < 0.18) return 'dawn';
  if (clock < 0.62) return 'day';
  if (clock < 0.82) return 'dusk';
  return 'night';
}

export function clockLabel(clock) {
  const minutes = 5 * 60 + clock * 19 * 60; // 05:00 .. 24:00
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function spotOf(state) {
  return SPOTS[state.spot];
}

// Derived numbers the fight and the cast read from the gear tiers.
export function gearStats(state) {
  const { rod, line, bait } = state.gear;
  return {
    castReach: 0.72 + rod * 0.12,        // fraction of the lake you can reach
    reelSpeed: 3.8 + rod * 1.1,          // metres of line per second, reeling
    tensionCap: 100 + line * 22,         // line strength before it snaps
    biteSpeed: 1 + bait * 0.35,          // how soon fish find the bait
    baitTier: bait,
  };
}

export function recordCatch(state, caught) {
  state.creel.push(caught);
  state.totalCaught++;
  const entry = state.log[caught.species.id] || { count: 0, bestKg: 0 };
  const isNew = entry.count === 0;
  const isBest = caught.kg > entry.bestKg;
  entry.count++;
  entry.bestKg = Math.max(entry.bestKg, caught.kg);
  state.log[caught.species.id] = entry;
  if (!state.bestCatch || caught.value > state.bestCatch.value) {
    state.bestCatch = caught;
  }
  return { isNew, isBest };
}

export function creelValue(state) {
  return state.creel.reduce((sum, c) => sum + c.value, 0);
}

// End the day: sell the creel, wake at dawn with new weather.
export function endDay(state, rng) {
  const earned = creelValue(state);
  state.coins += earned;
  state.totalEarned += earned;
  const sold = state.creel.length;
  state.creel = [];
  state.day++;
  state.clock = 0.02;
  state.weather = rng.weighted([['calm', 55], ['breeze', 30], ['rain', 15]]);
  return { earned, sold };
}

export function buyGear(state, kind) {
  const gear = GEAR[kind];
  const tier = state.gear[kind];
  if (tier >= gear.tiers.length - 1) return { ok: false, why: 'Already the best.' };
  const price = gear.prices[tier + 1];
  if (state.coins < price) return { ok: false, why: 'Not enough coins.' };
  state.coins -= price;
  state.gear[kind]++;
  return { ok: true, price, tier: state.gear[kind] };
}

export function logProgress(state) {
  const found = SPECIES.filter((sp) => state.log[sp.id]).length;
  return { found, total: SPECIES.length };
}
