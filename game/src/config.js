// config.js — Ember Banner: Ashen Vale Tactics. Static data only: the map, the
// terrain table and the unit-class table. No logic lives here; board.js reads the
// terrain costs, units.js reads the class stats, render.js reads the colours.

export const COLS = 12;
export const ROWS = 9;
export const TILE = 70;
export const BOARD_X = 16;
export const BOARD_Y = 64;

// The one map, "Ashen Vale". It ends: cross the river, break the horde, and fell
// Gorath on the far village green. Legend: . plain, R road, F forest, H hill,
// W river (impassable), B bridge, V village, T fort (the boss's seat).
export const MAP_ROWS = [
  '..F...R...F.',
  '.F....R..H..',
  '..V...R...F.',
  'FF....R..FFF',
  'WWWBWWWWBWWW',
  '..F...R...T.',
  '.H....R..FV.',
  '..F.F.R..F..',
  '....F.R.....',
];

// Terrain: move cost for a walking unit (Infinity = cannot enter), the evasion a
// defender standing there gains, the range bonus for a ranged attacker standing
// there, and the HP a unit of either side regains when its turn starts there.
export const TERRAIN = {
  '.': { name: 'Plain',   cost: 1,        evade: 0,  rangeBonus: 0, heal: 0, color: '#79a85b', dark: '#6b9a4f' },
  'R': { name: 'Road',    cost: 1,        evade: 0,  rangeBonus: 0, heal: 0, color: '#c2a878', dark: '#b3985f' },
  'F': { name: 'Forest',  cost: 2,        evade: 30, rangeBonus: 0, heal: 0, color: '#3e7d46', dark: '#356e3d' },
  'H': { name: 'Hill',    cost: 2,        evade: 10, rangeBonus: 1, heal: 0, color: '#b09a6a', dark: '#9d875a' },
  'W': { name: 'River',   cost: Infinity, evade: 0,  rangeBonus: 0, heal: 0, color: '#4d8fc2', dark: '#4383b5' },
  'B': { name: 'Bridge',  cost: 1,        evade: 0,  rangeBonus: 0, heal: 0, color: '#a9805a', dark: '#97714e' },
  'V': { name: 'Village', cost: 1,        evade: 10, rangeBonus: 0, heal: 4, color: '#c9b458', dark: '#b7a24c' },
  'T': { name: 'Fort',    cost: 1,        evade: 20, rangeBonus: 0, heal: 2, color: '#9a8d99', dark: '#877a86' },
};

// Unit classes. minR/maxR is the attack band (a hill stretches maxR for ranged
// classes). skill names the class special, resolved in units.js.
export const CLASSES = {
  knight: { label: 'Knight', hp: 28, atk: 10, def: 5, mov: 5, minR: 1, maxR: 1, spd: 6,  skill: 'Sunder',        color: '#3f6fd8', glyph: 'K' },
  lancer: { label: 'Lancer', hp: 24, atk: 9,  def: 3, mov: 6, minR: 1, maxR: 2, spd: 8,  skill: 'Pierce',        color: '#37a6c9', glyph: 'L' },
  archer: { label: 'Archer', hp: 20, atk: 9,  def: 2, mov: 5, minR: 2, maxR: 3, spd: 9,  skill: 'Volley',        color: '#57b24a', glyph: 'A' },
  mage:   { label: 'Mage',   hp: 18, atk: 11, def: 1, mov: 4, minR: 1, maxR: 2, spd: 5,  skill: 'Ember Nova',    color: '#a05fd0', glyph: 'M' },
  cleric: { label: 'Cleric', hp: 21, atk: 7,  def: 3, mov: 5, minR: 1, maxR: 2, spd: 7,  skill: 'Mend',          color: '#e8c33c', glyph: 'C' },
  raider: { label: 'Raider', hp: 22, atk: 9,  def: 2, mov: 6, minR: 1, maxR: 1, spd: 7,  skill: 'Ravage',        color: '#d84f3f', glyph: 'r' },
  brute:  { label: 'Brute',  hp: 32, atk: 11, def: 4, mov: 4, minR: 1, maxR: 1, spd: 4,  skill: 'Crush',         color: '#b03a5b', glyph: 'b' },
  hexer:  { label: 'Hexer',  hp: 17, atk: 10, def: 1, mov: 4, minR: 1, maxR: 2, spd: 6,  skill: 'Hex Bolt',      color: '#8a4fd0', glyph: 'h' },
  gorath: { label: 'Gorath, the Ashen', hp: 36, atk: 12, def: 5, mov: 4, minR: 1, maxR: 2, spd: 5, skill: 'Ash Wave', color: '#e07b2a', glyph: 'G' },
};

// Starting rosters: [class, name, col, row]. The Banner deploys south of the
// river; the Ashen Horde holds the north bank, the fort and the far village.
export const PLAYER_ROSTER = [
  ['knight', 'Bram', 1, 7],
  ['lancer', 'Sera', 2, 8],
  ['archer', 'Wren', 0, 6],
  ['mage', 'Ivo', 3, 8],
  ['cleric', 'Mira', 1, 8],
];

export const ENEMY_ROSTER = [
  ['raider', 'Ash Raider', 8, 5],
  ['raider', 'Ash Raider', 4, 3],
  ['brute', 'Vale Brute', 6, 2],
  ['archer', 'Horde Archer', 9, 1],
  ['hexer', 'Hexer Vex', 7, 0],
  ['gorath', 'Gorath, the Ashen', 10, 5],
];

export const OBJECTIVE = 'Objective: cross the river, defeat the Ashen Horde, and fell Gorath!';
export const GAME_TITLE = 'EMBER BANNER';
export const GAME_SUBTITLE = 'Ashen Vale Tactics — an original turn-based tactics game';
