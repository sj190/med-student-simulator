// Campus: the outdoor courtyard in front of the hospital. A public area: no attending, no beds.
// Run:  node scripts/floors/campus.mjs
// Output: public/assets/maps/campus-floor.tmj and public/assets/tiles/campus-props.png
//
// Layout. North (rows 0-5): building fronts seen from the courtyard: School of Medicine (west, red brick,
// locked for now) | University Hospital (centre; its main doors lead back into the lobby) | Library
// (east, sandstone, locked for now). Rows 6-7: sidewalk. Courtyard (rows 8-34): lawns, trees, paths,
// a fountain plaza, benches and lamps. Row 35: sidewalk with the shuttle stop; rows 36-38: the road.
// All tiles are drawn at full resolution (32 x 32 px; see docs/ART.md).

import { createFloor } from '../lib/floor-kit.mjs';
import { C, hd } from '../lib/pixels.mjs';
import { clip, line, mix, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';
import { OUTDOOR_ART, paversHD } from '../lib/outdoor-art.mjs';
import { pictureArtHD, pictureTiles } from '../lib/pictures.mjs';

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
  // the Emergency entrance: red canopy over sliding doors (4 x 1), the lower wall beside them, the ambulance
  ...pictureTiles('ed-canopy', 4, 1, true),
  ['ed-door-ll', false],
  ['ed-door-lr', false],
  ...pictureTiles('ambulance', 3, 2, true),
];

// ---------------------------------------------------------------------------------------------
// Art: every drawing is full resolution (hd: 32 x 32 px per tile; see docs/ART.md)
// ---------------------------------------------------------------------------------------------

const PAL = {
  hosp: { roof: '#6b7682', roofHi: '#8e9aa6', trim: '#c9d3d9', wall: '#eef2f4', wallShade: '#d3dbe2', glass: '#7fb4d6', glassHi: '#bfe0f2', frame: '#5d6773', base: '#9aa5b0', door: '#a8d4ea' },
  brick: { roof: '#5d4a44', roofHi: '#7a625a', trim: '#e8dccb', wall: '#a8553f', wallShade: '#8a4332', glass: '#6f9cc8', glassHi: '#a9c8e0', frame: '#f2ead8', base: '#7a6a5c', door: '#6b4a30' },
  stone: { roof: '#4f6b5a', roofHi: '#6f8f7a', trim: '#f2e6c8', wall: '#dcc89c', wallShade: '#c4ae80', glass: '#6f9cc8', glassHi: '#a9c8e0', frame: '#8a6d4f', base: '#a8946a', door: '#5d3f2a' },
};
const SHADE = '#0b0f1e';

/** Red brick: courses 4 px tall (3 brick + 1 mortar), bricks 8 px long, every other course shifted. */
function brickWall(d) {
  const bricks = ['#a8553f', '#b0614a', '#9e4d39', '#a55a42', '#b35b43'];
  const mortar = '#874434';
  d.r(0, 0, 32, 32, mortar);
  for (let y = 0; y < 32; y += 4) {
    const row = y / 4;
    const off = row % 2 ? 4 : 0;
    for (let bx = -off; bx < 32; bx += 8) {
      const k = ((bx + off) / 8) % 4; // same index for a brick cut by the tile edge
      const c = bricks[(k * 2 + row * 3) % bricks.length];
      d.r(bx, y, 7, 3, c);
      d.r(bx, y, 7, 1, tone(c, 0.12));
      d.p(bx + 6, y + 2, tone(c, -0.15));
    }
  }
  speckle(d, 0, 0, 32, 32, ['#923f2f', '#bd6a52'], 16, 21, 0.7);
}

/** Sandstone ashlar: courses 8 px tall, blocks 16 px long, every other course shifted. */
function stoneWall(d) {
  const tones = ['#dcc89c', '#d6c192', '#e1cea5', '#d9c597'];
  const joint = '#b8a274';
  d.r(0, 0, 32, 32, joint);
  for (let y = 0; y < 32; y += 8) {
    const row = y / 8;
    const off = row % 2 ? 8 : 0;
    for (let bx = -off; bx < 32; bx += 16) {
      const k = ((bx + off) / 16) % 2;
      const c = tones[(k * 2 + row) % tones.length];
      d.r(bx, y, 15, 7, c);
      d.r(bx, y, 15, 1, tone(c, 0.2));
      d.r(bx, y + 1, 1, 6, tone(c, 0.1));
      d.r(bx, y + 6, 15, 1, tone(c, -0.07));
    }
  }
  speckle(d, 0, 0, 32, 32, ['#c9b383', '#e8d8b4', '#cdb88a'], 30, 23, 0.8);
}

/** White hospital cladding panels, one per tile, with a shadowed seam at the tile edges. */
function hospWall(d, p) {
  d.r(0, 0, 32, 32, p.wall);
  speckle(d, 0, 0, 32, 32, ['#e2e8ec', '#f7f9fa'], 18, 25, 0.9);
  d.r(0, 0, 1, 32, p.wallShade);
  d.r(1, 0, 1, 32, '#ffffff', 0.7);
  d.r(31, 0, 1, 32, p.wallShade);
}

function wallBase(d, s, p) {
  if (s === 'brick') brickWall(d);
  else if (s === 'stone') stoneWall(d);
  else hospWall(d, p);
}

/**
 * A window: glass at x, y, w, h inside a frame fw px wide. top/bottom: draw that side of the frame
 * (off for windows that continue into the tile above or below). sill: a ledge under the window.
 * mullion / rail: a vertical / horizontal glazing bar through the middle.
 */
