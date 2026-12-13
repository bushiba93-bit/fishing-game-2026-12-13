// The lake's twelve species. Zone is where the bobber must land
// (0 shallows by the reeds, 1 open water, 2 the deep drop-off),
// hours are the times of day the species feeds, and every fish
// carries its own colours so the log reads like a field guide.

export const RARITY = [
  { name: 'Common', color: '#b8c7d9', stars: 1 },
  { name: 'Uncommon', color: '#7fd08c', stars: 2 },
  { name: 'Rare', color: '#5fb6e8', stars: 3 },
  { name: 'Epic', color: '#c792ea', stars: 4 },
  { name: 'Legendary', color: '#ffc857', stars: 5 },
];

// hours: [dawn, day, dusk, night] feeding weights.
export const SPECIES = [
  { id: 'minnow', name: 'Pebble Minnow', rarity: 0, zone: 0, kg: [0.05, 0.3], coins: 4, strength: 0.25, hours: [3, 4, 3, 1], body: '#a9b8a4', belly: '#e6ecd9', fin: '#7d9077', pattern: 'plain', blurb: 'First fish of every childhood.' },
  { id: 'perch', name: 'Ember Perch', rarity: 0, zone: 0, kg: [0.2, 0.9], coins: 9, strength: 0.4, hours: [4, 3, 4, 0], body: '#d98a4b', belly: '#f4d9ae', fin: '#a85a2a', pattern: 'stripes', blurb: 'Stripes like cooling coals.' },
  { id: 'bluegill', name: 'Copper Bluegill', rarity: 0, zone: 1, kg: [0.2, 1.1], coins: 11, strength: 0.45, hours: [3, 4, 3, 0], body: '#5f8f7b', belly: '#d9e6c8', fin: '#3c5f4f', pattern: 'spot', blurb: 'Round as a dropped coin.' },
  { id: 'trout', name: 'Rainbow Trout', rarity: 1, zone: 1, kg: [0.4, 2.4], coins: 22, strength: 0.65, hours: [4, 2, 4, 0], body: '#8fb7c9', belly: '#f2e3d5', fin: '#5d8496', pattern: 'rainbow', blurb: 'A river fish that lost its way.' },
  { id: 'bass', name: 'Lantern Bass', rarity: 1, zone: 0, kg: [0.6, 3.2], coins: 28, strength: 0.8, hours: [2, 2, 5, 2], body: '#6d8f57', belly: '#e3e8c8', fin: '#47603a', pattern: 'stripe', blurb: 'Hunts the reed shadows at dusk.' },
  { id: 'catfish', name: 'Mudwhisker', rarity: 1, zone: 2, kg: [0.8, 4.5], coins: 34, strength: 0.95, hours: [1, 1, 3, 5], body: '#6b6f7e', belly: '#c9ccd4', fin: '#454a58', pattern: 'whiskers', blurb: 'All whiskers and patience.' },
  { id: 'pike', name: 'Glass Pike', rarity: 2, zone: 1, kg: [1.0, 5.5], coins: 55, strength: 1.15, hours: [4, 2, 4, 1], body: '#7fae9b', belly: '#e8f0dc', fin: '#4d7a66', pattern: 'spots', blurb: 'A green torpedo with teeth.' },
  { id: 'koi', name: 'Paper Koi', rarity: 2, zone: 0, kg: [0.5, 2.0], coins: 70, strength: 0.7, hours: [3, 3, 3, 1], body: '#f2ede2', belly: '#ffffff', fin: '#e07840', pattern: 'koi', blurb: 'Someone\'s escaped garden jewel.' },
  { id: 'eel', name: 'Storm Eel', rarity: 2, zone: 2, kg: [0.7, 3.8], coins: 78, strength: 1.3, hours: [0, 0, 2, 5], body: '#4a5a8a', belly: '#a8b8d8', fin: '#2e3a5e', pattern: 'plain', blurb: 'It crackles faintly in the net.' },
  { id: 'sturgeon', name: 'Old Sturgeon', rarity: 3, zone: 2, kg: [3.0, 14.0], coins: 150, strength: 1.7, hours: [2, 1, 3, 3], body: '#8a8f96', belly: '#d8dade', fin: '#5a5e66', pattern: 'plates', blurb: 'Older than the pier, probably.' },
  { id: 'moonfish', name: 'Moonfish', rarity: 3, zone: 1, kg: [0.9, 3.0], coins: 190, strength: 1.25, hours: [0, 0, 2, 6], body: '#cfd8ec', belly: '#f4f7ff', fin: '#93a5cc', pattern: 'glow', blurb: 'Only feeds under a risen moon.' },
  { id: 'leviathan', name: 'The Dusk Leviathan', rarity: 4, zone: 2, kg: [8.0, 22.0], coins: 500, strength: 2.3, hours: [0, 0, 6, 3], body: '#3a4a6b', belly: '#8fa3c4', fin: '#22304d', pattern: 'glow', blurb: 'The lake keeps one secret.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worms', price: 0, bite: 1.0, rare: 1.0, note: 'Honest and free.' },
  { id: 'shrimp', name: 'River Shrimp', price: 6, bite: 0.72, rare: 1.5, note: 'Bites come faster, rarer fish notice.' },
  { id: 'glow', name: 'Glow Lure', price: 14, bite: 0.55, rare: 2.3, note: 'Shines in deep and dark water.' },
];

export const RODS = [
  { name: 'Willow Switch', price: 0, reel: 1.0, calm: 1.0, note: 'Bent by hand this morning.' },
  { name: 'Cedar Rod', price: 120, reel: 1.25, calm: 1.3, note: 'Reels faster, tension eases sooner.' },
  { name: 'Carbon Pro', price: 340, reel: 1.55, calm: 1.7, note: 'Built for leviathans.' },
];

export const LINES = [
  { name: 'Twine Line', price: 0, snap: 100, note: 'Snaps if tension maxes out.' },
  { name: 'Braided Line', price: 90, snap: 118, note: 'Forgives a longer surge.' },
  { name: 'Titan Line', price: 260, snap: 140, note: 'Nearly unbreakable.' },
];

export function zoneOf(x01) {
  // x01: 0 at the pier end, 1 at the far drop-off.
  if (x01 < 0.34) return 0;
  if (x01 < 0.72) return 1;
  return 2;
}
export const ZONE_NAMES = ['Reed Shallows', 'Open Water', 'The Drop-Off'];
