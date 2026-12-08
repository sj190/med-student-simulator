// Campus: the outdoor courtyard in front of the hospital. A public area: no attending, no beds.
// Run:  node scripts/floors/campus.mjs
// Output: public/assets/maps/campus-floor.tmj and public/assets/tiles/campus-props.png
//
// Layout. North (rows 0-5): building fronts seen from the courtyard: School of Medicine (west, red brick,
// locked for now) | University Hospital (centre; its main doors lead back into the lobby) | Library
// (east, sandstone, locked for now). Rows 6-7: sidewalk. Courtyard (rows 8-34): lawns, trees, paths,
// a fountain plaza, benches and lamps. Row 35: sidewalk with the shuttle stop; rows 36-38: the road.

import { createFloor } from '../lib/floor-kit.mjs';
import { C, rand } from '../lib/pixels.mjs';

// ---------------------------------------------------------------------------------------------
// Campus tiles (campus-props.png). APPEND ONLY once the map uses them. [name, blocks?]
// ---------------------------------------------------------------------------------------------
const STYLES = ['hosp', 'brick', 'stone'];
const BUILDING_PARTS = [
  ['roof', true], ['eave', true], ['win', true], ['wall', true], ['base-win', true], ['base', true],
  ['door-ul', true], ['door-ur', true], ['door-ll', true], ['door-lr', true], ['sign', true],
];
const TILES = [
  // ground
  ['grass', false],
  ['grass-b', false],
  ['grass-flowers', false],
  ['path', false],
  ['plaza', false],
  ['sidewalk', false],
  ['road', true],
  ['road-line', true],
  ['curb', true],
  // building fronts (3 styles)
  ...STYLES.flatMap((s) => BUILDING_PARTS.map(([p, b]) => [`${s}-${p}`, b])),
  // plants
  ['trunk-l', true],
  ['trunk-r', true],
  ['crown-tl', false],
  ['crown-tr', false],
  ['crown-bl', false],
  ['crown-br', false],
  ['bush', true],
  ['hedge', true],
  ['flowerbed', true],
  ['flowerbed-b', true],
  // furniture
  ['bench-l', true],
  ['bench-r', true],
  ['lamp-base', true],
  ['lamp-head', false],
  ['bin', true],
  ['bike-rack-l', true],
  ['bike-rack-r', true],
  ['picnic-l', true],
  ['picnic-r', true],
  ['fountain-tl', true],
  ['fountain-t', true],
  ['fountain-tr', true],
  ['fountain-l', true],
  ['fountain-ctl', true],
  ['fountain-ctr', true],
  ['fountain-cbl', true],
  ['fountain-cbr', true],
  ['fountain-r', true],
  ['fountain-bl', true],
  ['fountain-b', true],
  ['fountain-br', true],
  ['shelter-roof-l', false],
  ['shelter-roof-r', false],
  ['shelter-l', true],
  ['shelter-r', true],
  ['bus-sign', true],
  ['map-board', true],
  ['notice-board', true],
  ['bollard', true],
  ['door-ll-open', false],
  ['door-lr-open', false],
];

// ---------------------------------------------------------------------------------------------
// Art
// ---------------------------------------------------------------------------------------------
const G = { grass: '#6fae5a', grassDark: '#5a9a48', grassLight: '#86c26c', blade: '#4f8a3f' };

function grass(d, seed, extra) {
  d.r(0, 0, 16, 16, G.grass);
  const rnd = rand(seed);
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rnd() * 16);
    const y = Math.floor(rnd() * 16);
    d.p(x, y, rnd() < 0.5 ? G.grassDark : G.grassLight);
    if (rnd() < 0.3) d.p(x, y - 1, G.blade);
  }
  extra?.(rnd);
}

function pavers(d, base, line, hi, size) {
  d.r(0, 0, 16, 16, base);
  for (let y = 0; y < 16; y += size) {
    d.r(0, y + size - 1, 16, 1, line);
    d.r(0, y, 16, 1, hi, 0.6);
    const off = (y / size) % 2 ? size / 2 : 0;
    for (let x = off; x < 16 + size; x += size) { d.r(x - 1, y, 1, size, line); d.r(x, y, 1, size - 1, hi, 0.4); }
  }
}