function windowHD(d, p, x, y, w, h, o = {}) {
  const fw = o.fw ?? 2;
  const top = o.top ?? true;
  const bottom = o.bottom ?? true;
  const fy0 = top ? y - fw : y;
  const fy1 = bottom ? y + h + fw : y + h;
  const fx0 = x - fw;
  const fw2 = w + fw * 2;
  const outline = tone(p.frame, -0.45);
  d.r(fx0 + 1, fy0 + 1, fw2, fy1 - fy0, SHADE, 0.12); // shadow on the wall
  d.r(fx0, fy0, fw2, fy1 - fy0, p.frame);
  d.r(fx0, fy0, 1, fy1 - fy0, outline);
  d.r(fx0 + fw2 - 1, fy0, 1, fy1 - fy0, outline);
  d.r(fx0 + 1, fy0 + (top ? 1 : 0), 1, fy1 - fy0 - (top ? 1 : 0) - (bottom ? 1 : 0), tone(p.frame, 0.3));
  if (top) { d.r(fx0, fy0, fw2, 1, outline); d.r(fx0 + 1, fy0 + 1, fw2 - 2, 1, tone(p.frame, 0.3)); }
  if (bottom) d.r(fx0, fy1 - 1, fw2, 1, outline);
  // glass: bright sky reflection at the top, darker room inside below
  const gy = o.gy ?? 0;
  const gh = o.gh ?? h;
  for (let j = 0; j < h; j++) d.r(x, y + j, w, 1, mix(p.glassHi, p.glass, Math.min(1, (j + gy) / gh)));
  if (top) d.r(x, y, w, 1, tone(p.glass, -0.3), 0.7); // frame shadow on the glass
  d.r(x + w - 1, y, 1, h, tone(p.glass, -0.2), 0.6);
  const g = clip(d, x, y, x + w - 1, y + h - 1);
  const span = gh + 8;
  for (let j = 0; j < h; j++) {
    const k = span - (j + gy);
    g.r(x + 2 + Math.round(k * 0.6), y + j, 3, 1, '#ffffff', 0.22);
    g.r(x + 7 + Math.round(k * 0.6), y + j, 1, 1, '#ffffff', 0.18);
  }
  if (o.mullion) {
    const mx = x + Math.floor(w / 2) - 1;
    d.r(mx, y, 2, h, p.frame);
    d.r(mx, y, 1, h, tone(p.frame, 0.3));
    d.r(mx + 2, y, 1, h, tone(p.glass, -0.3), 0.5);
  }
  if (o.rail) {
    const ry = y + Math.floor(h / 2) - 1;
    d.r(x, ry, w, 2, p.frame);
    d.r(x, ry, w, 1, tone(p.frame, 0.3));
    d.r(x, ry + 2, w, 1, tone(p.glass, -0.3), 0.5);
  }
  if (o.sill) {
    const sy = y + h + fw;
    d.r(fx0 - 2, sy, fw2 + 4, 2, p.trim);
    d.r(fx0 - 2, sy, fw2 + 4, 1, tone(p.trim, 0.3));
    d.r(fx0 - 2, sy + 1, fw2 + 4, 1, tone(p.trim, -0.18));
    d.r(fx0 - 1, sy + 2, fw2 + 4, 1, SHADE, 0.18);
  }
}

/** Shingles (pitched roofs) or a gravel flat roof (the hospital), rows y0..y1-1. */
function roofHD(d, s, p, y1 = 32) {
  const c = clip(d, 0, 0, 31, y1 - 1);
  if (s === 'hosp') {
    c.r(0, 0, 32, 32, p.roof);
    speckle(c, 0, 0, 32, y1, ['#626c78', '#76818c', p.roofHi], 70, 31, 0.8);
    return;
  }
  const shingles = [p.roof, tone(p.roof, 0.06), tone(p.roof, -0.06), mix(p.roof, p.roofHi, 0.3)];
  for (let y = 0; y < 32; y += 4) {
    const row = y / 4;
    const off = row % 2 ? 4 : 0;
    for (let bx = -off; bx < 32; bx += 8) {
      const k = ((bx + off) / 8) % 4;
      const col = shingles[(k * 3 + row) % shingles.length];
      c.r(bx, y, 8, 4, col);
      c.r(bx, y + 3, 8, 1, tone(p.roof, -0.3)); // lower edge of the shingle
      c.r(bx, y, 1, 3, tone(p.roof, -0.2));
      c.r(bx + 1, y, 6, 1, tone(col, 0.12));
    }
  }
  speckle(c, 0, 0, 32, y1, [p.roofHi, tone(p.roof, -0.2)], 24, 33 + s.length, 0.6);
}

