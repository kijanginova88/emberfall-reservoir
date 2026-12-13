// Emberfall Reservoir: species, coves, gear and quests.
// Every name, colour and price here is original to this game.

export const DAY_SECONDS = 360;
export const GOAL_SHELLS = 220;

export const PHASES = [
  { name: 'Dawn', until: 60, sky: ['#2e3a67', '#e88ca0', '#ffd9a0'], water: ['#274b6d', '#12283f'], sun: 0.12 },
  { name: 'Morning', until: 140, sky: ['#7ec8e3', '#cdeffd', '#fff3c4'], water: ['#2e7fa8', '#14425e'], sun: 0.38 },
  { name: 'Afternoon', until: 220, sky: ['#5db9e8', '#bfe9f7', '#ffe9b0'], water: ['#2a8ab0', '#124a66'], sun: 0.62 },
  { name: 'Dusk', until: 300, sky: ['#3b2d5e', '#c65d7b', '#ffb26b'], water: ['#3a4a7a', '#16233f'], sun: 0.86 },
  { name: 'Night', until: 360, sky: ['#0b1026', '#1d2a4a', '#35507a'], water: ['#16283f', '#081426'], sun: 1.05 },
];

// depth: 0 shallow, 1 mid, 2 deep. fight 1..10. value is shells per kg.
export const SPECIES = [
  { id: 'glass-darter', name: 'Glass Darter', epithet: 'the see-through sprinter', colors: ['#bfeef2', '#eafcff', '#7fd4e0'], pattern: 'plain', shape: 'long', kg: [0.1, 0.5], value: 8, fight: 1, rarity: 'common', spots: [0, 1], depth: 0, times: ['Dawn', 'Morning', 'Afternoon'] },
  { id: 'ember-perch', name: 'Ember Perch', epithet: 'warm as a banked coal', colors: ['#e8763a', '#ffd9a8', '#b34a24'], pattern: 'stripes', shape: 'deep', kg: [0.3, 1.4], value: 9, fight: 3, rarity: 'common', spots: [0], depth: 0, times: ['Morning', 'Afternoon', 'Dusk'] },
  { id: 'copper-bream', name: 'Copper Bream', epithet: 'a coin that learned to swim', colors: ['#c98a4b', '#f2d5a0', '#8f5a2b'], pattern: 'scales', shape: 'round', kg: [0.4, 1.8], value: 8, fight: 2, rarity: 'common', spots: [0, 1], depth: 1, times: ['Morning', 'Afternoon'] },
  { id: 'sunspot-trout', name: 'Sunspot Trout', epithet: 'freckled by the afternoon', colors: ['#7fb069', '#f4e9c8', '#e8763a'], pattern: 'spots', shape: 'long', kg: [0.5, 2.4], value: 13, fight: 5, rarity: 'uncommon', spots: [1], depth: 0, times: ['Dawn', 'Morning'] },
  { id: 'reed-pike', name: 'Reed Pike', epithet: 'an ambush with teeth', colors: ['#4a7c59', '#d8e6b8', '#2f5238'], pattern: 'spots', shape: 'long', kg: [0.8, 4.2], value: 12, fight: 6, rarity: 'uncommon', spots: [1], depth: 1, times: ['Dawn', 'Dusk'] },
  { id: 'amber-carp', name: 'Amber Carp', epithet: 'slow, golden, unbothered', colors: ['#e0a83c', '#fbe3ae', '#b57a24'], pattern: 'scales', shape: 'round', kg: [1.0, 5.0], value: 10, fight: 4, rarity: 'uncommon', spots: [0, 1], depth: 2, times: ['Afternoon', 'Dusk'] },
  { id: 'prism-tetra', name: 'Prism Tetra', epithet: 'a shard of broken rainbow', colors: ['#7b6fd6', '#a8f0e0', '#e86aa8'], pattern: 'glow', shape: 'deep', kg: [0.1, 0.4], value: 48, fight: 2, rarity: 'rare', spots: [1], depth: 0, times: ['Dusk', 'Night'] },
  { id: 'dusk-catfish', name: 'Dusk Catfish', epithet: 'whiskers first, questions later', colors: ['#5a5f8a', '#c9cbe0', '#3a3e5e'], pattern: 'plain', shape: 'long', kg: [1.2, 6.5], value: 11, fight: 7, rarity: 'uncommon', spots: [2], depth: 2, times: ['Dusk', 'Night'] },
  { id: 'bell-eel', name: 'Bell Eel', epithet: 'it hums when the deep bell tolls', colors: ['#3f8a7a', '#b8e6d5', '#256354'], pattern: 'bands', shape: 'eel', kg: [0.6, 3.2], value: 18, fight: 8, rarity: 'rare', spots: [2], depth: 2, times: ['Night', 'Dusk'] },
  { id: 'mist-salmon', name: 'Mist Salmon', epithet: 'runs uphill through the fog', colors: ['#9db8c9', '#f2d7da', '#5f7f96'], pattern: 'spots', shape: 'long', kg: [1.5, 7.0], value: 16, fight: 8, rarity: 'rare', spots: [2, 1], depth: 1, times: ['Dawn'] },
  { id: 'obsidian-sturgeon', name: 'Obsidian Sturgeon', epithet: 'older than the dam itself', colors: ['#33333f', '#8a8a9e', '#1c1c24'], pattern: 'bands', shape: 'long', kg: [3.0, 11.0], value: 19, fight: 9, rarity: 'rare', spots: [2], depth: 2, times: ['Night', 'Dawn'] },
  { id: 'reservoir-leviathan', name: 'Reservoir Leviathan', epithet: 'the day you tell about for years', colors: ['#6a3fa0', '#e8c8ff', '#3f2566'], pattern: 'glow', shape: 'deep', kg: [6.0, 14.0], value: 28, fight: 10, rarity: 'legendary', spots: [2], depth: 2, times: ['Night', 'Dusk'] },
];

export const SPOTS = [
  { name: 'Ember Shallows', note: 'Warm water, willing perch', depthBias: 0 },
  { name: 'Reed Mirror', note: 'Still surface, hidden pike', depthBias: 1 },
  { name: 'Deep Bell', note: 'Cold, dark, heavy fish', depthBias: 2 },
];

export const GEAR = [
  { id: 'line', name: 'Braided Line', price: 60, note: 'Tension forgives you longer' },
  { id: 'lure', name: 'Glass Lure', price: 80, note: 'Rarer fish, quicker bites' },
  { id: 'rod', name: 'Long Cast Rod', price: 70, note: 'Reach the far, deep water' },
  { id: 'bait', name: 'Scent Bait ×3', price: 15, note: 'Next 3 casts smell irresistible' },
];

export const QUESTS = [
  { id: 'species', name: 'Three of a kind day', note: 'Log 3 different species', target: 3, reward: 25 },
  { id: 'heavy', name: 'Heavy hands', note: 'Land a fish over 4 kg', target: 4, reward: 35 },
  { id: 'creel', name: 'Full creel', note: 'Catch 8 fish in the day', target: 8, reward: 30 },
  { id: 'rare', name: 'Something shining', note: 'Land a rare or legendary fish', target: 1, reward: 45 },
];

export function phaseAt(elapsed) {
  for (const p of PHASES) if (elapsed < p.until) return p;
  return PHASES[PHASES.length - 1];
}