const PAL = {
  hosp: { roof: '#6b7682', roofHi: '#8e9aa6', trim: '#c9d3d9', wall: '#eef2f4', wallShade: '#d3dbe2', glass: '#7fb4d6', glassHi: '#bfe0f2', frame: '#5d6773', base: '#9aa5b0', door: '#a8d4ea' },
  brick: { roof: '#5d4a44', roofHi: '#7a625a', trim: '#e8dccb', wall: '#a8553f', wallShade: '#8a4332', glass: '#6f9cc8', glassHi: '#a9c8e0', frame: '#f2ead8', base: '#7a6a5c', door: '#6b4a30' },
  stone: { roof: '#4f6b5a', roofHi: '#6f8f7a', trim: '#f2e6c8', wall: '#dcc89c', wallShade: '#c4ae80', glass: '#6f9cc8', glassHi: '#a9c8e0', frame: '#8a6d4f', base: '#a8946a', door: '#5d3f2a' },
};

function brickTexture(d, p, y0, y1) {
  for (let y = y0; y < y1; y += 3) {
    d.r(0, y + 2, 16, 1, p.wallShade);
    const off = (y / 3) % 2 ? 2 : 6;
    for (let x = off; x < 16; x += 8) d.r(x, y, 1, 2, p.wallShade);
  }
}

function wallBase(d, s, p) {
  d.r(0, 0, 16, 16, p.wall);
  if (s === 'brick') brickTexture(d, p, 0, 16);
  if (s === 'stone') for (let y = 4; y < 16; y += 5) d.r(0, y, 16, 1, p.wallShade);
  if (s === 'hosp') { d.r(0, 0, 1, 16, p.wallShade); d.r(15, 0, 1, 16, p.wallShade); }
}

function windowPane(d, p, x, y, w, h) {
  d.r(x - 1, y - 1, w + 2, h + 2, p.frame);
  d.r(x, y, w, h, p.glass);
  d.r(x, y, w, 1, p.glassHi);
  d.p(x + 1, y + 1, '#ffffff', 0.8);
  d.r(x, y + h, w, 1, '#000000', 0.2); // sill shadow
}

const buildingArt = (s) => {
  const p = PAL[s];
  return {
    roof: (d) => {
      d.r(0, 0, 16, 16, p.roof);
      const rnd = rand(s.length * 13);
      for (let i = 0; i < 18; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), p.roofHi, 0.6);
      if (s === 'hosp') { d.r(3, 4, 4, 3, '#55606f'); d.r(10, 9, 3, 3, '#55606f'); d.r(3, 4, 4, 1, p.roofHi); } // vents
      if (s !== 'hosp') for (let y = 2; y < 16; y += 4) d.r(0, y, 16, 1, '#000000', 0.12); // roof lines
    },
    eave: (d) => {
      d.r(0, 0, 16, 9, p.roof);
      if (s !== 'hosp') for (let y = 2; y < 9; y += 4) d.r(0, y, 16, 1, '#000000', 0.12);
      d.r(0, 9, 16, 4, p.trim); d.r(0, 9, 16, 1, '#ffffff', 0.5); d.r(0, 12, 16, 1, '#000000', 0.18);
      d.r(0, 13, 16, 3, p.wall); d.r(0, 13, 16, 2, '#000000', 0.22); // shadow under the eave
    },
    win: (d) => {
      wallBase(d, s, p);
      if (s === 'hosp') { windowPane(d, p, 1, 2, 14, 10); d.r(8, 2, 1, 10, p.frame); d.r(0, 14, 16, 1, p.wallShade); }
      else windowPane(d, p, 4, 3, 8, 9);
      if (s === 'stone') { d.r(3, 1, 10, 2, p.trim); }
    },
    wall: (d) => {
      wallBase(d, s, p);
      if (s === 'stone') { d.r(4, 0, 8, 16, p.trim); d.r(4, 0, 1, 16, '#ffffff', 0.4); d.r(11, 0, 1, 16, p.wallShade); } // column
      if (s === 'hosp') d.r(0, 14, 16, 1, p.wallShade);
    },
    'base-win': (d) => {
      wallBase(d, s, p);
      if (s === 'hosp') { windowPane(d, p, 1, 3, 14, 13); d.r(8, 3, 1, 13, p.frame); }
      else windowPane(d, p, 3, 4, 10, 11);
      d.r(0, 0, 16, 1, p.trim);
    },
    base: (d) => {
      wallBase(d, s, p);
      d.r(0, 8, 16, 8, p.base); d.r(0, 8, 16, 1, '#ffffff', 0.25); d.r(0, 15, 16, 1, '#000000', 0.25);
      if (s === 'hosp') { windowPane(d, p, 1, 0, 14, 7); d.r(8, 0, 1, 7, p.frame); }
      else windowPane(d, p, 4, 0, 8, 6);
    },
    'door-ul': (d) => doorArt(d, s, p, true, true),
    'door-ur': (d) => doorArt(d, s, p, false, true),
    'door-ll': (d) => doorArt(d, s, p, true, false),
    'door-lr': (d) => doorArt(d, s, p, false, false),
    sign: (d) => {
      wallBase(d, s, p);
      d.r(1, 4, 15, 8, '#000000', 0.2);
      d.r(0, 3, 16, 8, s === 'hosp' ? '#2d4a6b' : s === 'brick' ? '#f2ead8' : '#2f4f3c');
      const ink = s === 'brick' ? '#5a2a20' : '#f2e6c8';
      for (const x of [2, 5, 8, 11]) d.r(x, 5, 2, 4, ink);
      d.r(2, 5, 12, 1, ink, 0.5);
    },
  };
};