const buildingArt = (s) => {
  const p = PAL[s];
  const brickSash = { mullion: true, rail: true, sill: true };
  return {
    roof: hd((d) => {
      roofHD(d, s, p);
      if (s === 'hosp') {
        // rooftop units: a fan box and an exhaust pipe
        softShadow(d, 13, 18, 9, 3);
        panel(d, 5, 7, 14, 10, '#8e9aa6', { outline: '#4f5966' });
        for (let x = 8; x < 17; x += 2) d.r(x, 9, 1, 6, '#5d6773');
      }
    }),
    eave: hd((d) => {
      wallBase(d, s, p);
      if (s === 'hosp') {
        roofHD(d, s, p, 15);
        // metal coping, then a fascia band
        d.r(0, 15, 32, 3, '#e3e8ed');
        d.r(0, 15, 32, 1, '#ffffff');
        d.r(0, 17, 32, 1, '#9aa5b0');
        d.r(0, 18, 32, 7, p.trim);
        d.r(0, 18, 32, 1, tone(p.trim, 0.3));
        d.r(0, 24, 32, 1, tone(p.trim, -0.25));
      } else {
        roofHD(d, s, p, 17);
        // gutter and cornice with dentils
        d.r(0, 16, 32, 3, '#6b7480');
        d.r(0, 16, 32, 1, '#9aa5b0');
        d.r(0, 19, 32, 4, p.trim);
        d.r(0, 19, 32, 1, tone(p.trim, 0.35));
        d.r(0, 22, 32, 1, tone(p.trim, -0.2));
        for (let x = 1; x < 32; x += 4) {
          d.r(x, 23, 2, 2, p.trim);
          d.p(x, 23, tone(p.trim, 0.3));
          d.r(x + 2, 23, 2, 2, tone(p.wall, -0.25));
        }
      }
      // shadow under the eave
      for (let i = 0; i < 6; i++) d.r(0, 25 + i, 32, 1, SHADE, 0.24 * (1 - i / 6));
    }),
    win: hd((d) => {
      wallBase(d, s, p);
      if (s === 'hosp') {
        windowHD(d, p, 2, 4, 28, 20, { mullion: true });
        // spandrel panel between floors
        d.r(0, 26, 32, 6, p.wallShade);
        d.r(0, 26, 32, 1, '#ffffff', 0.8);
        d.r(0, 31, 32, 1, tone(p.wallShade, -0.12));
        d.r(0, 26, 1, 6, tone(p.wallShade, -0.12));
        return;
      }
      if (s === 'brick') {
        // flat arch of upright bricks over the window
        d.r(8, 2, 16, 4, '#8f3f2f');
        for (let x = 8; x < 24; x += 2) { d.r(x, 2, 1, 4, '#b5604a'); d.p(x, 2, '#c47460'); }
        d.r(8, 5, 16, 1, '#6e3226');
      } else {
        // carved hood with a keystone
        d.r(7, 2, 18, 3, p.trim);
        d.r(7, 2, 18, 1, tone(p.trim, 0.4));
        d.r(7, 4, 18, 1, tone(p.trim, -0.2));
        d.r(14, 1, 4, 5, p.trim);
        d.r(14, 1, 4, 1, '#ffffff', 0.6);
        d.r(17, 2, 1, 4, tone(p.trim, -0.2));
        d.r(8, 5, 18, 1, SHADE, 0.15);
      }
      windowHD(d, p, 10, 8, 12, 15, brickSash);
    }),
    wall: hd((d) => {
      wallBase(d, s, p);
      if (s === 'stone') {
        // fluted column
        d.r(24, 0, 2, 32, SHADE, 0.15);
        d.r(8, 0, 16, 32, p.trim);
        d.r(8, 0, 1, 32, tone(p.trim, -0.35));
        d.r(23, 0, 1, 32, tone(p.trim, -0.35));
        d.r(9, 0, 2, 32, '#ffffff', 0.45);
        d.r(20, 0, 3, 32, tone(p.trim, -0.12));
        for (const x of [12, 15, 18]) { d.r(x, 0, 1, 32, tone(p.trim, -0.16)); d.r(x + 1, 0, 1, 32, '#ffffff', 0.35); }
      }
      if (s === 'hosp') {
        d.r(0, 26, 32, 6, p.wallShade);
        d.r(0, 26, 32, 1, '#ffffff', 0.8);
        d.r(0, 31, 32, 1, tone(p.wallShade, -0.12));
      }
    }),
    'base-win': hd((d) => {
      wallBase(d, s, p);
      // string course
      d.r(0, 0, 32, 3, p.trim);
      d.r(0, 0, 32, 1, tone(p.trim, 0.35));
      d.r(0, 2, 32, 1, tone(p.trim, -0.2));
      d.r(0, 3, 32, 1, SHADE, 0.15);
      if (s === 'hosp') windowHD(d, p, 2, 7, 28, 25, { mullion: true, bottom: false, gh: 36 });
      else windowHD(d, p, 9, 8, 14, 17, brickSash);
    }),
    base: hd((d) => {
      wallBase(d, s, p);
      // plinth
      d.r(0, 16, 32, 16, p.base);
      d.r(0, 16, 32, 1, tone(p.base, 0.3));
      d.r(0, 17, 32, 1, tone(p.base, 0.12));
      d.r(0, 30, 32, 2, tone(p.base, -0.3));
      if (s !== 'hosp') {
        d.r(0, 23, 32, 1, tone(p.base, -0.18));
        for (const [x, y] of [[15, 17], [31, 17], [7, 24], [23, 24]]) d.r(x, y, 1, 6, tone(p.base, -0.18));
      }
      speckle(d, 0, 18, 32, 12, [tone(p.base, -0.1), tone(p.base, 0.1)], 22, 41 + s.length, 0.8);
      if (s === 'hosp') windowHD(d, p, 2, 2, 28, 12, { mullion: true, gy: 26, gh: 36 });
      else windowHD(d, p, 10, 3, 12, 8, { mullion: true });
    }),
    'door-ul': hd((d) => doorHD(d, s, p, true, true)),
    'door-ur': hd((d) => doorHD(d, s, p, false, true)),
    'door-ll': hd((d) => doorHD(d, s, p, true, false)),
    'door-lr': hd((d) => doorHD(d, s, p, false, false)),
    sign: hd((d) => {
      wallBase(d, s, p);
      d.r(0, 0, 32, 3, p.trim);
      d.r(0, 0, 32, 1, tone(p.trim, 0.35));
      d.r(0, 2, 32, 1, tone(p.trim, -0.2));
      const board = s === 'hosp' ? '#2d4a6b' : s === 'brick' ? '#f2ead8' : '#2f4f3c';
      const ink = s === 'brick' ? '#6e2a20' : s === 'hosp' ? '#f5f7f9' : '#e9cf7a';
      d.r(2, 8, 30, 16, SHADE, 0.2);
      panel(d, 1, 6, 30, 16, board, { outline: tone(board, -0.5) });
      // emblem: a cross (hospital), a shield (school), an open book (library)
      if (s === 'hosp') {
        d.r(5, 11, 8, 6, '#f5f7f9');
        d.r(7, 9, 4, 10, '#f5f7f9');
        d.r(8, 10, 2, 8, '#d94b4b');
        d.r(6, 13, 6, 2, '#d94b4b');
      } else if (s === 'brick') {
        d.r(5, 9, 8, 7, '#8a3a2c');
        d.r(6, 16, 6, 2, '#8a3a2c');
        d.r(7, 18, 4, 1, '#8a3a2c');
        d.r(6, 10, 3, 5, '#b8564a');
        d.r(8, 10, 2, 7, '#e9c46a');
      } else {
        d.r(4, 11, 5, 7, '#f2e6c8');
        d.r(9, 11, 5, 7, '#e8dab6');
        d.r(9, 11, 1, 7, '#8a6d4f');
        for (const y of [13, 15]) { d.r(5, y, 3, 1, '#8a6d4f'); d.r(10, y, 3, 1, '#8a6d4f'); }
      }
      // lettering
      for (const [y, w] of [[10, 13], [14, 15], [18, 10]]) {
        let x = 16;
        while (x < 16 + w) { const lw = 2 + ((x + y) % 3); d.r(x, y, Math.min(lw, 16 + w - x), 2, ink); x += lw + 1; }
      }
      for (const [x, y] of [[3, 8], [28, 8], [3, 19], [28, 19]]) d.p(x, y, '#c9a24a');
    }),
  };
};

