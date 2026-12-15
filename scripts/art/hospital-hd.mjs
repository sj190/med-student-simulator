// Full-resolution (32px) drawings for the shared hospital tiles (scripts/make-tilesets.mjs uses these
// in place of the old 16px drawings with the same name). Style rules: docs/ART.md.
//
// Tile layout rules that the maps rely on (keep them when redrawing):
//   - wall faces are two tiles tall: face-upper on top, face-lower below; the baseboard is rows 22-31
//     of face-lower
//   - doors: posts are columns 0-3 and 28-31, the beam rows 0-5 (door-upper / door-lintel)
//   - bed-head + bed-foot make one bed; the pillow sits at rows 7-16 of bed-head (a patient's head
//     is drawn there by the game)

import { C, hd, rand } from '../lib/pixels.mjs';
import { ball, clip, line, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';

const P = {
  hall: '#d3dbe2', hallAlt: '#cdd6df', grout: '#b7c2cc', hallHi: '#e6ecf1',
  wall: '#ece6d8', wallShade: '#d9d0bd', wallLight: '#f6f2e8',
  base: '#7f735f', baseTop: '#a2957d', baseDark: '#544b3d',
  cap: '#3b4455', capTop: '#465063', capDark: '#2c3341',
  steel: '#b8c0c9', steelDark: '#7d8794', steelLight: '#e1e6eb', steelDeep: '#525c69',
  wood: '#b08a62', woodLight: '#c9a77c', woodDark: '#8a6d4f', woodDeep: '#5f4a37',
  sheet: '#f4f7fa', blanket: '#6f9fd4', mint: '#8fc7c2',
};

// ---------------------------------------------------------------------------------------------
// Floors
// ---------------------------------------------------------------------------------------------
export function hallBaseHD(d) {
  // 16px linoleum squares, gently alternating, with a lit top-left edge and darker grout
  for (const [qx, qy] of [[0, 0], [16, 0], [0, 16], [16, 16]]) {
    const alt = (qx + qy) % 32 !== 0;
    d.r(qx, qy, 16, 16, alt ? P.hallAlt : P.hall);
    d.r(qx, qy, 16, 1, P.hallHi, 0.8);
    d.r(qx, qy, 1, 16, P.hallHi, 0.8);
    d.r(qx, qy + 15, 16, 1, P.grout);
    d.r(qx + 15, qy, 1, 16, P.grout);
  }
  speckle(d, 1, 1, 30, 30, ['#c3ccd5', '#c8d1d9'], 20, 31, 0.8);
  speckle(d, 1, 1, 30, 30, ['#e9eef2'], 12, 37, 0.8);
  // a faint ceiling-light reflection
  for (let i = 0; i < 7; i++) d.r(5 + i, 20 - i, 2, 1, '#ffffff', 0.07);
}

const floors = {
  hall: hd(hallBaseHD),
  'hall-fleck': hd((d) => {
    hallBaseHD(d);
    const rnd = rand(3);
    for (let i = 0; i < 6; i++) {
      const x = 2 + Math.floor(rnd() * 28), y = 2 + Math.floor(rnd() * 28);
      d.r(x, y, 2, 1, i % 2 ? '#aab5c0' : '#f0f4f7');
    }
  }),
  'hall-stripe': hd((d) => {
    hallBaseHD(d);
    // teal way-finding stripe ("follow the line to the rooms")
    d.r(0, 12, 32, 8, '#5fb3ad');
    d.r(0, 12, 32, 1, '#86cbc5');
    d.r(0, 19, 32, 1, '#2f7f7a');
    speckle(d, 0, 13, 32, 6, ['#57aaa4', '#6abdb7'], 14, 41);
  }),
  'room-floor': hd((d) => {
    // wood-look vinyl planks, 8px tall, ends staggered row by row
    const tones = ['#d8c29c', '#d1ba92', '#dcc8a5', '#cdb48c', '#d5bf98'];
    const seams = [[11], [25], [5, 20], [15]];
    const rnd = rand(5);
    for (let row = 0; row < 4; row++) {
      const y = row * 8;
      const cuts = [0, ...seams[row], 32];
      for (let i = 0; i < cuts.length - 1; i++) {
        const x0 = cuts[i], x1 = cuts[i + 1];
        const c = tones[(row * 3 + i * 2) % tones.length];
        d.r(x0, y, x1 - x0, 8, c);
        d.r(x0, y, x1 - x0, 1, tone(c, 0.18));
        d.r(x0, y + 7, x1 - x0, 1, tone(c, -0.2));
        // grain: a couple of long thin streaks
        for (let g = 0; g < 2; g++) {
          const gy = y + 2 + Math.floor(rnd() * 4);
          const gx = x0 + Math.floor(rnd() * Math.max(1, x1 - x0 - 5));
          const len = 4 + Math.floor(rnd() * 7);
          d.r(gx, gy, Math.min(len, x1 - gx), 1, tone(c, -0.08), 0.8);
        }
        if (x0 > 0) d.r(x0, y + 1, 1, 6, tone(c, -0.24));
      }
    }
    speckle(d, 0, 0, 32, 32, ['#c3a982', '#e1cfae'], 12, 13, 0.7);
  }),
};

// ---------------------------------------------------------------------------------------------
// Walls
// ---------------------------------------------------------------------------------------------
export function faceUpperHD(d) {
  d.r(0, 0, 32, 32, P.wall);
  vgrad(d, 0, 0, 32, 5, '#cfc5b0', P.wall); // shadow under the wall top
  speckle(d, 0, 5, 32, 27, [P.wallShade], 18, 7, 0.55);
  speckle(d, 0, 5, 32, 27, [P.wallLight], 14, 8, 0.8);
}
export function faceLowerHD(d) {
  d.r(0, 0, 32, 32, P.wall);
  speckle(d, 0, 0, 32, 21, [P.wallShade], 15, 11, 0.55);
  speckle(d, 0, 0, 32, 21, [P.wallLight], 12, 12, 0.8);
  // baseboard
  d.r(0, 21, 32, 1, '#000000', 0.08);
  d.r(0, 22, 32, 2, P.baseTop);
  d.r(0, 22, 32, 1, tone(P.baseTop, 0.15));
  d.r(0, 24, 32, 6, P.base);
  d.r(0, 26, 32, 1, tone(P.base, -0.08), 0.7);
  d.r(0, 30, 32, 2, P.baseDark);
}

const walls = {
  cap: hd((d) => {
    d.r(0, 0, 32, 32, P.cap);
    d.r(0, 0, 32, 1, P.capTop);
    d.r(0, 31, 32, 1, P.capDark);
    speckle(d, 0, 1, 32, 30, ['#414b5d', '#353e4e'], 18, 17);
  }),
  'face-upper': hd(faceUpperHD),
  'face-lower': hd(faceLowerHD),
  'face-lower-rail': hd((d) => {
    faceLowerHD(d);
    // handrail on brackets
    d.r(0, 10, 32, 2, '#000000', 0.1);
    for (const x of [5, 25]) {
      d.r(x, 9, 2, 4, P.steelDeep);
      d.r(x - 1, 12, 4, 1, P.steelDark);
    }
    d.r(0, 5, 32, 4, P.steel);
    d.r(0, 5, 32, 1, P.steelDark);
    d.r(0, 6, 32, 1, P.steelLight);
    d.r(0, 8, 32, 1, P.steelDark);
    for (let x = 3; x < 32; x += 8) d.r(x, 6, 2, 1, '#ffffff', 0.8);
  }),
  'shade-top': hd((d) => {
    for (let y = 0; y < 13; y++) d.r(0, y, 32, 1, '#0b0f1e', 0.2 * Math.pow(1 - y / 13, 1.6));
  }),
  'shade-left': hd((d) => {
    for (let x = 0; x < 9; x++) d.r(x, 0, 1, 32, '#0b0f1e', 0.16 * Math.pow(1 - x / 9, 1.5));
  }),
  'shade-corner': hd((d) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const top = y < 13 ? 0.2 * Math.pow(1 - y / 13, 1.6) : 0;
        const left = x < 9 ? 0.16 * Math.pow(1 - x / 9, 1.5) : 0;
        const a = 1 - (1 - top) * (1 - left);
        if (a > 0.003) d.p(x, y, '#0b0f1e', a);
      }
  }),
};