/** Double door, one leaf: left/right, upper/lower row. */
function doorArt(d, s, p, left, upper) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  wallBase(d, s, p);
  d.r(X(1, 15), upper ? 3 : 0, 15, upper ? 13 : 16, p.frame); // frame
  const y0 = upper ? 5 : 0;
  const h = upper ? 11 : 15;
  if (s === 'hosp') {
    d.r(X(2, 14), y0, 14, h, p.door); d.r(X(2, 14), y0, 14, h, '#ffffff', 0.12);
    d.r(X(15), y0, 1, h, p.frame);
    if (upper) { d.p(X(5), 7, '#ffffff'); d.p(X(6), 8, '#ffffff'); }
    else { d.r(X(3, 12), 6, 12, 1, '#ffffff', 0.4); }
  } else {
    d.r(X(2, 14), y0, 14, h, p.door);
    d.box(X(4, 9), y0 + 2, 9, upper ? 7 : 5, '#000000', 0.25); // panel
    if (upper) { d.r(X(5, 7), 7, 7, 4, p.glass); d.r(X(5, 7), 7, 7, 1, p.glassHi); }
    else d.r(X(13), 3, 2, 3, '#e0c070'); // handle
    d.r(X(15), y0, 1, h, '#000000', 0.3);
  }
  if (!upper) d.r(X(1, 15), 15, 15, 1, '#000000', 0.3);
}

function crown(d, part) {
  const left = part[1] === 'l';
  const top = part[0] === 't';
  const cx = left ? 16 : 0;
  const cy = top ? 16 : 0;
  const rnd = rand(part.charCodeAt(0) * 11 + part.charCodeAt(1) * 3);
  d.ellipse(cx, cy + 1, 15, 14, '#2f6f3c');
  d.ellipse(cx - 1, cy, 13.5, 12.5, '#3f8f4f');
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 12;
    const x = Math.round(cx - 1 + Math.cos(a) * r);
    const y = Math.round(cy + Math.sin(a) * r * 0.9);
    d.r(x, y, 2, 2, ['#3f8f4f', '#4f9f5c', '#62b06f', '#357a43'][Math.floor(rnd() * 4)], 0.95);
  }
  d.ellipse(cx - 5, cy - 5, 5, 4, '#86c26c', 0.35);
}

function trunk(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.ellipse(left ? 16 : 0, 9, 10, 3, '#000000', 0.2); // shade under the crown
  d.r(X(13, 3), 0, 3, 12, '#6b4a30'); d.r(X(13), 0, 1, 12, '#7f5a3b');
  d.r(X(11, 5), 11, 5, 2, '#5d3f2a'); // roots
}

function benchFront(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(left ? 10 : 6, 14, 8, 1.3);
  d.r(X(1, 15), 2, 15, 2, C.woodLight); d.r(X(1, 15), 5, 15, 2, C.woodLight); // backrest slats
  d.r(X(1, 15), 3, 15, 1, C.woodDark); d.r(X(1, 15), 6, 15, 1, C.woodDark);
  d.r(X(1, 15), 8, 15, 3, '#c9a77c'); d.r(X(1, 15), 10, 15, 1, C.woodDark); // seat
  d.r(X(1, 2), 1, 2, 12, '#3b4455'); d.r(X(1, 2), 12, 2, 2, '#2a313d'); // cast-iron end
}