/** Double door, one leaf: left/right, upper/lower row. The leaves meet at the tiles' shared edge. */
function doorHD(d, s, p, left, upper) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  wallBase(d, s, p);
  if (s === 'hosp') {
    // aluminium frame around automatic sliding doors (they stand open: see openDoor)
    if (upper) {
      d.r(0, 0, 32, 3, p.trim);
      d.r(0, 0, 32, 1, tone(p.trim, 0.35));
      d.r(X(1, 31), 5, 31, 1, SHADE, 0.15);
      d.r(X(0, 32), 4, 32, 7, p.frame);
      d.r(X(0, 32), 4, 32, 1, tone(p.frame, 0.3));
      d.r(X(0, 32), 10, 32, 1, tone(p.frame, -0.35));
      if (left) { d.r(27, 6, 5, 3, '#2a313d'); d.p(29, 7, '#44d17a'); } // door sensor
      // the lobby seen through the open doorway
      vgrad(d, X(10, 22), 11, 22, 21, '#b9b1a2', '#d8cfbe');
      d.r(X(10, 22), 11, 22, 2, SHADE, 0.2);
      d.r(X(14, 10), 16, 10, 1, '#fff6d8', 0.7); // ceiling lights inside
      // the leaf slid aside
      d.r(X(2, 8), 11, 8, 21, p.door);
      vgrad(d, X(3, 6), 11, 6, 21, '#d3eef9', p.door);
      d.r(X(2, 1), 11, 1, 21, tone(p.frame, 0.25));
      d.r(X(9, 1), 11, 1, 21, p.frame);
      for (let i = 0; i < 6; i++) d.p(X(4 + Math.floor(i / 2)), 24 - i * 2, '#ffffff', 0.6);
      d.r(X(0, 2), 4, 2, 28, p.frame);
      d.r(X(0, 1), 4, 1, 28, tone(p.frame, left ? 0.3 : -0.35));
    } else {
      // closed glass leaves (not used on the map: the hospital's doors stand open)
      d.r(X(0, 32), 0, 32, 32, p.frame);
      d.r(X(2, 30), 0, 30, 29, p.door);
      vgrad(d, X(2, 30), 0, 30, 29, p.door, tone(p.door, -0.15));
      d.r(X(31), 0, 1, 29, p.frame);
      d.r(X(4, 24), 12, 24, 2, '#ffffff', 0.4);
      d.r(X(0, 32), 29, 32, 3, '#9aa5b0');
      d.r(X(0, 32), 29, 32, 1, '#c9d3d9');
    }
    return;
  }
  const frame = p.frame;
  const fo = tone(frame, -0.45);
  const leaf = p.door;
  const lo = tone(leaf, -0.4);
  if (upper) {
    // surround (frame and transom light)
    d.r(X(3, 29), 8, 29, 24, SHADE, 0.15);
    d.r(X(2, 30), 6, 30, 26, frame);
    d.r(X(2, 30), 6, 30, 1, fo);
    d.r(X(2), 6, 1, 26, fo);
    d.r(X(3, 29), 7, 29, 1, tone(frame, 0.3));
    d.r(X(3), 7, 1, 25, tone(frame, left ? 0.3 : -0.2));
    d.r(X(5, 27), 9, 27, 4, p.glassHi);
    d.r(X(5, 27), 11, 27, 2, p.glass);
    for (const x of [11, 18, 25]) d.r(X(x), 9, 1, 4, frame);
    d.r(X(5, 27), 13, 27, 2, frame);
    d.r(X(5, 27), 14, 27, 1, fo);
  } else {
    d.r(X(2, 30), 0, 30, 32, frame);
    d.r(X(2), 0, 1, 29, fo);
    d.r(X(3), 0, 1, 29, tone(frame, left ? 0.3 : -0.2));
  }
  // the leaf
  const y0 = upper ? 15 : 0;
  const y1 = upper ? 32 : 29;
  d.r(X(5, 27), y0, 27, y1 - y0, leaf);
  d.r(X(5), y0, 1, y1 - y0, lo);
  d.r(X(6), y0, 1, y1 - y0, tone(leaf, left ? 0.2 : -0.1));
  d.r(X(31), y0, 1, y1 - y0, left ? lo : tone(leaf, 0.12)); // the seam where the leaves meet
  // a raised panel (glazed in the upper half)
  const py = upper ? 18 : 2;
  const ph = upper ? 14 : 20;
  d.r(X(9, 18), py, 18, ph, tone(leaf, -0.18));
  d.r(X(10, 16), py + 1, 16, upper ? ph - 1 : ph - 2, tone(leaf, 0.08));
  d.r(X(10, 16), py + 1, 16, 1, tone(leaf, 0.25));
  d.r(X(10, 1), py + 1, 1, ph - 2, tone(leaf, 0.25));
  if (upper) {
    vgrad(d, X(11, 14), 20, 14, 12, p.glassHi, p.glass);
    d.r(X(17, 2), 20, 2, 12, leaf);
    for (let i = 0; i < 5; i++) d.p(X(12 + i), 28 - i * 2, '#ffffff', 0.5);
  } else {
    d.r(X(10, 16), py + ph - 2, 16, 1, tone(leaf, -0.28));
    // brass pull handle near the meeting edge
    d.r(X(27, 2), 3, 2, 8, '#a8873a');
    d.r(X(27, 1), 3, 1, 8, '#f2d27a');
    // stone step
    d.r(0, 29, 32, 3, '#b8b0a2');
    d.r(0, 29, 32, 1, '#d6cfc2');
    d.r(0, 31, 32, 1, '#8f877a');
    d.r(X(5, 27), 29, 27, 1, SHADE, 0.25);
  }
}

// ---------------------------------------------------------------------------------------------
// Ground
// ---------------------------------------------------------------------------------------------
function asphalt(d) {
  d.r(0, 0, 32, 32, '#4a4f57');
  speckle(d, 0, 0, 32, 32, ['#3f444b', '#575d66', '#43484f'], 110, 77);
  speckle(d, 0, 0, 32, 32, ['#6b727c'], 14, 79, 0.8);
}

const ground = {
  plaza: hd((d) => {
    paversHD(d, '#cfc4b0', '#ada08a', '#e0d6c4', 8);
    d.r(0, 0, 32, 32, '#c9a77c', 0.12);
  }),
  sidewalk: hd((d) => {
    d.r(0, 0, 32, 32, '#c3c7cb');
    speckle(d, 0, 0, 32, 32, ['#b2b8be', '#cfd3d6', '#babfc4'], 60, 5, 0.9);
    // one concrete slab per tile: lit top-left edge, joint at the bottom-right
    d.r(0, 0, 32, 1, '#d8dce0');
    d.r(0, 0, 1, 32, '#d8dce0');
    d.r(0, 30, 32, 2, '#a5abb1');
    d.r(30, 0, 2, 32, '#a5abb1');
    d.r(0, 31, 32, 1, '#949aa1');
    d.r(31, 0, 1, 32, '#949aa1');
  }),
  road: hd(asphalt),
  'road-line': hd((d) => {
    asphalt(d);
    d.r(4, 14, 18, 4, '#e9c46a');
    d.r(4, 14, 18, 1, '#f2d68a');
    speckle(d, 4, 14, 18, 4, ['#c9a750', '#4a4f57'], 9, 81, 0.6);
  }),
  curb: hd((d) => {
    asphalt(d);
    // granite curb stones (16 px long), the face, then a shaded gutter
    d.r(0, 0, 32, 5, '#b3b9bf');
    d.r(0, 0, 32, 1, '#d3d8dc');
    speckle(d, 0, 1, 32, 4, ['#a3a9b0', '#c3c8cd'], 16, 83);
    d.r(0, 5, 32, 3, '#878d94');
    d.r(0, 5, 32, 1, '#9aa0a6');
    for (const x of [15, 31]) d.r(x, 0, 1, 8, '#6b7178');
    d.r(0, 8, 32, 1, '#2f343a');
    d.r(0, 9, 32, 3, '#000000', 0.18);
  }),
};

