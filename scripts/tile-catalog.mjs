// The SHARED tilesets (used by every floor), in order. Shared by make-tilesets.mjs (draws them) and
// the floor scripts in scripts/floors/ (place them). Adding a tile: APPEND it to a list (never reorder
// or remove: maps store tile numbers) and add a drawing function with the same name in make-tilesets.mjs.
// A floor's own special tiles go in that floor's own sheet instead (see docs/FLOORS.md).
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
  // elevator (2 wide, set into a wall face: upper row + lower row), call button, sign; break room floor
  ['elevator-upper-l', true],
  ['elevator-upper-r', true],
  ['elevator-lower-l', true],
  ['elevator-lower-r', true],
  ['elevator-call', true],
  ['face-elevator-sign', true],
  ['break-floor', false],
  // drawn OVER characters at every doorway (Above layer), so you walk under the door frame
  ['door-header', false],
  ['door-lintel', false],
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
  // break room
  ['vending-upper', true],
  ['vending-lower', true],
  ['fridge-upper', true],
  ['fridge-lower', true],
  ['kitchen-counter', true],
  ['kitchen-sink', true],
  ['microwave', true],
  ['break-table', true],
  ['break-chair', true],
  ['couch-l', true],
  ['couch-r', true],
  ['water-cooler', true],
];

export const TILE = 16;
// Tile numbers ("gids") each tileset starts at inside a map. Fixed gaps (256 tiles each) so that adding
// tiles to a shared sheet never shifts the numbers of the sheets after it.
export const FIRSTGID = { structure: 1, props: 257, floor: 513 };
export const COLUMNS = 16;
export const SHEETS = [
  { name: 'hospital-structure', tiles: STRUCTURE },
  { name: 'hospital-props', tiles: PROPS },
];