function fountain(d, part) {
  // 4x4 tiles: corners, edges and centre pieces of a round basin
  const centre = part.startsWith('c');
  const col = centre ? 1 : part.includes('l') ? 0 : part.includes('r') ? 2 : 1;
  const row = centre ? 1 : part.endsWith('-t') || part.endsWith('tl') || part.endsWith('tr') ? 0 : part.endsWith('-b') || part.endsWith('bl') || part.endsWith('br') ? 2 : 1;
  // virtual 48x48 picture split 3x3 (middle pieces repeat); draw relative to the whole
  const ox = col * 16;
  const oy = row * 16;
  const px = (x, y, c, a = 1) => d.p(x - ox, y - oy, c, a);
  const cx = 24;
  const cy = 24;
  for (let y = oy; y < oy + 16; y++) for (let x = ox; x < ox + 16; x++) {
    // middle pieces stand for a stretch of straight basin: squash the distance there
    const dx = x + 0.5 - cx;
    const dy = y + 0.5 - cy;
    const r = Math.max(Math.abs(dx), Math.abs(dy)) * 0.55 + Math.hypot(dx, dy) * 0.45;
    if (r < 13) {
      const shimmer = (x * 7 + y * 3) % 11 === 0;
      px(x, y, shimmer ? '#d3eef9' : r < 5 ? '#6fb4dc' : '#5aa0cc');
    } else if (r < 16) px(x, y, r < 14 ? '#b8c0c9' : '#dde2e7');
    else if (r < 17.5) px(x, y, '#7d8794');
    else if (r < 19) px(x, y, '#000000', 0.12);
  }
  if (row === 1 && col === 1 && part.startsWith('c')) {
    // the four centre tiles share one bowl and jet, centred where they meet
    const qx = part.endsWith('l') ? 16 : 0;
    const qy = part.includes('t') ? 16 : 0;
    d.ellipse(qx + 1, qy + 1, 6, 5, '#000000', 0.15);
    d.ellipse(qx, qy, 6, 5, '#dde2e7'); d.ellipse(qx, qy, 4.5, 3.5, '#b8c0c9'); d.ellipse(qx, qy - 0.5, 3.5, 2.5, '#8fc7e6');
    if (qy === 16) { d.r(qx - 1, 4, 2, 11, '#d3eef9'); d.r(qx - 1, 4, 1, 11, '#ffffff', 0.7); d.p(qx - 3, 6, '#ffffff'); d.p(qx + 2, 8, '#ffffff'); d.p(qx - 2, 10, '#d3eef9'); d.p(qx + 1, 3, '#ffffff'); }
  }
}