// ---------------------------------------------------------------------------------------------
// Fountain: 4 x 4 tiles. Corners and edges come from a 96 x 96 basin cut 3 x 3 (the middle edge pieces
// repeat); the four centre tiles share a bowl and a jet centred where they meet.
// ---------------------------------------------------------------------------------------------
function fountainHD(d, part) {
  const centre = part.startsWith('c');
  const col = centre ? 1 : part.includes('l') ? 0 : part.includes('r') ? 2 : 1;
  const row = centre ? 1 : part.endsWith('-t') || part.endsWith('tl') || part.endsWith('tr') ? 0 : part.endsWith('-b') || part.endsWith('bl') || part.endsWith('br') ? 2 : 1;
  const ox = col * 32;
  const oy = row * 32;
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const vx = ox + x;
    const vy = oy + y;
    const dx = vx + 0.5 - 48;
    const dy = vy + 0.5 - 48;
    // a rounded square: the middle pieces are its straight sides, the corners are rounded
    const ex = Math.max(0, Math.abs(dx) - 16);
    const ey = Math.max(0, Math.abs(dy) - 16);
    const r = 16 + Math.max(ex, ey) * 0.3 + Math.hypot(ex, ey) * 0.7;
    if (r < 26) {
      let c = '#5aa0cc';
      if (r > 22.5) c = dx + dy < 0 ? '#4583ad' : '#4f93bf'; // the rim shades the water near it
      else if (r > 19) c = '#5397c4';
      d.p(x, y, c);
      if ((vx * 7 + vy * 13) % 61 === 0) d.r(x, y, 3, 1, '#7dbbe0');
      if ((vx * 11 + vy * 5) % 97 === 0) d.r(x, y, 2, 1, '#d3eef9', 0.8);
    } else if (r < 27.2) d.p(x, y, '#8e99a5'); // inner lip
    else if (r < 31) d.p(x, y, r < 28.4 ? '#eef1f4' : dx + dy > 10 ? '#c9d0d6' : '#dde2e7'); // rim top
    else if (r < 32.2) d.p(x, y, '#9aa5b0');
    else if (r < 33.2 + 1.4 * Math.min(1, Math.max(0, dy / 24))) d.p(x, y, r < 33.2 ? '#7d8794' : '#6b7682'); // outer face, seen at the front
    else if (r < 37 && dx + dy > -6) d.p(x, y, SHADE, 0.14);
  }
  if (!centre) return;
  const qx = part.endsWith('l') ? 32 : 0;
  const qy = part.includes('t') ? 32 : 0;
  // ripples spreading from the bowl
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const dist = Math.hypot(x + 0.5 - qx, (y + 0.5 - qy) / 0.72);
    for (const rr of [17, 23]) if (Math.abs(dist - rr) < 0.55) d.p(x, y, '#8fc7e6', 0.75);
  }
  // the bowl on its pedestal
  d.ellipse(qx + 2, qy + 3, 13, 9.5, SHADE, 0.18);
  d.ellipse(qx, qy, 12.5, 9, '#7d8794');
  d.ellipse(qx, qy - 0.5, 11.5, 8, '#dde2e7');
  d.ellipse(qx - 0.5, qy - 1.5, 10, 6.5, '#eef1f4');
  d.ellipse(qx, qy - 1, 8.5, 5.5, '#8e99a5');
  d.ellipse(qx, qy - 0.6, 8, 5, '#6fb4dc');
  d.ellipse(qx - 1.5, qy - 2, 4, 2, '#a8d8f0');
  d.ellipse(qx, qy + 4.5, 9, 2.6, '#b8c0c9', 0.6);
  // spout and jet (drawn only in the top two centre tiles)
  if (qy === 32) {
    d.r(qx - 2, 23, 4, 7, '#9aa5b0');
    d.r(qx - 2, 23, 1, 7, '#eef1f4');
    d.r(qx + 1, 23, 1, 7, '#7d8794');
    d.r(qx - 1, 6, 2, 17, '#d3eef9');
    d.r(qx - 1, 6, 1, 17, '#ffffff', 0.9);
    d.r(qx - 2, 9, 1, 12, '#a8d8f0', 0.8);
    d.r(qx + 1, 9, 1, 12, '#a8d8f0', 0.8);
    // spray falling back into the bowl
    for (const [x, y] of [[-3, 6], [2, 5], [-5, 9], [4, 8], [-6, 13], [5, 12], [-7, 17], [6, 16], [-7, 21], [7, 20], [-4, 4], [1, 3]]) {
      d.p(qx + x, y, '#ffffff');
      d.p(qx + x, y + 1, '#a8d8f0', 0.8);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Furniture and odds and ends
// ---------------------------------------------------------------------------------------------
const IRON = '#2a313d';
const IRON_LIT = '#4a5568';

function bikeRack(d, left) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  softShadow(d, left ? 19 : 13, 28, 16, 2);
  // a ground rail and three hoops
  d.r(X(0, 32), 26, 32, 2, '#7d8794');
  d.r(X(0, 32), 26, 32, 1, '#b8c0c9');
  for (const x of [4, 16, 28]) {
    d.r(X(x, 2), 12, 2, 14, '#7d8794');
    d.r(X(x, 1), 12, 1, 14, '#c9d0d6');
    d.r(X(x - 1, 4), 11, 4, 2, '#7d8794');
    d.r(X(x - 1, 4), 11, 4, 1, '#c9d0d6');
  }
  if (!left) return;
  // one red bicycle parked in the first hoop
  for (const cx of [9, 24]) { // wheels: tyres, spokes, hubs
    for (let y = 14; y <= 28; y++) for (let x = cx - 7; x <= cx + 7; x++) {
      const r = Math.hypot(x + 0.5 - cx, y + 0.5 - 21);
      if (r <= 6.6 && r >= 5.1) d.p(x, y, r > 6 ? '#1f2633' : '#3b4455');
    }
    line(d, cx - 4, 21, cx + 4, 21, '#9aa5b0', 0.7);
    line(d, cx, 17, cx, 25, '#9aa5b0', 0.7);
    d.r(cx - 1, 20, 2, 2, '#c9d0d6');
  }
  // frame
  line(d, 9, 21, 15, 21, '#d94b4b');
  line(d, 15, 21, 13, 13, '#d94b4b');
  line(d, 9, 21, 13, 13, '#d94b4b');
  line(d, 13, 13, 22, 13, '#d94b4b');
  line(d, 15, 21, 22, 13, '#d94b4b');
  line(d, 22, 12, 24, 21, '#a83a3a');
  line(d, 10, 22, 14, 22, '#a83a3a');
  d.r(11, 11, 5, 2, '#1f2633'); // saddle
  d.r(11, 11, 4, 1, '#4a5568');
  d.r(21, 10, 5, 1, '#1f2633'); // handlebar
  d.r(24, 9, 2, 2, '#1f2633');
}

function picnic(d, left) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  const top = '#c9a77c';
  softShadow(d, left ? 20 : 12, 28, 17, 3);
  // far bench, table top in three planks, near bench
  d.r(X(3, 29), 3, 29, 4, C.woodDark);
  d.r(X(3, 29), 3, 29, 1, C.wood);
  for (const [y, c] of [[9, top], [13, '#c29f73'], [17, top]]) {
    d.r(X(2, 30), y, 30, 4, c);
    d.r(X(2, 30), y, 30, 1, '#dcc09a');
    d.r(X(2, 30), y + 3, 30, 1, C.wood);
  }
  d.r(X(2, 1), 9, 1, 12, '#dcc09a');
  d.r(X(2, 30), 21, 30, 2, C.woodDark);
  for (const x of [8, 20]) d.p(X(x), 11, C.woodDeep); // bolts
  d.r(X(5, 2), 23, 2, 6, C.woodDeep); // legs
  d.r(X(3, 29), 24, 29, 4, C.wood);
  d.r(X(3, 29), 24, 29, 1, '#dcc09a');
  d.r(X(3, 29), 27, 29, 1, C.woodDeep);
}

