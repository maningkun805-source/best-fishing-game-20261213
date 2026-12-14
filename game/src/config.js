// Gloamwater — every tunable number, species, spot, upgrade and colour.
// One lake, one day at a time: cast from the dock, read the water, land fish,
// sell the creel, and buy better gear before the light goes.

export const VIEW = { width: 1280, height: 800, waterline: 428 };
export const DOCK = { deckY: 442, anglerX: 196, rodBaseX: 232, rodBaseY: 352 };
export const CAST = { minX: 400, maxX: 1190, chargeSeconds: 1.15, flightSeconds: 0.85 };
export const DAY = { startHour: 6, endHour: 19.5, realSeconds: 300 };
export const TENSION = { greenLow: 34, greenHigh: 76, snapAt: 100, slackAt: 9 };

export const RARITY = {
  common:    { label: 'Common',    color: '#b8c7c9', stars: 1 },
  uncommon:  { label: 'Uncommon',  color: '#7fd08a', stars: 2 },
  rare:      { label: 'Rare',      color: '#5db7e8', stars: 3 },
  epic:      { label: 'Epic',      color: '#c792ea', stars: 4 },
  legendary: { label: 'Legendary', color: '#ffcf5c', stars: 5 },
};

// Fish of Gloamwater. shape drives the drawing: body length/height ratio, tail
// style, pattern, whiskers, glow. spots/times weight where and when each bites.
export const SPECIES = [
  { id: 'minnow', name: 'Moon Minnow', rarity: 'common', kg: [0.08, 0.3], coinsPerKg: 60,
    fight: 0.25, weight: 22, spots: [0, 1, 2], times: ['dawn', 'day', 'dusk'],
    body: '#aebfd0', belly: '#e8f0f2', fin: '#7e97ad', pattern: 'plain', len: 1.0, tall: 0.34, tail: 'fork',
    blurb: 'A silver flicker that follows the moon down.' },
  { id: 'perch', name: 'Ember Perch', rarity: 'common', kg: [0.2, 0.9], coinsPerKg: 55,
    fight: 0.4, weight: 24, spots: [0, 1], times: ['dawn', 'day'],
    body: '#e8863a', belly: '#f7d9a8', fin: '#b85a24', pattern: 'stripes', len: 1.0, tall: 0.46, tail: 'round',
    blurb: 'Striped like banked coals, bold at first light.' },
  { id: 'dace', name: 'Sedge Dace', rarity: 'common', kg: [0.15, 0.6], coinsPerKg: 48,
    fight: 0.35, weight: 24, spots: [0], times: ['day', 'dusk'],
    body: '#7fa653', belly: '#dfe8bd', fin: '#57763a', pattern: 'plain', len: 1.05, tall: 0.36, tail: 'fork',
    blurb: 'Lives its whole life within a reed\'s shadow.' },
  { id: 'chub', name: 'Copper Chub', rarity: 'common', kg: [0.4, 1.6], coinsPerKg: 42,
    fight: 0.55, weight: 20, spots: [1, 2], times: ['day'],
    body: '#b0763f', belly: '#ecd3ac', fin: '#7d5027', pattern: 'scales', len: 1.0, tall: 0.44, tail: 'round',
    blurb: 'Heavy, honest, and worth its weight in soup.' },
  { id: 'trout', name: 'Velvet Trout', rarity: 'uncommon', kg: [0.5, 2.2], coinsPerKg: 85,
    fight: 0.8, weight: 13, spots: [1, 2], times: ['dawn', 'dusk'],
    body: '#6d5a8e', belly: '#d9c8e8', fin: '#4a3a66', pattern: 'spots', len: 1.15, tall: 0.4, tail: 'fork',
    blurb: 'Dusk-purple, speckled like a moth\'s wing.' },
  { id: 'catfish', name: 'Bramble Catfish', rarity: 'uncommon', kg: [0.8, 3.4], coinsPerKg: 70,
    fight: 0.95, weight: 10, spots: [1], times: ['dusk', 'day'],
    body: '#4c5a52', belly: '#a9b8a4', fin: '#33403a', pattern: 'plain', len: 1.1, tall: 0.42, tail: 'round',
    whiskers: true, blurb: 'Whiskers first, questions later. Bottoms out by the logs.' },
  { id: 'eel', name: 'Glass Eel', rarity: 'rare', kg: [0.3, 1.1], coinsPerKg: 190,
    fight: 0.85, weight: 6, spots: [2, 1], times: ['dusk'],
    body: '#bfe6dd', belly: '#eefaf4', fin: '#8fc4b8', pattern: 'plain', len: 1.7, tall: 0.2, tail: 'ribbon',
    glass: true, blurb: 'You can watch its heart beat. The market pays for that.' },
  { id: 'carp', name: 'Gilt Carp', rarity: 'rare', kg: [1.2, 4.5], coinsPerKg: 120,
    fight: 1.05, weight: 6, spots: [0, 2], times: ['dawn', 'day'],
    body: '#e3ac2e', belly: '#f9e3a1', fin: '#b57f16', pattern: 'scales', len: 1.05, tall: 0.5, tail: 'round',
    blurb: 'Old money, swimming. Handle with both hands.' },
  { id: 'pike', name: 'Storm Pike', rarity: 'epic', kg: [1.8, 6.0], coinsPerKg: 150,
    fight: 1.45, weight: 3.2, spots: [1, 2], times: ['dawn', 'dusk'],
    body: '#3f6d6a', belly: '#cfe0d2', fin: '#2a4a48', pattern: 'spots', len: 1.45, tall: 0.32, tail: 'fork',
    teeth: true, blurb: 'A green thunderclap with teeth. Give it line when it runs.' },
  { id: 'lantern', name: 'Old Lanternfish', rarity: 'legendary', kg: [2.5, 5.5], coinsPerKg: 320,
    fight: 1.6, weight: 1.1, spots: [2], times: ['dusk'],
    body: '#2c3e63', belly: '#8fa8cf', fin: '#1c2a47', pattern: 'glowspots', len: 1.1, tall: 0.48, tail: 'round',
    glow: true, blurb: 'Carries its own light into the deep hole. One per lake, they say.' },
  { id: 'boot', name: 'Left Boot, Waterlogged', rarity: 'common', kg: [0.7, 0.7], coinsPerKg: 2,
    fight: 0.15, weight: 3, spots: [0, 1, 2], times: ['dawn', 'day', 'dusk'],
    body: '#6b5138', belly: '#6b5138', fin: '#543e2a', pattern: 'boot', len: 1.0, tall: 0.5, tail: 'round',
    blurb: 'Size nine. The lake keeps the other one.' },
];