const ART = {
  grass: (d) => grass(d, 3),
  'grass-b': (d) => grass(d, 9, () => { d.r(2, 9, 3, 1, G.grassDark); d.r(10, 3, 3, 1, G.grassDark); }),
  'grass-flowers': (d) => grass(d, 15, (rnd) => {
    for (let i = 0; i < 6; i++) { const x = 1 + Math.floor(rnd() * 14); const y = 1 + Math.floor(rnd() * 14); d.p(x, y, ['#ffffff', '#f2c94c', '#e07aa0'][i % 3]); }
  }),
  path: (d) => pavers(d, '#d8cdb8', '#b8ab92', '#e8dfcc', 8),
  plaza: (d) => {
    pavers(d, '#cfc4b0', '#ada08a', '#e0d6c4', 4);
    d.r(0, 0, 16, 16, '#c9a77c', 0.12);
  },
  sidewalk: (d) => {
    d.r(0, 0, 16, 16, '#c3c7cb');
    d.r(0, 15, 16, 1, '#a5abb1'); d.r(15, 0, 1, 16, '#a5abb1'); d.r(0, 0, 16, 1, '#d6dade');
    const rnd = rand(5);
    for (let i = 0; i < 8; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), '#b2b8be');
  },
  road: (d) => {
    d.r(0, 0, 16, 16, '#4a4f57');
    const rnd = rand(77);
    for (let i = 0; i < 20; i++) d.p(Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#3f444b' : '#575d66');
  },
  'road-line': (d) => {
    ART.road(d);
    d.r(2, 7, 8, 2, '#e9c46a');
  },
  curb: (d) => {
    ART.road(d);
    d.r(0, 0, 16, 4, '#9aa0a6'); d.r(0, 0, 16, 1, '#c3c7cb'); d.r(0, 4, 16, 1, '#2f343a');
  },
  ...Object.fromEntries(STYLES.flatMap((s) => Object.entries(buildingArt(s)).map(([k, fn]) => [`${s}-${k}`, fn]))),
  'trunk-l': (d) => trunk(d, true),
  'trunk-r': (d) => trunk(d, false),
  'crown-tl': (d) => crown(d, 'tl'),
  'crown-tr': (d) => crown(d, 'tr'),
  'crown-bl': (d) => crown(d, 'bl'),
  'crown-br': (d) => crown(d, 'br'),
  bush: (d) => {
    d.shadow(9, 14, 7, 1.6);
    d.ellipse(8, 8, 7, 6, '#2f6f3c'); d.ellipse(7.5, 7.5, 6, 5, '#3f8f4f');
    const rnd = rand(31);
    for (let i = 0; i < 20; i++) d.p(3 + Math.floor(rnd() * 10), 3 + Math.floor(rnd() * 9), '#62b06f');
    d.ellipse(6, 5, 2.5, 2, '#86c26c', 0.5);
  },
  hedge: (d) => {
    d.r(0, 2, 16, 12, '#2f6f3c'); d.r(0, 2, 16, 9, '#3f8f4f');
    const rnd = rand(37);
    for (let i = 0; i < 26; i++) d.p(Math.floor(rnd() * 16), 2 + Math.floor(rnd() * 9), rnd() < 0.5 ? '#62b06f' : '#357a43');
    d.r(0, 2, 16, 1, '#62b06f'); d.r(0, 14, 16, 2, '#000000', 0.15);
  },
  flowerbed: (d) => {
    d.r(0, 3, 16, 12, '#7a6a5c'); d.r(0, 3, 16, 1, '#9a8a7a'); d.r(1, 4, 14, 10, '#5d4532');
    const cols = ['#e07aa0', '#f2c94c', '#ffffff', '#e85d5d'];
    for (let i = 0; i < 12; i++) { const x = 2 + (i % 4) * 3.5; const y = 5 + Math.floor(i / 4) * 3; d.r(Math.round(x), y + 1, 1, 2, '#3f8f4f'); d.ellipse(x + 0.5, y + 0.5, 1.2, 1.2, cols[i % 4]); }
  },
  'flowerbed-b': (d) => {
    d.r(0, 3, 16, 12, '#7a6a5c'); d.r(0, 3, 16, 1, '#9a8a7a'); d.r(1, 4, 14, 10, '#5d4532');
    for (let i = 0; i < 12; i++) { const x = 2 + (i % 4) * 3.5; const y = 5 + Math.floor(i / 4) * 3; d.r(Math.round(x), y + 1, 1, 2, '#3f8f4f'); d.ellipse(x + 0.5, y + 0.5, 1.2, 1.2, ['#b39ddb', '#ffffff'][i % 2]); }
  },
  'bench-l': (d) => benchFront(d, true),
  'bench-r': (d) => benchFront(d, false),
  'lamp-base': (d) => {
    d.shadow(9, 14.5, 3, 1);
    d.r(7, 0, 2, 13, '#2a313d'); d.r(7, 0, 1, 13, '#4a5568');
    d.r(5, 12, 6, 3, '#2a313d'); d.r(5, 12, 6, 1, '#4a5568');
  },
  'lamp-head': (d) => {
    d.r(7, 10, 2, 6, '#2a313d'); d.r(7, 10, 1, 6, '#4a5568');
    d.r(4, 6, 8, 4, '#2a313d'); d.r(5, 4, 6, 2, '#2a313d');
    d.r(5, 7, 6, 2, '#fff2b0'); d.ellipse(8, 8, 6, 4, '#fff2b0', 0.2);
  },
  bin: (d) => {
    d.shadow(9, 15, 4, 1.1);
    d.r(4, 4, 8, 11, '#3f6f5a'); d.r(4, 4, 8, 2, '#4f8a6f'); d.r(11, 4, 1, 11, '#2f5444');
    for (const x of [6, 8, 10]) d.r(x, 7, 1, 7, '#2f5444');
    d.r(5, 2, 6, 2, '#2f5444');
  },
  'bike-rack-l': (d) => bikeRack(d, true),
  'bike-rack-r': (d) => bikeRack(d, false),
  'picnic-l': (d) => picnic(d, true),
  'picnic-r': (d) => picnic(d, false),
  'fountain-tl': (d) => fountain(d, 'tl'),
  'fountain-t': (d) => fountain(d, '-t'),
  'fountain-tr': (d) => fountain(d, 'tr'),
  'fountain-l': (d) => fountain(d, 'l'),
  'fountain-ctl': (d) => fountain(d, 'ctl'),
  'fountain-ctr': (d) => fountain(d, 'ctr'),
  'fountain-cbl': (d) => fountain(d, 'cbl'),
  'fountain-cbr': (d) => fountain(d, 'cbr'),
  'fountain-r': (d) => fountain(d, 'r'),
  'fountain-bl': (d) => fountain(d, 'bl'),
  'fountain-b': (d) => fountain(d, '-b'),
  'fountain-br': (d) => fountain(d, 'br'),
  'shelter-roof-l': (d) => shelterRoof(d, true),
  'shelter-roof-r': (d) => shelterRoof(d, false),
  'shelter-l': (d) => shelter(d, true),
  'shelter-r': (d) => shelter(d, false),
  'bus-sign': (d) => {
    d.shadow(9, 15, 3, 1);
    d.r(7, 4, 2, 11, '#7d8794');
    d.r(3, 0, 10, 6, '#2f5f8a'); d.box(3, 0, 10, 6, '#1f3f5f');
    d.r(5, 2, 6, 2, '#ffffff'); d.r(6, 2, 1, 2, '#2f5f8a'); d.r(9, 2, 1, 2, '#2f5f8a');
  },
  'map-board': (d) => {
    d.shadow(9, 15, 7, 1.2);
    d.r(2, 9, 2, 6, '#3b4455'); d.r(12, 9, 2, 6, '#3b4455');
    d.r(1, 0, 14, 10, '#2d4a6b'); d.r(2, 1, 12, 8, '#cfe3c2');
    d.r(2, 2, 3, 2, '#a8553f'); d.r(6, 1, 4, 3, '#eef2f4'); d.r(11, 2, 3, 2, '#dcc89c'); // the three buildings
    d.r(7, 4, 2, 5, '#e8dfcc'); d.r(2, 6, 12, 1, '#e8dfcc'); d.ellipse(8, 6.5, 1.5, 1.5, '#6fb4dc');
    d.p(8, 8, C.red);
  },
  'notice-board': (d) => {
    d.shadow(9, 15, 7, 1.2);
    d.r(2, 9, 2, 6, C.woodDark); d.r(12, 9, 2, 6, C.woodDark);
    d.r(1, 0, 14, 10, C.woodDark); d.r(2, 1, 12, 8, '#c9a77c');
    for (const [x, y, c] of [[3, 2, '#ffffff'], [8, 2, '#f2c94c'], [4, 5, '#9fd3f0'], [9, 6, '#ffffff'], [11, 3, '#e07aa0']]) { d.r(x, y, 3, 3, c); d.p(x + 1, y, C.red); }
  },
  bollard: (d) => {
    d.shadow(9, 14.5, 3, 1);
    d.r(6, 5, 4, 9, '#4a5568'); d.r(6, 5, 4, 1, '#6b7682'); d.r(6, 7, 4, 1, '#e9c46a');
  },
  'door-ll-open': (d) => openDoor(d, true),
  'door-lr-open': (d) => openDoor(d, false),
};