function shelterRoof(d, left) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  // a blue metal canopy with frosted panels, seen from below the front edge
  d.r(X(0, 32), 12, 32, 15, '#2f5f8a');
  d.r(X(0, 32), 12, 32, 2, '#4a7fb0');
  d.r(X(0, 32), 14, 32, 10, '#a8d4ea', 0.3);
  for (const x of [10, 21]) d.r(X(x), 14, 1, 10, '#1f3f5f', 0.6);
  d.r(X(0, 32), 24, 32, 3, '#1f3f5f');
  d.r(X(0, 32), 24, 32, 1, '#3f6f9a');
  d.r(X(0, 4), 12, 4, 20, '#1f3f5f'); // post
  d.r(X(0, 1), 12, 1, 20, left ? '#3f6f9a' : '#16304a');
}

function shelter(d, left) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  softShadow(d, left ? 20 : 12, 29, 16, 2);
  d.r(X(0, 4), 0, 4, 29, '#1f3f5f'); // post
  d.r(X(0, 1), 0, 1, 29, left ? '#3f6f9a' : '#16304a');
  // glass back panel
  d.r(X(4, 28), 0, 28, 14, '#a8d4ea', 0.35);
  d.r(X(4, 28), 0, 28, 2, '#7d8794');
  d.r(X(4, 28), 13, 28, 1, '#7d8794');
  for (let i = 0; i < 5; i++) d.p(X(8 + i), 10 - i * 2, '#ffffff', 0.6);
  // bench
  panel(d, X(4, 28), 16, 28, 5, '#9aa5b0', { outline: '#5d6773', light: '#c9d0d6' });
  d.r(X(10, 2), 21, 2, 7, '#4a5568');
  d.r(X(24, 2), 21, 2, 7, '#4a5568');
  if (left) { // timetable
    panel(d, 17, 2, 11, 9, '#ffffff', { outline: '#7d8794' });
    d.r(19, 4, 7, 1, '#2f5f8a');
    for (const y of [6, 8]) d.r(19, y, 6, 1, '#b8c0c9');
  }
}

/** The hospital's sliding doors, open: walk in. Drawn on the floor layer. */
function openDoor(d, left) {
  const p = PAL.hosp;
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  // the lobby floor seen inside, in shadow under the canopy
  d.r(0, 0, 32, 20, '#d9d1c2');
  for (const x of [0, 16]) d.r(x, 0, 1, 20, '#c6bdac');
  d.r(0, 9, 32, 1, '#c6bdac');
  vgrad(d, 0, 0, 32, 20, '#000000', '#000000', 0.18);
  for (let i = 0; i < 6; i++) d.r(0, i, 32, 1, SHADE, 0.12 * (1 - i / 6));
  // floor track, then the entrance mat
  d.r(0, 20, 32, 2, '#b8c0c9');
  d.r(0, 20, 32, 1, '#e1e6eb');
  d.r(0, 22, 32, 10, '#4a5466');
  for (let y = 23; y < 31; y += 2) d.r(X(1, 31), y, 31, 1, '#5d6773');
  d.r(0, 31, 32, 1, '#3b4455');
  // frame post and the leaf slid aside
  d.r(X(2, 8), 0, 8, 21, p.door);
  vgrad(d, X(3, 6), 0, 6, 21, p.door, '#d3eef9');
  d.r(X(9, 1), 0, 1, 21, p.frame);
  d.r(X(2, 8), 21, 8, 1, SHADE, 0.2);
  for (let i = 0; i < 5; i++) d.p(X(4 + Math.floor(i / 2)), 16 - i * 2, '#ffffff', 0.6);
  d.r(X(0, 2), 0, 2, 32, p.frame);
  d.r(X(0, 1), 0, 1, 32, tone(p.frame, left ? 0.3 : -0.35));
}