// ---------------------------------------------------------------------------------------------
// Doorways (see door() in scripts/lib/floor-kit.mjs)
// ---------------------------------------------------------------------------------------------
function posts(d, y0, h, innerShadow = true) {
  for (const x of [0, 28]) {
    d.r(x, y0, 4, h, P.wood);
    d.r(x === 0 ? 0 : 30, y0, 1, h, x === 0 ? P.woodLight : P.woodDark);
    d.r(x === 0 ? 3 : 28, y0, 1, h, P.woodDeep);
  }
  if (innerShadow) d.r(4, y0, 2, h, '#000000', 0.18); // shadow inside the left post
}
function beam(d) {
  d.r(0, 0, 32, 6, P.woodDark);
  d.r(0, 0, 32, 1, P.woodDeep);
  d.r(0, 1, 32, 2, P.wood);
  d.r(0, 5, 32, 1, P.woodDeep);
}
function doorLeaf(d, y0, h, withHandle) {
  // the open door leaf, seen edge-on against the right post
  d.r(21, y0, 7, h, P.woodLight);
  d.r(21, y0, 1, h, P.woodDark);
  d.r(26, y0, 2, h, tone(P.woodLight, -0.1));
  if (withHandle) {
    d.r(22, y0 + 11, 3, 1, P.steelDark);
    d.r(22, y0 + 10, 3, 1, P.steelLight);
  }
}

