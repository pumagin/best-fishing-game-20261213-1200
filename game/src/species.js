// species.js — the twelve fish of Stillwater Lake: where they live, when they
// feed, how hard they fight and what the market pays for them.

// depth: 0 shallows, 1 mid-water, 2 deep channel.
// times: which parts of the day the species feeds in (dawn, day, dusk, night).
// fight: 1 gentle .. 10 legendary. value: coins per kilogram.
export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill', depth: 0, times: ['dawn', 'day', 'dusk'], fight: 1, value: 2,
    kg: [0.1, 0.6], rarity: 1, body: '#5b8f7a', belly: '#d9e6c8', fin: '#3c6b58', pattern: 'bars',
    note: 'Bold little panfish that guards the reeds.' },
  { id: 'perch', name: 'Yellow Perch', depth: 0, times: ['dawn', 'day'], fight: 2, value: 3,
    kg: [0.2, 0.9], rarity: 1, body: '#c9a83c', belly: '#f2e3ae', fin: '#b85c38', pattern: 'bars',
    note: 'Striped hunter of the morning shallows.' },
  { id: 'carp', name: 'Mirror Carp', depth: 1, times: ['day', 'dusk'], fight: 3, value: 3,
    kg: [0.8, 4.5], rarity: 1, body: '#a8874f', belly: '#e8d9b0', fin: '#7d6234', pattern: 'scales',
    note: 'Slow, heavy, and stubborn as a sunken log.' },
  { id: 'trout', name: 'Rainbow Trout', depth: 1, times: ['dawn', 'dusk'], fight: 4, value: 6,
    kg: [0.4, 2.2], rarity: 2, body: '#7fa3a1', belly: '#f4e8d8', fin: '#c96f7a', pattern: 'spots',
    note: 'Leaps at first and last light.' },
  { id: 'bass', name: 'Largemouth Bass', depth: 1, times: ['day', 'dusk'], fight: 5, value: 7,
    kg: [0.6, 3.8], rarity: 2, body: '#5f7d4a', belly: '#e3e8c4', fin: '#425c33', pattern: 'stripe',
    note: 'Ambushes from the lily pads, all mouth.' },
  { id: 'pike', name: 'Northern Pike', depth: 1, times: ['dawn', 'day'], fight: 6, value: 8,
    kg: [1.0, 6.0], rarity: 3, body: '#6b7f52', belly: '#e8e4c0', fin: '#8a5a3a', pattern: 'spots',
    note: 'A green torpedo with teeth like needles.' },
  { id: 'catfish', name: 'Channel Catfish', depth: 2, times: ['dusk', 'night'], fight: 6, value: 6,
    kg: [1.2, 7.5], rarity: 2, body: '#5a6672', belly: '#cfd6d4', fin: '#3e4850', pattern: 'plain',
    note: 'Whiskers tasting the dark bottom.' },
  { id: 'salmon', name: 'King Salmon', depth: 2, times: ['dawn', 'day'], fight: 8, value: 14,
    kg: [2.5, 11.0], rarity: 4, body: '#8a9aa8', belly: '#f0e2dc', fin: '#5a6a78', pattern: 'spots',
    note: 'Runs the deep channel like it owns the river.' },
  { id: 'koi', name: 'Golden Koi', depth: 0, times: ['day'], fight: 4, value: 26,
    kg: [0.5, 1.8], rarity: 4, body: '#e0a83c', belly: '#f8ecd0', fin: '#f4f0e0', pattern: 'patches',
    note: 'A coin that learned to swim. Collectors pay well.' },
  { id: 'moonfish', name: 'Moonfish', depth: 1, times: ['night'], fight: 5, value: 18,
    kg: [0.3, 1.4], rarity: 4, body: '#b8c4dc', belly: '#f4f6fc', fin: '#7a8ab0', pattern: 'glow',
    note: 'Only rises when the moon is on the water.' },
  { id: 'eel', name: 'Ember Eel', depth: 2, times: ['dusk', 'night'], fight: 7, value: 16,
    kg: [0.8, 3.2], rarity: 4, body: '#4a3a4a', belly: '#c96a4a', fin: '#2e2430', pattern: 'glow',
    note: 'Coals along its flank, smoke in its wake.' },
  { id: 'whisker', name: 'Old Whisker', depth: 2, times: ['night'], fight: 10, value: 55,
    kg: [9.0, 18.0], rarity: 5, body: '#46525e', belly: '#d8dcd2', fin: '#2e3840', pattern: 'plain',
    note: 'The lake legend. One angler in a hundred meets him.' },
];

export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', depth: 0,
    blurb: 'Warm shallows, bold small fish, the odd flash of gold.' },
  { id: 'pier', name: 'Lily Pier', depth: 1,
    blurb: 'Mid-water ambush country: bass, trout and pike.' },
  { id: 'channel', name: 'Deep Channel', depth: 2,
    blurb: 'Cold and dark. Big fish, bigger stories.' },
];

export const DAY_PHASES = ['dawn', 'day', 'dusk', 'night'];

// How likely each species is to take the bait at this spot and hour.
// baitTier lifts the rare end of the table.
export function biteWeights(spotDepth, phase, baitTier) {
  const pairs = [];
  for (const sp of SPECIES) {
    let w = 100 / (sp.rarity * sp.rarity);
    const depthGap = Math.abs(sp.depth - spotDepth);
    w *= depthGap === 0 ? 1 : depthGap === 1 ? 0.22 : 0.04;
    if (!sp.times.includes(phase)) w *= 0.06;
    if (sp.rarity >= 4) w *= 1 + baitTier * 0.9;
    pairs.push([sp, w]);
  }
  return pairs;
}

// Roll one hooked fish: species from the table, weight skewed small with a
// long tail toward the trophy end.
export function rollCatch(rng, spotDepth, phase, baitTier) {
  const sp = rng.weighted(biteWeights(spotDepth, phase, baitTier));
  const t = Math.pow(rng.next(), 1.6);
  const kg = sp.kg[0] + t * (sp.kg[1] - sp.kg[0]);
  const trophy = t > 0.92;
  const value = Math.max(1, Math.round(kg * sp.value * (trophy ? 1.6 : 1)));
  return { species: sp, kg: Math.round(kg * 100) / 100, value, trophy };
}

export function rarityStars(rarity) {
  return '★'.repeat(rarity) + '☆'.repeat(5 - rarity);
}
