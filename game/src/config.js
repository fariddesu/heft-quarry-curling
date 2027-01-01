// HEFT: every fixed number of the game in one place: the sheet's geometry (metres), the three stone
// weights, each team's rack, the quarry pits, the physics constants and the screen layout.

/** The sheet, in metres. x runs from the release point toward the house; y is across, 0 on the centre line. */
export const SHEET = {
  halfWidth: 2.375,
  hack: -0.42,
  release: 0,
  hog: 4.1,
  tee: 10.5,
  back: 12.33,
  boards: 13.22,
};

/** House rings, outer to inner (radius in metres). */
export const HOUSE_RINGS = [1.83, 1.22, 0.61, 0.15];
export const HOUSE_RADIUS = HOUSE_RINGS[0];

/**
 * The three weights a quarry stone comes in. Size is exaggerated on purpose: a Block is two and a
 * half times a Pebble across, so you read the rack and the house at a glance. Mass decides every
 * collision; drag and curl decide the path.
 */
export const WEIGHTS = {
  block: { id: 'block', name: 'Block', radius: 0.34, mass: 3.0, drag: 1.16, curl: 0.45, notches: 3 },
  cobble: { id: 'cobble', name: 'Cobble', radius: 0.19, mass: 1.0, drag: 1.0, curl: 1.0, notches: 2 },
  pebble: { id: 'pebble', name: 'Pebble', radius: 0.105, mass: 0.36, drag: 0.88, curl: 1.65, notches: 1 },
};
export const WEIGHT_ORDER = ['block', 'cobble', 'pebble'];

/** What each team racks for one end: 8 stones in 3 weights. */
export const RACK = ['block', 'block', 'cobble', 'cobble', 'cobble', 'pebble', 'pebble', 'pebble'];
export const STONES_PER_TEAM = RACK.length;
export const MATCH_ENDS = 8;

export const PHYSICS = {
  dt: 1 / 120,
  decel: 0.5,
  curlK: 0.22,
  curlSoft: 0.45,
  sweepDrag: 0.82,
  sweepCurl: 0.45,
  restitution: 0.9,
  spinKeep: 0.35,
  stopSpeed: 0.015,
  minDistance: 3,
  maxDistance: 21,
};

export const TEAMS = [
  { id: 0, name: 'Vermilion Cut', short: 'VERMILION', color: '#E8432A', dark: '#8C1E10', light: '#FF9A7E', jacket: '#C8331F' },
  { id: 1, name: 'Cobalt Seam', short: 'COBALT', color: '#2A52E4', dark: '#13287F', light: '#8FA8FF', jacket: '#2244B8' },
];

/** The three quarry pits: each its own rock, ice speed, curl and quarry-inlaid house colours. */
export const PITS = [
  {
    id: 'ochre', name: 'Ochre Pit', ice: 1.0, curl: 1.0,
    rock: '#C99D63', rockLight: '#EBCB94', rockDark: '#86603A', strata: '#B07F48', face: '#9A7046',
    ice0: '#D4EAE4', ice1: '#B1D4CC', iceDeep: '#367270', snow: '#F4F1E8',
    ringOuter: '#8E4F2C', ringMid: '#EDF4F2', ringInner: '#136B70', ringTrim: '#CF8F54', hogLine: '#8E4F2C',
  },
  {
    id: 'slate', name: 'Slate Pit', ice: 0.86, curl: 1.18,
    rock: '#6A737E', rockLight: '#98A2AE', rockDark: '#363C45', strata: '#525A65', face: '#474E58',
    ice0: '#CEE4ED', ice1: '#A8C8D6', iceDeep: '#2F6278', snow: '#EEF2F6',
    ringOuter: '#354957', ringMid: '#EDF5F8', ringInner: '#16767C', ringTrim: '#B98C5A', hogLine: '#3E5869',
  },
  {
    id: 'marble', name: 'Marble Pit', ice: 1.12, curl: 0.84,
    rock: '#E3DDD2', rockLight: '#FFFDF8', rockDark: '#A69D8F', strata: '#CFC6B8', face: '#BDB3A4',
    ice0: '#D8EAE5', ice1: '#B5D4CD', iceDeep: '#3E7673', snow: '#FAF9F5',
    ringOuter: '#7D513A', ringMid: '#F4FAF8', ringInner: '#1A6E76', ringTrim: '#D69D64', hogLine: '#7D513A',
  },
];

/** Screen layout: a fixed 1280 by 800 canvas, one HUD strip on top, the quarry scene below it. */
export const VIEW = {
  width: 1280,
  height: 800,
  hud: 64,
  scale: 92,
  minX: -0.6,
};
VIEW.sceneTop = VIEW.hud;
VIEW.centerY = VIEW.hud + (VIEW.height - VIEW.hud) / 2;

/** World metres to canvas pixels. */
export function toScreenX(x) {
  return (x - VIEW.minX) * VIEW.scale;
}
export function toScreenY(y) {
  return VIEW.centerY + y * VIEW.scale;
}
export function toWorldX(px) {
  return px / VIEW.scale + VIEW.minX;
}
export function toWorldY(py) {
  return (py - VIEW.centerY) / VIEW.scale;
}