function bikeRack(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(left ? 10 : 6, 14.5, 8, 1);
  d.r(X(0, 16), 13, 16, 1, '#7d8794');
  for (const x of [2, 8, 14]) { d.r(X(x), 6, 1, 7, '#7d8794'); d.r(X(x), 6, 1, 1, '#b8c0c9'); }
  if (left) { // one bike
    d.ellipse(5, 10, 3, 3, '#2a313d'); d.ellipse(5, 10, 2, 2, '#00000000');
    d.ellipse(12, 10, 3, 3, '#2a313d');
    d.r(5, 7, 7, 1, '#d94b4b'); d.r(8, 5, 1, 3, '#d94b4b'); d.r(7, 5, 3, 1, '#2a313d');
  }
}

function picnic(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.shadow(left ? 10 : 6, 14, 8, 1.6);
  d.r(X(1, 15), 2, 15, 2, C.woodDark); // far bench
  d.r(X(1, 15), 5, 15, 5, C.woodLight); d.r(X(1, 15), 5, 15, 1, '#dcc09a'); d.r(X(1, 15), 9, 15, 1, C.woodDark); // table top
  d.r(X(1, 15), 11, 15, 2, C.woodDark); // near bench
  d.r(X(3), 10, 1, 4, C.woodDeep);
}

function shelterRoof(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.r(X(0, 16), 6, 16, 8, '#2f5f8a'); d.r(X(0, 16), 6, 16, 1, '#4a7fb0'); d.r(X(0, 16), 13, 16, 1, '#1f3f5f');
  d.r(X(0, 16), 7, 16, 5, '#a8d4ea', 0.25);
  d.r(X(0, 2), 6, 2, 10, '#1f3f5f'); // post
}

function shelter(d, left) {
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.r(X(0, 2), 0, 2, 14, '#1f3f5f'); // post
  d.r(X(0, 16), 0, 16, 7, '#a8d4ea', 0.35); d.r(X(0, 16), 0, 16, 1, '#7d8794'); // glass back panel
  d.r(X(2, 14), 8, 14, 3, '#7d8794'); d.r(X(2, 14), 8, 14, 1, '#b8c0c9'); // bench
  d.r(X(5), 11, 1, 3, '#4a5568');
  if (left) { d.r(9, 1, 5, 4, '#ffffff'); d.r(10, 2, 3, 1, '#2f5f8a'); } // timetable
}