const ART = {
  ...ground,
  ...Object.fromEntries(STYLES.flatMap((s) => Object.entries(buildingArt(s)).map(([k, fn]) => [`${s}-${k}`, fn]))),
  ...OUTDOOR_ART,
  'lamp-base': hd((d) => {
    softShadow(d, 18, 28, 7, 2);
    // a cast-iron post on a flared foot
    d.r(14, 0, 4, 24, IRON);
    d.r(14, 0, 1, 24, IRON_LIT);
    d.r(17, 0, 1, 24, '#1f2633');
    d.r(13, 8, 6, 2, IRON);
    d.r(13, 8, 6, 1, IRON_LIT);
    d.r(12, 22, 8, 3, IRON);
    d.r(12, 22, 8, 1, IRON_LIT);
    d.r(10, 25, 12, 4, IRON);
    d.r(10, 25, 12, 1, IRON_LIT);
    d.r(10, 25, 1, 4, IRON_LIT);
    d.r(10, 28, 12, 1, '#1f2633');
  }),
  'lamp-head': hd((d) => {
    d.ellipse(16, 15, 13, 10, '#fff2b0', 0.12); // glow
    d.ellipse(16, 15, 9, 7, '#fff2b0', 0.12);
    d.r(14, 22, 4, 10, IRON);
    d.r(14, 22, 1, 10, IRON_LIT);
    d.r(17, 22, 1, 10, '#1f2633');
    // lantern: cap, glass box with a warm light, collar
    d.r(15, 2, 2, 3, IRON);
    d.r(12, 5, 8, 2, IRON);
    d.r(10, 7, 12, 2, IRON);
    d.r(10, 7, 12, 1, IRON_LIT);
    d.r(11, 9, 10, 11, '#fff2b0');
    d.r(12, 10, 4, 9, '#fffbe0');
    d.r(11, 9, 1, 11, IRON);
    d.r(20, 9, 1, 11, IRON);
    d.r(15, 9, 2, 11, IRON, 0.8);
    d.r(11, 19, 10, 3, IRON);
    d.r(11, 19, 10, 1, IRON_LIT);
  }),
  bin: hd((d) => {
    softShadow(d, 18, 29, 9, 2);
    // slatted park bin with a domed lid
    panel(d, 8, 9, 16, 20, '#3f6f5a', { outline: '#223d31', light: '#4f8a6f', dark: '#2f5444' });
    for (const x of [12, 16, 20]) { d.r(x, 11, 1, 16, '#2f5444'); d.r(x + 1, 11, 1, 16, '#4f8a6f', 0.6); }
    d.r(9, 26, 14, 1, '#2f5444');
    d.ellipse(16, 9, 9, 3.5, '#223d31');
    d.ellipse(16, 8.5, 8, 2.8, '#4f8a6f');
    d.ellipse(14.5, 7.5, 4, 1.2, '#6fa58a');
    d.r(12, 9, 8, 2, '#18291f'); // slot
  }),
  'bike-rack-l': hd((d) => bikeRack(d, true)),
  'bike-rack-r': hd((d) => bikeRack(d, false)),
  'picnic-l': hd((d) => picnic(d, true)),
  'picnic-r': hd((d) => picnic(d, false)),
  'fountain-tl': hd((d) => fountainHD(d, 'tl')),
  'fountain-t': hd((d) => fountainHD(d, '-t')),
  'fountain-tr': hd((d) => fountainHD(d, 'tr')),
  'fountain-l': hd((d) => fountainHD(d, 'l')),
  'fountain-ctl': hd((d) => fountainHD(d, 'ctl')),
  'fountain-ctr': hd((d) => fountainHD(d, 'ctr')),
  'fountain-cbl': hd((d) => fountainHD(d, 'cbl')),
  'fountain-cbr': hd((d) => fountainHD(d, 'cbr')),
  'fountain-r': hd((d) => fountainHD(d, 'r')),
  'fountain-bl': hd((d) => fountainHD(d, 'bl')),
  'fountain-b': hd((d) => fountainHD(d, '-b')),
  'fountain-br': hd((d) => fountainHD(d, 'br')),
  'shelter-roof-l': hd((d) => shelterRoof(d, true)),
  'shelter-roof-r': hd((d) => shelterRoof(d, false)),
  'shelter-l': hd((d) => shelter(d, true)),
  'shelter-r': hd((d) => shelter(d, false)),
  'bus-sign': hd((d) => {
    softShadow(d, 18, 29, 6, 2);
    d.r(15, 10, 3, 19, '#7d8794');
    d.r(15, 10, 1, 19, '#c9d0d6');
    d.r(13, 27, 7, 2, '#5d6773');
    panel(d, 6, 0, 21, 13, '#2f5f8a', { outline: '#1a3550', light: '#4a7fb0' });
    // a little white bus
    d.r(10, 3, 13, 6, '#ffffff');
    d.r(11, 4, 3, 2, '#2f5f8a');
    d.r(15, 4, 3, 2, '#2f5f8a');
    d.r(19, 4, 3, 2, '#2f5f8a');
    d.r(10, 7, 13, 1, '#d3dde6');
    d.r(12, 9, 2, 2, '#1a3550');
    d.r(19, 9, 2, 2, '#1a3550');
  }),
  'map-board': hd((d) => {
    softShadow(d, 18, 29, 14, 2);
    for (const x of [4, 24]) { d.r(x, 18, 4, 11, '#3b4455'); d.r(x, 18, 1, 11, '#5d6773'); }
    panel(d, 1, 0, 30, 20, '#2d4a6b', { outline: '#172a3f', light: '#46698f' });
    d.r(3, 2, 26, 16, '#cfe3c2');
    speckle(d, 3, 2, 26, 16, ['#bfd8b0'], 20, 87);
    // the three buildings along the top, the paths, the fountain, "you are here"
    d.r(4, 3, 7, 4, '#a8553f');
    d.r(12, 2, 8, 5, '#eef2f4');
    d.r(12, 6, 8, 1, '#9aa5b0');
    d.r(21, 3, 7, 4, '#dcc89c');
    d.r(15, 7, 3, 11, '#e8dfcc');
    d.r(3, 11, 26, 2, '#e8dfcc');
    d.r(7, 7, 2, 4, '#e8dfcc');
    d.r(24, 7, 2, 4, '#e8dfcc');
    d.ellipse(16.5, 12, 3, 2.5, '#e8dfcc');
    d.ellipse(16.5, 12, 2, 1.5, '#6fb4dc');
    for (const [x, y] of [[6, 14], [10, 15], [23, 14], [27, 15], [5, 9]]) d.ellipse(x, y, 1.4, 1.4, '#5a9a48');
    d.r(16, 15, 2, 2, C.red);
    d.p(16, 15, '#ff8a8a');
    d.r(17, 3, 2, 3, '#d94b4b');
    d.r(16, 4, 4, 1, '#d94b4b');
  }),
  'notice-board': hd((d) => {
    softShadow(d, 18, 29, 14, 2);
    for (const x of [4, 24]) { d.r(x, 18, 4, 11, C.woodDark); d.r(x, 18, 1, 11, C.woodLight); }
    panel(d, 1, 0, 30, 20, C.woodDark, { outline: C.woodDeep, light: C.wood });
    d.r(3, 2, 26, 16, '#c9a77c');
    speckle(d, 3, 2, 26, 16, ['#b8956a', '#d6b88f'], 40, 89);
    // flyers pinned up
    for (const [x, y, w, h, c] of [[5, 3, 6, 7, '#ffffff'], [13, 4, 6, 5, '#f2c94c'], [21, 3, 6, 6, '#e07aa0'], [7, 11, 7, 6, '#9fd3f0'], [17, 11, 6, 6, '#ffffff']]) {
      d.r(x + 1, y + 1, w, h, SHADE, 0.15);
      d.r(x, y, w, h, c);
      d.r(x + 1, y + 2, w - 2, 1, tone(c, -0.3));
      d.r(x + 1, y + 4, w - 3, 1, tone(c, -0.3));
      d.p(x + Math.floor(w / 2), y, C.red);
    }
  }),
  bollard: hd((d) => {
    softShadow(d, 18, 28, 6, 2);
    d.r(12, 10, 8, 18, '#4a5568');
    d.r(12, 10, 2, 18, '#6b7682');
    d.r(18, 10, 2, 18, '#2a313d');
    d.ellipse(16, 10, 4, 2.5, '#6b7682');
    d.ellipse(15.5, 9.5, 2.5, 1.3, '#8e9aa6');
    d.r(12, 14, 8, 3, '#e9c46a');
    d.r(12, 14, 2, 3, '#f2d68a');
    d.r(18, 14, 2, 3, '#b8963f');
    d.r(12, 26, 8, 2, '#2a313d');
  }),
  'door-ll-open': hd((d) => openDoor(d, true)),
  'door-lr-open': hd((d) => openDoor(d, false)),
  ...pictureArtHD('ed-canopy', 4, 1, edCanopy, (d, c) => {
    if (c === 1 || c === 2) doorHD(d, 'hosp', PAL.hosp, c === 1, true);
    else hospWall(d, PAL.hosp);
  }),
  'ed-door-ll': hd((d) => { openDoor(d, true); redMat(d); }),
  'ed-door-lr': hd((d) => { openDoor(d, false); redMat(d); }),
  ...pictureArtHD('ambulance', 3, 2, ambulance),
};

