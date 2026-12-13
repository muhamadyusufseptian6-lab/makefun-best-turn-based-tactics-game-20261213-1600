// The Ninth Bell of Veskar — 5 missions, 6 classes, 5 terrains, 12 abilities, 1 tolling bell.
// Every third round the bell tolls: units standing with an ally mend 3 HP ("harmony"),
// units standing alone take 2 ("discord"). Formation is a weapon; isolation is a wound.
export const TITLE = 'THE NINTH BELL OF VESKAR';
export const PITCH = '5 missions · 6 classes · 5 terrains · 12 abilities · 1 tolling bell';
export const COLS = 12, ROWS = 9, TILE = 64;
export const BOARD_X = 16, BOARD_Y = 70;
export const TOLL_EVERY = 3, HARMONY_HEAL = 3, DISCORD_HURT = 2;

// Terrain: move cost to enter, defense bonus, evade bonus. Infinity cost = impassable.
export const TERRAIN = {
  '.': { name: 'Ashen Plain', cost: 1, def: 0, evade: 0, base: '#8a7a5c', dark: '#77684e' },
  F: { name: 'Cinderwood', cost: 2, def: 2, evade: 15, base: '#5d6b45', dark: '#4c5838' },
  H: { name: 'Bell Hill', cost: 2, def: 1, evade: 10, base: '#9a865f', dark: '#85714e', high: true },
  M: { name: 'Sunken Marsh', cost: 3, def: -1, evade: 0, base: '#5f7263', dark: '#4d5f52' },
  T: { name: 'Bell Fort', cost: 1, def: 3, evade: 10, base: '#7d7468', dark: '#665e53', heal: 2 },
  B: { name: 'Bell Tile', cost: 1, def: 2, evade: 10, base: '#8d7a52', dark: '#756343', heal: 2 },
  W: { name: 'Black Water', cost: Infinity, def: 0, evade: 0, base: '#33505e', dark: '#28424e' },
  '#': { name: 'Ruined Wall', cost: Infinity, def: 0, evade: 0, base: '#6b6259', dark: '#574f47' },
};

// Six classes, each with one signature ability (3-round cooldown) and one passive.
// rng is [min, max] Manhattan range. mag attacks ignore half of defense.
export const CLASSES = {
  warden: {
    name: 'Warden', glyph: 'W', hp: 30, move: 4, atk: 11, def: 6, skl: 7, spd: 5, rng: [1, 1],
    cloak: '#3f6fb5', trim: '#d9b45b', skin: '#e8b48c', hair: '#5a3a22',
    ability: 'Bulwark', abilityText: 'Self + adjacent allies gain +4 DEF for a round.',
    passive: 'Aegis Bond', passiveText: 'Adjacent allies take 2 less damage.',
    blurb: 'The wall that walks. Holds the line so the bell can ring.',
  },
  lancer: {
    name: 'Lancer', glyph: 'L', hp: 24, move: 6, atk: 12, def: 4, skl: 8, spd: 8, rng: [1, 1],
    cloak: '#b5503c', trim: '#f0d9a8', skin: '#c98a5e', hair: '#2c1c12',
    ability: 'Piercing Thrust', abilityText: 'Strike a foe and the one behind it; ignores terrain DEF.',
    passive: 'Momentum', passiveText: '+1 damage per tile moved this turn (max +4).',
    blurb: 'Charges first, apologises never. Distance is ammunition.',
  },
  arcanist: {
    name: 'Arcanist', glyph: 'A', hp: 19, move: 4, atk: 13, def: 2, skl: 9, spd: 6, rng: [2, 3], mag: true,
    cloak: '#6b4fa1', trim: '#e8a13c', skin: '#f0c8a0', hair: '#d8d3c8',
    ability: 'Ember Nova', abilityText: 'A cross of fire at range 2–3: 9 magic damage to every foe in it.',
    passive: 'Kindled', passiveText: 'Magic ignores half of the target DEF.',
    blurb: 'Reads the ash like a letter. Answers with fire.',
  },
  ranger: {
    name: 'Ranger', glyph: 'R', hp: 21, move: 5, atk: 11, def: 3, skl: 10, spd: 9, rng: [2, 4],
    cloak: '#4a7a4f', trim: '#c9b458', skin: '#a06a42', hair: '#1e140c',
    ability: 'Pinning Shot', abilityText: 'A shot that deals 60% damage and roots the foe (MOVE 0) for a round.',
    passive: 'High Ground', passiveText: 'From a hill: +1 range, +3 damage, +15 hit.',
    blurb: 'Counts heartbeats through a bowstring. Never misses twice.',
  },
  mender: {
    name: 'Mender', glyph: 'M', hp: 20, move: 5, atk: 8, def: 3, skl: 8, spd: 7, rng: [1, 2], mag: true,
    cloak: '#e3dcc8', trim: '#b5503c', skin: '#8a5a3a', hair: '#3a2a1a',
    ability: 'Renewal', abilityText: 'Restore 13 HP to an ally (or self) at range 0–2 and cleanse statuses.',
    passive: 'Gentle Hands', passiveText: 'Adjacent allies heal 2 HP at the start of your phase.',
    blurb: 'Sews people the way others sew banners. Keeps the company whole.',
  },
  shade: {
    name: 'Shade', glyph: 'S', hp: 20, move: 6, atk: 11, def: 3, skl: 10, spd: 11, rng: [1, 1],
    cloak: '#33383f', trim: '#9fd8d0', skin: '#d9a878', hair: '#101216',
    ability: 'Vanish', abilityText: 'Become untouchable: +45 evade for a round, next strike +6 damage.',
    passive: 'Backstab', passiveText: '+5 damage when an ally stands on the foe\u2019s far side.',
    blurb: 'Was standing behind you the whole conversation.',
  },
};