/** The hospital's sliding doors, open: walk in. */
function openDoor(d, left) {
  const p = PAL.hosp;
  const X = (x, w = 1) => (left ? x : 16 - x - w);
  d.r(0, 0, 16, 16, '#6b7682'); // floor inside
  d.r(0, 0, 16, 9, '#e4ddd0'); d.r(0, 0, 16, 9, '#000000', 0.15); // lobby floor seen through
  for (let y = 10; y < 16; y += 2) d.r(0, y, 16, 1, '#5d6773'); // mat
  d.r(X(0, 1), 0, 1, 16, p.frame);
  d.r(X(1, 4), 0, 4, 12, p.door); d.r(X(1, 4), 0, 4, 12, '#ffffff', 0.15); // door leaf slid aside
  d.r(X(1, 4), 0, 4, 1, p.frame);
}

// ---------------------------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------------------------
const W = 64;
const H = 39;
const f = createFloor({ id: 'campus', W, H, tiles: TILES, art: ART, kind: 'public' });
const { F, prop, above } = f;

// ground: lawn everywhere, with a little variety
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const n = (x * 31 + y * 17) % 23;
  f.put('floor', x, y, F(n === 0 ? 'grass-flowers' : n < 6 ? 'grass-b' : 'grass'));
}
const pave = (x0, y0, x1, y1, t = 'path') => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f.put('floor', x, y, F(t)); };

// building fronts along the north edge
const buildings = [
  { style: 'brick', x0: 1, x1: 18, door: 9, look: 'medschool-door' },
  { style: 'hosp', x0: 22, x1: 41, door: 31 },
  { style: 'stone', x0: 45, x1: 62, door: 53, look: 'library-door' },
];
for (const b of buildings) {
  const t = (part) => F(`${b.style}-${part}`);
  for (let x = b.x0; x <= b.x1; x++) {
    const edge = x === b.x0 || x === b.x1;
    f.put('walls', x, 0, t('roof'));
    f.put('walls', x, 1, t('eave'));
    for (const y of [2, 3]) f.put('walls', x, y, t(edge || (b.style === 'stone' && (x - b.x0) % 4 === 0) ? 'wall' : 'win'));
    f.put('walls', x, 4, t(edge ? 'wall' : 'base-win'));
    f.put('walls', x, 5, t('base'));
  }
  f.put('walls', b.door, 4, t('door-ul')); f.put('walls', b.door + 1, 4, t('door-ur'));
  f.put('walls', b.door, 5, t('door-ll')); f.put('walls', b.door + 1, 5, t('door-lr'));
  f.put('walls', b.door - 2, 4, t('sign'));
  if (b.look) f.look(b.door, 5, b.look, { w: 2 });
}
// the hospital's doors are open: walk in to go back to the lobby
const hosp = buildings[1];
f.put('walls', hosp.door, 5, 0); f.put('walls', hosp.door + 1, 5, 0);
f.put('floor', hosp.door, 5, F('door-ll-open')); f.put('floor', hosp.door + 1, 5, F('door-lr-open'));
f.exit(hosp.door, 5, { w: 2, to: 'lobby', arrival: 'from-campus' });
f.spawn('from-lobby', hosp.door, 7, 'down');
f.start(hosp.door + 1, 8, 'up');

// gaps between buildings: hedges and trees
for (const x of [19, 20, 21, 42, 43, 44]) for (let y = 0; y <= 5; y++) f.put('walls', x, y, F('hedge'));
for (let y = 0; y <= 5; y++) { f.put('walls', 0, y, F('hedge')); f.put('walls', 63, y, F('hedge')); }

// sidewalk in front of the buildings, the paths, the plaza, the road
pave(0, 6, W - 1, 7, 'sidewalk');
pave(hosp.door - 1, 8, hosp.door + 2, 34);
pave(9, 8, 10, 19); pave(53, 8, 54, 19);
pave(2, 18, 61, 19);
pave(25, 15, 38, 25, 'plaza');
pave(0, 35, W - 1, 35, 'sidewalk');
for (let x = 0; x < W; x++) { f.put('walls', x, 36, F('curb')); f.put('walls', x, 37, F(x % 3 === 1 ? 'road-line' : 'road')); f.put('walls', x, 38, F('road')); }
// hedges along the sides of the courtyard
for (let y = 8; y <= 34; y++) { if (y !== 18 && y !== 19) { f.put('walls', 0, y, F('hedge')); f.put('walls', W - 1, y, F('hedge')); } }
f.put('walls', 0, 18, F('hedge')); f.put('walls', 0, 19, F('hedge')); f.put('walls', W - 1, 18, F('hedge')); f.put('walls', W - 1, 19, F('hedge'));