/** A red mat in front of the Emergency doors. */
function redMat(d) {
  d.r(0, 23, 32, 8, '#a83a34');
  for (let y = 24; y < 31; y += 2) d.r(0, y, 32, 1, '#c14a42');
}

/** Letters 5 px tall for painted signs (only the ones used). */
const SIGN = { E: ['111', '100', '110', '100', '111'], M: ['10001', '11011', '10101', '10001', '10001'], R: ['110', '101', '110', '101', '101'], G: ['0111', '1000', '1011', '1001', '0111'], N: ['1001', '1101', '1011', '1001', '1001'], C: ['011', '100', '100', '100', '011'], Y: ['101', '101', '010', '010', '010'], A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], U: ['101', '101', '101', '101', '111'], L: ['100', '100', '100', '100', '111'] };
function signText(P, text, x, y, c, k = 1) {
  for (const ch of text) {
    const g = SIGN[ch];
    g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') P.r(x + i * k, y + j * k, k, k, c); }));
    x += (g[0].length + 1) * k;
  }
}

/** The red canopy with EMERGENCY on it, over the sliding doors (128 x 32 px). */
function edCanopy(P) {
  P.r(2, 13, 124, 3, SHADE, 0.22); // shadow on the wall
  P.r(0, 0, 128, 13, '#c8443c');
  P.r(0, 0, 128, 1, '#e8837b');
  P.r(0, 1, 128, 1, '#d95f56');
  P.r(0, 12, 128, 1, '#8c2a25');
  P.r(0, 0, 1, 13, '#8c2a25'); P.r(127, 0, 1, 13, '#8c2a25');
  signText(P, 'EMERGENCY', 27, 2, '#ffffff', 2);
  for (const x of [8, 112]) { P.r(x, 4, 8, 2, '#ffffff'); P.r(x + 3, 1, 2, 8, '#ffffff'); }
  // posts at both ends
  for (const x of [3, 122]) { P.r(x, 13, 3, 19, '#5d6773'); P.r(x, 13, 1, 19, '#8e9aa6'); }
}

/** A parked ambulance seen from the side, facing right (96 x 64 px). */
function ambulance(P) {
  const ink = '#2a313d';
  P.r(5, 57, 88, 5, '#000000', 0.18);
  // box
  P.r(3, 9, 64, 46, ink);
  P.r(4, 10, 62, 44, '#f4f7f9');
  P.r(4, 10, 62, 2, '#ffffff');
  P.r(4, 46, 62, 8, '#d3dbe2');
  // cab
  P.r(66, 21, 22, 34, ink);
  P.r(66, 22, 21, 32, '#f4f7f9');
  P.r(86, 34, 7, 21, ink);
  P.r(86, 35, 6, 19, '#e6ecf0');
  P.r(66, 46, 26, 8, '#d3dbe2');
  P.r(69, 24, 15, 13, ink); // window
  P.r(70, 25, 13, 11, '#8fc3dd');
  P.r(70, 25, 13, 3, '#c5e5f2');
  for (let i = 0; i < 6; i++) P.p(73 + i, 34 - i, '#ffffff', 0.7);
  P.r(84, 26, 2, 11, ink);
  P.r(74, 40, 5, 1, '#8a97a2'); // door handle
  P.r(67, 38, 1, 16, '#b8c2ca');
  // red stripe and the cross
  P.r(4, 36, 88, 5, '#d0453a');
  P.r(4, 36, 88, 1, '#ea7a70');
  P.r(4, 43, 88, 2, '#2f6fb0');
  P.r(13, 16, 5, 15, '#d0453a'); P.r(8, 21, 15, 5, '#d0453a');
  signText(P, 'AMBULANCE', 27, 21, '#2f4a6b');
  P.r(28, 28, 30, 1, '#b8c2ca');
  // light bar, side lights
  P.r(68, 17, 14, 4, ink);
  P.r(69, 18, 6, 3, '#e8483f'); P.r(75, 18, 6, 3, '#4a90e2');
  P.r(69, 18, 2, 1, '#ffb3ab'); P.r(75, 18, 2, 1, '#bcdcff');
  P.r(7, 6, 8, 3, '#e8483f'); P.r(55, 6, 8, 3, '#4a90e2');
  P.r(90, 42, 3, 4, '#ffe9a0');
  P.r(3, 44, 2, 5, '#e8483f');
  // bumper and wheels
  P.r(86, 52, 8, 3, '#8a97a2');
  for (const x of [17, 76]) {
    P.ellipse(x, 55, 8, 8, ink);
    P.ellipse(x, 55, 5, 5, '#8a97a2');
    P.ellipse(x, 55, 2, 2, '#3b4455');
    P.p(x - 3, 52, '#c9d3d9');
  }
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

// the Emergency entrance: its own doors straight into the ED, an ambulance waiting outside
const ed = { door: 36 };
for (let i = 0; i < 4; i++) f.put('walls', ed.door - 1 + i, 4, F(`ed-canopy-${i}-0`));
f.put('walls', ed.door, 5, 0); f.put('walls', ed.door + 1, 5, 0);
f.put('floor', ed.door, 5, F('ed-door-ll')); f.put('floor', ed.door + 1, 5, F('ed-door-lr'));
f.exit(ed.door, 5, { w: 2, to: 'em', arrival: 'from-campus' });
f.spawn('from-em', ed.door, 7, 'down');
for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) prop(39 + c, 5 + r, F(`ambulance-${c}-${r}`));
f.look(39, 6, 'ambulance', { w: 3 });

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

// ---- Where random encounters can happen (content/events/) -------------------------------------
f.eventSpot('street-west', 24, 34, { w: 5, h: 2 });
f.eventSpot('street-east', 44, 34, { w: 5, h: 2 });
f.eventSpot('hospital-door', 32, 6);

f.autoShade();

// ---- Labels ---------------------------------------------------------------------------------
f.label('School of Medicine', 9.5, 1, 9);
f.label('University Hospital', 31.5, 1, 10);
f.label('Library', 53.5, 1, 5);

f.write();