const doors = {
  'door-cap': hd((d) => {
    // looking down into the doorway from above the wall: the floor beyond, framed by the wall top
    d.r(0, 0, 32, 32, '#aeb7c0');
    speckle(d, 6, 0, 20, 32, ['#a3acb6', '#b9c1c9'], 14, 51);
    for (const x of [0, 26]) {
      d.r(x, 0, 6, 32, P.cap);
      speckle(d, x, 0, 6, 32, ['#414b5d'], 5, 53 + x);
    }
    d.r(6, 0, 1, 32, P.capDark);
    d.r(25, 0, 1, 32, P.capDark);
    d.r(7, 0, 18, 32, '#000000', 0.1);
  }),
  'door-upper': hd((d) => {
    d.r(0, 0, 32, 32, '#b5bec7');
    vgrad(d, 4, 6, 24, 26, '#8f99a4', '#aeb7c0');
    posts(d, 0, 32);
    doorLeaf(d, 6, 26, true);
    beam(d);
  }),
  'door-lower': hd((d) => {
    hallBaseHD(d);
    d.r(4, 0, 24, 17, '#000000', 0.1);
    posts(d, 0, 32);
    doorLeaf(d, 0, 20, false);
    d.r(21, 20, 7, 1, '#000000', 0.2);
    // threshold strip
    d.r(4, 28, 24, 4, P.steel);
    d.r(4, 28, 24, 1, P.steelLight);
    d.r(4, 31, 24, 1, P.steelDark);
    for (let x = 6; x < 27; x += 3) d.p(x, 29, P.steelDark);
  }),
  'door-header': hd((d) => {
    d.r(0, 0, 32, 32, P.cap);
    d.r(0, 0, 32, 1, P.capTop);
    d.r(0, 31, 32, 1, P.capDark);
    speckle(d, 0, 1, 32, 30, ['#414b5d', '#353e4e'], 18, 17);
  }),
  'door-lintel': hd((d) => {
    posts(d, 0, 24, false); // no shadow here: this part is drawn over the player
    beam(d);
  }),
};

// ---------------------------------------------------------------------------------------------
// Things on the wall
// ---------------------------------------------------------------------------------------------
export function plateHD(d, x, y, w, h, fill, edge) {
  d.r(x + 1, y + 1, w, h, '#0b0f1e', 0.14); // shadow on the wall
  panel(d, x, y, w, h, fill, { outline: edge });
}