// The hollow host: five enemy kinds, mirroring the company\u2019s answers with worse manners.
export const FOES = {
  husk: {
    name: 'Husk', glyph: 'h', hp: 20, move: 4, atk: 10, def: 3, skl: 6, spd: 5, rng: [1, 1],
    cloak: '#5c5648', trim: '#8d8574', skin: '#b8b0a0', hair: '#3a362e',
    ability: '—', abilityText: '', passive: 'Hollow', passiveText: 'Feels nothing. Including fear.',
    blurb: 'A bell-ringer who rang once too often.',
  },
  stinger: {
    name: 'Stinger', glyph: 's', hp: 16, move: 6, atk: 9, def: 2, skl: 9, spd: 11, rng: [1, 1],
    cloak: '#7a5a2e', trim: '#e8c33c', skin: '#c9b088', hair: '#241a0c',
    ability: '—', abilityText: '', passive: 'Twin Sting', passiveText: 'Fast enough to strike twice.',
    blurb: 'All elbows and appetite.',
  },
  spitter: {
    name: 'Spitter', glyph: 'p', hp: 17, move: 4, atk: 10, def: 2, skl: 8, spd: 6, rng: [2, 3],
    cloak: '#4f6b4a', trim: '#b5d66b', skin: '#a8b890', hair: '#2a331f',
    ability: '—', abilityText: '', passive: 'Acid Spit', passiveText: 'Lobs ruin from behind the line.',
    blurb: 'Its manners are the least of it.',
  },
  hexer: {
    name: 'Hexer', glyph: 'x', hp: 18, move: 4, atk: 11, def: 2, skl: 9, spd: 7, rng: [2, 3], mag: true,
    cloak: '#4a2e4f', trim: '#c86bd8', skin: '#c8a8b8', hair: '#1c1020',
    ability: 'Sunder Curse', abilityText: 'A foe loses 3 DEF for two rounds.',
    passive: 'Kindled', passiveText: 'Magic ignores half of the target DEF.',
    blurb: 'Pronounces your name backwards. It works.',
  },
  brute: {
    name: 'Brute', glyph: 'B', hp: 38, move: 4, atk: 14, def: 5, skl: 7, spd: 4, rng: [1, 1],
    cloak: '#6e3a2e', trim: '#d88a4a', skin: '#b08868', hair: '#1a0f08',
    ability: 'Bell Slam', abilityText: 'Slam the ground: 7 damage to every adjacent foe.',
    passive: 'Immovable', passiveText: 'Cannot be pinned. Barely notices weather.',
    blurb: 'Wears a church door as a shield. It fits.',
  },
};

export const COMPANY = [
  { cls: 'warden', name: 'Sera Vane' },
  { cls: 'lancer', name: 'Tomas Rook' },
  { cls: 'arcanist', name: 'Ilya Ember' },
  { cls: 'ranger', name: 'Wren Hallow' },
  { cls: 'mender', name: 'Mother Ansel' },
  { cls: 'shade', name: 'Pell Quick' },
];

export const FOE_NAMES = [
  'Old Toll', 'Marrow', 'Sister Clang', 'Pewter', 'Grudge', 'Vesper', 'Crackle', 'Mother Mute',
  'Half-Past', 'Dregs', 'Chime Thief', 'Soot', 'The Sexton', 'Rattle', 'Pale Hour', 'Knell',
];

export const gradeFor = (turns, fallen, par) =>
  fallen === 0 && turns <= par ? 'S' : fallen <= 1 && turns <= par + 3 ? 'A' : fallen <= 2 ? 'B' : 'C';
