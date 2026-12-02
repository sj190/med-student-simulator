// The list of tiles in each tileset, in order. Shared by make-tilesets.mjs (draws them) and
// make-im-map.mjs (places them). Adding a tile: append it to a list (never reorder — the map stores
// tile numbers) and add a drawing function with the same name in make-tilesets.mjs.
//
// [name, blocks movement?]

export const STRUCTURE = [
  // floors
  ['hall', false],
  ['hall-fleck', false],
  ['hall-stripe', false],
  ['room-floor', false],
  ['carpet', false],
  ['supply-floor', false],
  // walls: "cap" = top of a wall seen from above, "face" = the front of a wall (upper / lower half)
  ['cap', true],
  ['face-upper', true],
  ['face-lower', true],
  ['face-lower-rail', true],
  ['face-sign', true],
  ['window-upper', true],
  ['window-lower', true],
  // doorway through a wall (cap row, upper face, lower face)
  ['door-cap', false],
  ['door-upper', false],
  ['door-lower', false],
  // see-through lighting overlays
  ['shade-top', false],
  ['shade-left', false],
  ['shade-corner', false],
  ['light', false],
  // wall decorations (drawn on a wall face)
  ['face-sanitizer', true],
  ['face-clock', true],
  ['face-board', true],
  ['whiteboard-l', true],
  ['whiteboard-m', true],
  ['whiteboard-r', true],
  ['face-monitor', true],
  ['face-gas', true],
  ['face-picture', true],
  ['face-arrow', true],
];

export const PROPS = [
  ['bed-head', true],
  ['bed-foot', true],
  ['iv-pole', true],
  ['curtain', true],
  ['sink', true],
  ['visitor-chair', true],
  ['bedside-table', true],
  ['desk-monitor', true],
  ['desk-papers', true],
  ['office-chair', true],
  ['printer', true],
  ['coffee', true],
  ['shelf-lower', true],
  ['shelf-upper', true],
  ['crash-cart', true],
  ['wheelchair', true],
  ['plant', true],
  ['waiting-chairs', true],
  ['linen-cart', true],
  ['supply-lower', true],
  ['supply-upper', true],
  ['counter', true],
  ['counter-computer', true],
  ['counter-side', true],
  ['bins', true],
  ['wet-floor', true],
  ['wow', true],
  ['med-cart', true],
];

export const TILE = 16;
export const COLUMNS = 16;
export const SHEETS = [
  { name: 'hospital-structure', tiles: STRUCTURE },
  { name: 'hospital-props', tiles: PROPS },
];