const wallThings = {
  'window-upper': hd((d) => {
    faceUpperHD(d);
    d.r(3, 9, 27, 23, '#0b0f1e', 0.1);
    panel(d, 2, 7, 28, 25, P.steelLight, { outline: P.steelDark });
    vgrad(d, 4, 9, 24, 23, '#7fc0ea', '#c4e6f7');
    // clouds
    for (const [cx, cy, s] of [[9, 16, 1], [22, 22, 0.8]]) {
      d.ellipse(cx, cy, 4 * s, 1.7 * s, '#ffffff', 0.9);
      d.ellipse(cx + 2 * s, cy - 1.3 * s, 2.4 * s, 1.7 * s, '#ffffff', 0.9);
      d.ellipse(cx, cy + 0.7, 4 * s, 1 * s, '#d6ecf8', 0.9);
    }
    d.r(15, 9, 2, 23, P.steelLight); // mullion
    d.r(16, 9, 1, 23, P.steelDark);
    for (let i = 0; i < 8; i++) d.p(5 + i, 27 - i, '#ffffff', 0.5);
  }),
  'window-lower': hd((d) => {
    faceLowerHD(d);
    d.r(3, 0, 27, 16, '#0b0f1e', 0.1);
    d.r(2, 0, 28, 15, P.steelLight);
    d.r(2, 0, 1, 15, P.steelDark);
    d.r(29, 0, 1, 15, P.steelDark);
    vgrad(d, 4, 0, 24, 12, '#c4e6f7', '#dff2fb');
    // rooftops far away
    for (const [x, w, h] of [[4, 5, 4], [9, 3, 6], [17, 5, 3], [22, 6, 5]]) d.r(x, 12 - h, w, h, '#a9c3d3');
    d.r(15, 0, 2, 12, P.steelLight);
    d.r(16, 0, 1, 12, P.steelDark);
    // sill
    d.r(0, 12, 32, 3, '#f5f7f9');
    d.r(0, 12, 32, 1, '#ffffff');
    d.r(0, 14, 32, 1, tone('#f5f7f9', -0.2));
    d.r(0, 15, 32, 1, '#0b0f1e', 0.12);
  }),
  'face-monitor': hd((d) => {
    faceUpperHD(d);
    // wall arm
    d.r(14, 2, 4, 6, P.steelDeep);
    d.r(14, 2, 1, 6, P.steelDark);
    d.r(5, 9, 25, 21, '#0b0f1e', 0.16);
    panel(d, 3, 7, 26, 21, '#2b3140', { outline: '#141822' });
    d.r(5, 9, 22, 15, '#0b1510');
    // ECG trace (green), pleth (cyan), numbers
    const ecg = [4, 4, 4, 3, 4, 4, 0, 7, 4, 4, 3, 4, 4, 4, 4, 0, 7, 4];
    ecg.forEach((y, i) => { d.p(6 + i, 10 + y, '#53e08a'); if (i > 0 && Math.abs(y - ecg[i - 1]) > 1) line(d, 6 + i - 1, 10 + ecg[i - 1], 6 + i, 10 + y, '#53e08a'); });
    for (let i = 0; i < 16; i++) d.p(6 + i, 20 - Math.round(1.4 * Math.sin(i / 1.5)), '#5ccff0');
    d.r(23, 10, 3, 2, '#53e08a'); d.r(23, 14, 3, 2, '#ff6b6b'); d.r(23, 18, 3, 2, '#5ccff0'); d.r(23, 21, 3, 1, '#f2d45c');
    // buttons
    for (const [x, c] of [[6, '#53e08a'], [9, '#7d8794'], [12, '#7d8794'], [24, '#ff6b6b']]) d.r(x, 25, 2, 1, c);
  }),
  'face-gas': hd((d) => {
    faceLowerHD(d);
    plateHD(d, 5, 1, 22, 16, '#e3e8ed', P.steelDark);
    d.r(6, 2, 20, 1, '#ffffff', 0.8);
    // oxygen (green), air (yellow), suction (white/black)
    for (const [cx, c] of [[10.5, '#3f9f5a'], [16, '#e8c547'], [21.5, '#f3f5f7']]) {
      ball(d, cx, 9, 2.6, 2.6, c);
      d.ellipse(cx, 9, 0.8, 0.8, '#2a2f38');
      d.r(Math.round(cx - 1.5), 13, 3, 1, '#5b6470');
    }
  }),
  'face-picture': hd((d) => {
    faceUpperHD(d);
    d.r(5, 9, 25, 19, '#0b0f1e', 0.15);
    panel(d, 3, 7, 26, 20, P.woodDark, { outline: P.woodDeep });
    vgrad(d, 5, 9, 22, 16, '#9fd0ee', '#e8f4fb');
    const v = clip(d, 5, 9, 26, 24); // the view inside the frame
    v.ellipse(21, 13, 2, 2, '#f7d774');
    v.ellipse(10, 23, 9, 5, '#5fa86b');
    v.ellipse(21, 24, 9, 4, '#4a9158');
    v.r(5, 23, 22, 2, '#4a9158');
    v.ellipse(9, 21, 4, 1.6, '#7cc487');
    v.r(15, 17, 1, 5, '#6b5440');
    v.ellipse(16, 16, 2.8, 2.8, '#3f8f4f');
    v.ellipse(15.4, 15.4, 1.4, 1.4, '#62b06f');
  }),
  'face-sanitizer': hd((d) => {
    faceUpperHD(d);
    d.r(12, 10, 11, 17, '#0b0f1e', 0.15);
    panel(d, 10, 8, 12, 18, '#f5f7f9', { outline: '#7d8794' });
    d.r(12, 11, 8, 6, '#4a7fb0');
    d.r(12, 11, 8, 1, '#7fa9d9');
    d.r(13, 13, 2, 3, '#a8d0f0', 0.7);
    d.r(12, 20, 8, 2, '#d4dbe2');
    d.r(14, 26, 4, 2, '#7d8794');
    d.r(15, 28, 2, 1, '#5b6470');
  }),
  'face-clock': hd((d) => {
    faceUpperHD(d);
    d.ellipse(17, 18, 10, 10, '#0b0f1e', 0.15);
    ball(d, 16, 17, 10, 10, '#2a3040', '#141822');
    d.ellipse(16, 17, 8.2, 8.2, '#fbfbf8');
    d.ellipse(16.7, 17.7, 7.8, 7.8, '#e8eaee', 0.5);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 3 === 0 ? 6 : 7;
      line(d, Math.round(15.5 + Math.sin(a) * r), Math.round(16.5 - Math.cos(a) * r), Math.round(15.5 + Math.sin(a) * 7.4), Math.round(16.5 - Math.cos(a) * 7.4), '#2a3040');
    }
    line(d, 16, 17, 16, 11, '#1f2633');
    line(d, 16, 17, 20, 19, '#1f2633');
    line(d, 16, 17, 13, 22, '#d94b4b');
    d.r(15, 16, 2, 2, '#d94b4b');
  }),
};