// fountain (4x4) in the middle of the plaza
const fx = 30;
const fy = 19;
const fpart = (c, r) => {
  const col = c === 0 ? 'l' : c === 3 ? 'r' : '';
  const row = r === 0 ? 't' : r === 3 ? 'b' : '';
  if (row && col) return `fountain-${row}${col}`;
  if (row) return `fountain-${row}`;
  if (col) return `fountain-${col}`;
  return `fountain-c${r === 1 ? 't' : 'b'}${c === 1 ? 'l' : 'r'}`;
};
for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) prop(fx + c, fy + r, F(fpart(c, r)));
f.look(fx, fy, 'fountain', { w: 4, h: 4 });

// trees: trunk row y (2 wide), crown on rows y-2..y-1 drawn over people walking behind
const tree = (x, y) => {
  prop(x, y, F('trunk-l')); prop(x + 1, y, F('trunk-r'));
  above(x, y - 2, F('crown-tl')); above(x + 1, y - 2, F('crown-tr'));
  above(x, y - 1, F('crown-bl')); above(x + 1, y - 1, F('crown-br'));
};
for (const [x, y] of [
  [3, 12], [14, 12], [4, 27], [14, 30], [20, 24], [20, 13], [43, 13], [42, 24],
  [48, 12], [58, 12], [49, 29], [58, 27], [24, 31], [37, 31], [7, 33], [55, 33],
  [19, 5], [42, 5], [26, 11], [36, 11],
]) tree(x, y);

// lamps along the main path and around the plaza
const lamp = (x, y) => { prop(x, y, F('lamp-base')); above(x, y - 1, F('lamp-head')); };
for (const y of [10, 14, 28, 32]) { lamp(hosp.door - 2, y); lamp(hosp.door + 3, y); }
for (const x of [6, 16, 47, 57]) lamp(x, 17);

// benches facing the paths
const bench = (x, y) => { prop(x, y, F('bench-l')); prop(x + 1, y, F('bench-r')); };
for (const [x, y] of [[5, 16], [14, 16], [47, 16], [56, 16], [26, 14], [36, 14], [26, 26], [36, 26], [hosp.door - 4, 22], [hosp.door + 4, 22]]) bench(x, y);

// flower beds in front of the hospital, bushes along the sidewalk
for (const x of [24, 25, 26, 27, 36, 37, 38, 39]) prop(x, 8, F(x % 2 ? 'flowerbed' : 'flowerbed-b'));
for (const x of [3, 6, 13, 16, 47, 50, 57, 60]) prop(x, 8, F('bush'));
for (const x of [2, 12, 22, 41, 51, 61]) prop(x, 34, F('bush'));

// odds and ends
prop(12, 7, F('bike-rack-l')); prop(13, 7, F('bike-rack-r'));
prop(hosp.door - 2, 8, F('map-board')); f.look(hosp.door - 2, 8, 'campus-map');
prop(7, 7, F('notice-board')); f.look(7, 7, 'notice-board');
prop(hosp.door - 2, 6, F('bollard')); prop(hosp.door + 3, 6, F('bollard'));
for (const [x, y] of [[hosp.door - 2, 16], [hosp.door + 3, 24], [11, 20], [52, 20]]) prop(x, y, F('bin'));
prop(45, 30, F('picnic-l')); prop(46, 30, F('picnic-r'));
prop(52, 31, F('picnic-l')); prop(53, 31, F('picnic-r'));
prop(10, 24, F('picnic-l')); prop(11, 24, F('picnic-r'));
// shuttle stop on the sidewalk by the road
above(40, 34, F('shelter-roof-l')); above(41, 34, F('shelter-roof-r'));
prop(40, 35, F('shelter-l')); prop(41, 35, F('shelter-r'));
prop(39, 35, F('bus-sign')); f.look(39, 35, 'bus-stop');

// ---- People ---------------------------------------------------------------------------------
f.person(33, 7, 'resident-phone', { facing: 'left', walk: [-6, 0] });
f.person(10, 9, 'professor', { facing: 'down' });
f.person(15, 18, 'student-runner', { facing: 'right', walk: [14, 0] });
f.person(27, 17, 'student-bench', { facing: 'down' });
f.person(37, 24, 'student-reading', { facing: 'left' });
f.person(50, 24, 'groundskeeper', { facing: 'down', wander: 3 });
f.person(55, 10, 'librarian', { facing: 'down', walk: [0, 6] });
f.person(43, 35, 'visitor-bus', { facing: 'left' });
f.person(8, 28, 'student-lawn', { facing: 'right', wander: 2 });

f.autoShade();

// ---- Labels ---------------------------------------------------------------------------------
f.label('School of Medicine', 9.5, 1, 9);
f.label('University Hospital', 31.5, 1, 10);
f.label('Library', 53.5, 1, 5);

f.write();