export const SPOTS = [
  { name: 'Reed Shallows', key: '1', note: 'Small fish, quick bites, dawn feeders.',
    biteSpeed: 1.25, rareBonus: 0, tint: 'rgba(120,180,120,0.10)' },
  { name: 'Sunken Logs', key: '2', note: 'Catfish and trout haunt the timber.',
    biteSpeed: 1.0, rareBonus: 0.35, tint: 'rgba(90,120,90,0.12)' },
  { name: 'The Deep Hole', key: '3', note: 'Dark water. Big shadows. Patience pays.',
    biteSpeed: 0.72, rareBonus: 1.0, tint: 'rgba(20,40,90,0.22)' },
];

export const UPGRADES = [
  { id: 'rod', name: 'Rod', tiers: [
    { name: 'Hazel Wand', price: 0, note: 'reels slow, bends honest' },
    { name: 'Ashwood Rod', price: 120, note: '+35% reel speed' },
    { name: 'Mooncarbon Rod', price: 340, note: '+80% reel, softer tension' },
  ] },
  { id: 'line', name: 'Line', tiers: [
    { name: 'Hemp Line', price: 0, note: 'snaps if you bully it' },
    { name: 'Braided Silk', price: 90, note: 'forgives a hot tension spike' },
    { name: 'Starwire', price: 260, note: 'nearly unbreakable' },
  ] },
  { id: 'bait', name: 'Bait', tiers: [
    { name: 'Garden Worms', price: 0, note: 'the classics' },
    { name: 'Glow Grubs', price: 100, note: 'bites come faster' },
    { name: 'Star-Anise Paste', price: 300, note: 'rare fish come looking' },
  ] },
  { id: 'creel', name: 'Creel', tiers: [
    { name: 'Small Creel', price: 0, note: 'holds 8 fish' },
    { name: 'Wide Creel', price: 80, note: 'holds 14 fish' },
    { name: 'Market Hamper', price: 220, note: 'holds 24 fish' },
  ] },
];

export const CREEL_CAPACITY = [8, 14, 24];
export const ROD_REEL = [1, 1.35, 1.8];
export const ROD_SOFT = [1, 0.92, 0.8];
export const LINE_FORGIVE = [0.55, 1.1, 2.0]; // seconds at max tension before a snap
export const BAIT_SPEED = [1, 1.45, 1.7];
export const BAIT_RARE = [0, 0.25, 0.8];

export function quotaForDay(day) {
  return 110 + (day - 1) * 80;
}

export function timeOfDay(hour) {
  if (hour < 8.5) return 'dawn';
  if (hour > 17) return 'dusk';
  return 'day';
}