// ---------------------------------------------------------------------------------------------
// Patient room furniture
// ---------------------------------------------------------------------------------------------
function rail(d, x, y0, y1, lit) {
  const c = lit ? P.steelLight : P.steel;
  d.r(x, y0, 3, y1 - y0 + 1, tone(c, -0.35));
  d.r(x + 1, y0 + 1, 1, y1 - y0 - 1, c);
  for (let y = y0 + 4; y < y1; y += 5) d.r(x + 1, y, 1, 1, tone(c, -0.25));
}

const furniture = {
  'bed-head': hd((d) => {
    // headboard
    panel(d, 2, 0, 28, 7, '#c9d2db', { outline: '#6b7682' });
    d.r(11, 3, 10, 1, '#2f7f7a');
    // mattress (sheet)
    d.r(4, 6, 24, 26, '#9aa5b1');
    d.r(5, 6, 22, 26, P.sheet);
    d.r(5, 6, 1, 26, '#ffffff');
    d.r(25, 6, 2, 26, '#dce3ea');
    // pillow
    d.r(8, 8, 17, 9, '#0b0f1e', 0.08);
    panel(d, 7, 7, 17, 9, '#ffffff', { outline: '#b8c3ce', dark: '#e2e8ee' });
    d.r(10, 11, 11, 1, '#e2e8ee');
    d.r(7, 16, 17, 1, '#d5dce4');
    // side rails
    rail(d, 0, 13, 31, true);
    rail(d, 29, 13, 31, false);
  }),
  'bed-foot': hd((d) => {
    softShadow(d, 18, 29, 16, 3, 0.25);
    // mattress, blanket folded at the top
    d.r(4, 0, 24, 21, '#9aa5b1');
    d.r(5, 0, 22, 21, P.sheet);
    d.r(3, 1, 26, 20, '#4e7fb8');
    d.r(4, 1, 24, 19, P.blanket);
    d.r(4, 1, 24, 3, '#f4f7fa');
    d.r(4, 4, 24, 1, '#c9d3dc');
    d.r(4, 5, 2, 15, '#8bb5e2');
    d.r(25, 5, 3, 15, '#5f8ec4');
    for (const x of [12, 19]) d.r(x, 8, 1, 12, '#5f8ec4');
    // footboard with the chart holder
    panel(d, 2, 20, 28, 7, '#c9d2db', { outline: '#6b7682' });
    panel(d, 12, 21, 8, 5, '#f5f7f9', { outline: '#7d8794' });
    d.r(14, 23, 4, 1, '#7d8794');
    // wheels
    for (const x of [4, 25]) {
      d.r(x, 27, 3, 3, '#2a2f38');
      d.r(x + 1, 27, 1, 1, '#5b6470');
    }
    rail(d, 0, 0, 13, true);
    rail(d, 29, 0, 13, false);
  }),
  'iv-pole': hd((d) => {
    softShadow(d, 17, 29, 8, 2);
    // five-wheel base
    line(d, 16, 27, 9, 29, '#525c69');
    line(d, 16, 27, 23, 29, '#525c69');
    line(d, 16, 27, 13, 30, '#525c69');
    line(d, 16, 27, 20, 30, '#525c69');
    for (const [x, y] of [[8, 29], [23, 29], [12, 30], [20, 30]]) d.r(x, y, 2, 1, '#1f2633');
    // pole and hooks
    d.r(15, 2, 2, 25, P.steelDark);
    d.r(15, 2, 1, 25, P.steelLight);
    d.r(9, 2, 14, 1, P.steelDark);
    d.r(9, 1, 14, 1, P.steelLight);
    // IV bag
    d.r(10, 4, 7, 11, '#0b0f1e', 0.08);
    panel(d, 9, 3, 7, 11, '#eaf5fb', { outline: '#86aec4', light: '#ffffff', dark: '#cfe5f1' });
    d.r(10, 7, 5, 6, '#cbe5f3');
    d.r(10, 5, 3, 1, '#ffffff');
    d.r(12, 14, 1, 3, '#b5d4e4');
    // tubing to the pump
    line(d, 12, 17, 11, 20, '#a8cbdd');
    line(d, 11, 20, 15, 22, '#a8cbdd');
    // pump
    panel(d, 17, 13, 8, 9, '#e3e8ed', { outline: '#6b7682' });
    d.r(18, 14, 6, 3, '#20252e');
    d.r(19, 15, 3, 1, '#53e08a');
    d.r(18, 19, 1, 1, '#d94b4b');
    d.r(21, 19, 1, 1, '#4a7fb0');
  }),
  curtain: hd((d) => {
    softShadow(d, 17, 29, 12, 2, 0.18);
    // ceiling track
    d.r(1, 0, 30, 2, P.steelDark);
    d.r(1, 0, 30, 1, P.steelLight);
    // mesh band at the top, then the fabric in soft folds
    for (let x = 4; x < 28; x++) {
      const k = (x - 4) % 6;
      const c = k < 1 ? '#6fb0aa' : k < 3 ? P.mint : k < 4 ? '#a9d8d3' : '#9ccfca';
      d.r(x, 6, 1, 21, c);
    }
    d.r(4, 2, 24, 4, '#e8f2f1');
    for (let x = 5; x < 27; x += 2) d.p(x, 3, '#b9d7d4');
    d.r(4, 5, 24, 1, '#6fb0aa');
    // wavy hem
    for (let x = 4; x < 28; x++) d.r(x, 27, 1, (x - 4) % 6 < 3 ? 1 : 2, '#5d9e98');
    d.r(4, 2, 1, 25, '#5d9e98');
    d.r(27, 2, 1, 25, '#5d9e98');
  }),
  sink: hd((d) => {
    softShadow(d, 17, 30, 14, 2);
    // cabinet
    panel(d, 2, 13, 28, 17, '#d9dee3', { outline: '#6b7682' });
    d.r(15, 15, 1, 13, '#9aa5b1');
    for (const x of [12, 18]) d.r(x, 19, 1, 4, '#7d8794');
    // counter and basin
    panel(d, 1, 7, 30, 8, '#f5f7f9', { outline: '#7d8794' });
    d.ellipse(16, 11, 9, 2.8, '#9aa8b5');
    d.ellipse(16, 10.6, 8, 2.2, '#c6d0d9');
    d.r(15, 11, 2, 1, '#7d8794');
    // faucet
    d.r(15, 2, 2, 7, P.steelDark);
    d.r(15, 2, 1, 7, P.steelLight);
    d.r(15, 2, 6, 2, P.steelDark);
    d.r(15, 2, 6, 1, P.steelLight);
    d.r(19, 4, 2, 2, P.steelDark);
    // soap pump
    panel(d, 24, 2, 5, 6, '#5fb3ad', { outline: '#2f7f7a' });
    d.r(25, 1, 3, 1, '#7d8794');
  }),
  'visitor-chair': hd((d) => {
    softShadow(d, 17, 29, 11, 2.5);
    // legs
    for (const x of [6, 24]) d.r(x, 22, 2, 7, P.woodDeep);
    // back
    panel(d, 6, 3, 20, 13, '#3d6f9f', { outline: '#1e3d5c', light: '#5a8cbc' });
    d.r(9, 6, 14, 1, '#2f5f8a');
    d.r(9, 10, 14, 1, '#2f5f8a', 0.6);
    // seat
    panel(d, 6, 15, 20, 8, '#4a7fb0', { outline: '#1e3d5c', light: '#6f9fd0' });
    // wooden arms
    for (const x of [3, 25]) panel(d, x, 11, 4, 12, P.wood, { outline: P.woodDeep, light: P.woodLight });
  }),
  'bedside-table': hd((d) => {
    softShadow(d, 17, 29, 11, 2);
    panel(d, 5, 11, 22, 18, P.woodLight, { outline: P.woodDeep, light: '#dcc09a' });
    d.r(6, 12, 20, 2, '#dcc09a');
    d.r(6, 14, 20, 1, P.woodDark);
    d.r(6, 20, 20, 1, P.woodDark);
    d.r(14, 16, 4, 1, P.steelDark);
    d.r(14, 22, 4, 1, P.steelDark);
    // cup with a straw, tissue box
    panel(d, 8, 5, 6, 7, '#ffffff', { outline: '#9aa5b1' });
    d.r(9, 7, 4, 4, '#a9dcf3');
    line(d, 12, 1, 13, 6, '#e86f8a');
    panel(d, 17, 6, 8, 6, '#e9c46a', { outline: '#a8873a' });
    d.r(19, 5, 4, 2, '#ffffff');
  }),
  plant: hd((d) => {
    softShadow(d, 17, 29, 9, 2);
    // pot
    d.r(10, 20, 12, 9, '#c06a42');
    d.r(10, 20, 2, 9, '#d98a5f');
    d.r(19, 20, 3, 9, '#9a4f2e');
    d.r(9, 18, 14, 3, '#d98a5f');
    d.r(9, 18, 14, 1, '#eaa47c');
    d.r(9, 21, 14, 1, '#9a4f2e');
    d.r(10, 29, 12, 1, '#7d3f24');
    // leaves: dark ones behind, lit ones in front
    const leaves = [[9.5, 11, 5.5, 4, '#2f7040'], [22, 12, 5.5, 4, '#2f7040'], [16, 7, 6, 5.5, '#3f8f4f'], [11.5, 15, 5.5, 3.5, '#3f8f4f'],
      [20.5, 15.5, 5.5, 3.5, '#3f8f4f'], [13.5, 8, 4, 3.5, '#62b06f'], [18.5, 9, 4, 3.5, '#4fa05e'], [16, 13.5, 5.5, 4, '#4fa05e']];
    for (const [x, y, rx, ry, c] of leaves) {
      d.ellipse(x, y, rx, ry, tone(c, -0.35));
      d.ellipse(x - 0.4, y - 0.4, rx - 1, ry - 1, c);
      d.ellipse(x - rx * 0.3, y - ry * 0.3, rx * 0.35, ry * 0.3, tone(c, 0.25));
    }
    for (const [x, y] of [[14, 6], [11, 9], [18, 7], [20, 11]]) d.p(x, y, '#a6e0ae');
  }),
  bins: hd((d) => {
    softShadow(d, 17, 29, 14, 2);
    // trash bin
    panel(d, 2, 12, 13, 17, '#6b7682', { outline: '#3b434e', light: '#8e9aa6' });
    panel(d, 1, 10, 15, 4, '#8e9aa6', { outline: '#3b434e', light: '#b0bbc6' });
    for (const x of [5, 8, 11]) d.r(x, 15, 1, 12, '#5b6470');
    // biohazard bin
    panel(d, 17, 12, 13, 17, '#d94b4b', { outline: '#7a2525', light: '#ec7a7a' });
    panel(d, 16, 10, 15, 4, '#e86b6b', { outline: '#7a2525', light: '#f59a9a' });
    d.ellipse(23.5, 20, 3.4, 3.4, '#f2c84b');
    d.ellipse(23.5, 20, 2.1, 2.1, '#d94b4b');
    d.ellipse(23.5, 20, 0.9, 0.9, '#f2c84b');
  }),
};

/** Shared tiles that have a full-resolution drawing (the rest still use their 16px drawing, enlarged). */
export const structureHD = { ...floors, ...walls, ...doors, ...wallThings };
export const propsHD = furniture;
export { C };
