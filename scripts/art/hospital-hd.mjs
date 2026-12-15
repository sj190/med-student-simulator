// Full-resolution (48px) drawings for the shared hospital tiles (scripts/make-tilesets.mjs uses these
// in place of the old 16px drawings with the same name). Style rules: docs/ART.md.
//
// Tile layout rules that the maps rely on (keep them when redrawing):
//   - wall faces are two tiles tall: face-upper on top, face-lower below; the baseboard is rows 33-47
//     of face-lower
//   - doors: posts are columns 0-5 and 42-47, the beam rows 0-8 (door-upper / door-lintel)
//   - bed-head + bed-foot make one bed; the pillow sits at rows 10-24 of bed-head (a patient's head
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
function hallBaseHD(d) {
  // 24px linoleum squares, gently alternating, with a lit top-left edge and darker grout
  for (const [qx, qy] of [[0, 0], [24, 0], [0, 24], [24, 24]]) {
    const alt = (qx + qy) % 48 !== 0;
    d.r(qx, qy, 24, 24, alt ? P.hallAlt : P.hall);
    d.r(qx, qy, 24, 1, P.hallHi, 0.8);
    d.r(qx, qy, 1, 24, P.hallHi, 0.8);
    d.r(qx, qy + 23, 24, 1, P.grout);
    d.r(qx + 23, qy, 1, 24, P.grout);
  }
  speckle(d, 1, 1, 46, 46, ['#c3ccd5', '#c8d1d9'], 46, 31, 0.8);
  speckle(d, 1, 1, 46, 46, ['#e9eef2'], 26, 37, 0.8);
  // a faint ceiling-light reflection
  for (let i = 0; i < 10; i++) d.r(8 + i, 30 - i, 3, 1, '#ffffff', 0.07);
}

const floors = {
  hall: hd(hallBaseHD),
  'hall-fleck': hd((d) => {
    hallBaseHD(d);
    const rnd = rand(3);
    for (let i = 0; i < 8; i++) {
      const x = 2 + Math.floor(rnd() * 44), y = 2 + Math.floor(rnd() * 44);
      d.r(x, y, 2, 1, i % 2 ? '#aab5c0' : '#f0f4f7');
      if (i % 3 === 0) d.p(x + 1, y + 1, '#aab5c0', 0.6);
    }
  }),
  'hall-stripe': hd((d) => {
    hallBaseHD(d);
    // teal way-finding stripe ("follow the line to the rooms")
    d.r(0, 18, 48, 12, '#5fb3ad');
    d.r(0, 18, 48, 2, '#86cbc5');
    d.r(0, 28, 48, 2, '#2f7f7a');
    speckle(d, 0, 20, 48, 8, ['#57aaa4', '#6abdb7'], 30, 41);
  }),
  'room-floor': hd((d) => {
    // wood-look vinyl planks, 12px tall, ends staggered row by row
    const tones = ['#d8c29c', '#d1ba92', '#dcc8a5', '#cdb48c', '#d5bf98'];
    const seams = [[17], [38], [8, 30], [23]];
    const rnd = rand(5);
    for (let row = 0; row < 4; row++) {
      const y = row * 12;
      const cuts = [0, ...seams[row], 48];
      for (let i = 0; i < cuts.length - 1; i++) {
        const x0 = cuts[i], x1 = cuts[i + 1];
        const c = tones[(row * 3 + i * 2) % tones.length];
        d.r(x0, y, x1 - x0, 12, c);
        d.r(x0, y, x1 - x0, 1, tone(c, 0.18));
        d.r(x0, y + 11, x1 - x0, 1, tone(c, -0.2));
        // grain: a few long thin streaks
        for (let g = 0; g < 3; g++) {
          const gy = y + 2 + Math.floor(rnd() * 8);
          const gx = x0 + Math.floor(rnd() * Math.max(1, x1 - x0 - 8));
          const len = 5 + Math.floor(rnd() * 10);
          d.r(gx, gy, Math.min(len, x1 - gx), 1, tone(c, -0.08), 0.8);
        }
        if (x0 > 0) {
          d.r(x0, y + 1, 1, 10, tone(c, -0.24));
          d.r(x0 + 1, y + 1, 1, 10, tone(c, 0.1));
        }
      }
    }
    speckle(d, 0, 0, 48, 48, ['#c3a982', '#e1cfae'], 24, 13, 0.7);
  }),
};

// ---------------------------------------------------------------------------------------------
// Walls
// ---------------------------------------------------------------------------------------------
function faceUpperHD(d) {
  d.r(0, 0, 48, 48, P.wall);
  vgrad(d, 0, 0, 48, 8, '#cfc5b0', P.wall); // shadow under the wall top
  speckle(d, 0, 8, 48, 40, [P.wallShade], 40, 7, 0.55);
  speckle(d, 0, 8, 48, 40, [P.wallLight], 30, 8, 0.8);
}
function faceLowerHD(d) {
  d.r(0, 0, 48, 48, P.wall);
  speckle(d, 0, 0, 48, 32, [P.wallShade], 34, 11, 0.55);
  speckle(d, 0, 0, 48, 32, [P.wallLight], 26, 12, 0.8);
  // baseboard
  d.r(0, 31, 48, 2, '#000000', 0.07);
  d.r(0, 33, 48, 3, P.baseTop);
  d.r(0, 33, 48, 1, tone(P.baseTop, 0.15));
  d.r(0, 36, 48, 9, P.base);
  for (const y of [38, 41]) d.r(0, y, 48, 1, tone(P.base, -0.08), 0.7);
  d.r(0, 45, 48, 3, P.baseDark);
}

const walls = {
  cap: hd((d) => {
    d.r(0, 0, 48, 48, P.cap);
    d.r(0, 0, 48, 2, P.capTop);
    d.r(0, 46, 48, 2, P.capDark);
    speckle(d, 0, 2, 48, 44, ['#414b5d', '#353e4e'], 40, 17);
  }),
  'face-upper': hd(faceUpperHD),
  'face-lower': hd(faceLowerHD),
  'face-lower-rail': hd((d) => {
    faceLowerHD(d);
    // handrail on brackets
    d.r(0, 15, 48, 3, '#000000', 0.1);
    for (const x of [8, 37]) {
      d.r(x, 14, 3, 6, P.steelDeep);
      d.r(x, 14, 1, 6, P.steelDark);
      d.r(x - 1, 19, 5, 2, P.steelDark);
    }
    d.r(0, 8, 48, 6, P.steel);
    d.r(0, 8, 48, 1, P.steelDark);
    d.r(0, 9, 48, 2, P.steelLight);
    d.r(0, 13, 48, 1, P.steelDark);
    for (let x = 4; x < 48; x += 12) d.r(x, 9, 3, 1, '#ffffff', 0.8);
  }),
  'shade-top': hd((d) => {
    for (let y = 0; y < 20; y++) d.r(0, y, 48, 1, '#0b0f1e', 0.2 * Math.pow(1 - y / 20, 1.6));
  }),
  'shade-left': hd((d) => {
    for (let x = 0; x < 13; x++) d.r(x, 0, 1, 48, '#0b0f1e', 0.16 * Math.pow(1 - x / 13, 1.5));
  }),
  'shade-corner': hd((d) => {
    for (let y = 0; y < 48; y++)
      for (let x = 0; x < 48; x++) {
        const top = y < 20 ? 0.2 * Math.pow(1 - y / 20, 1.6) : 0;
        const left = x < 13 ? 0.16 * Math.pow(1 - x / 13, 1.5) : 0;
        const a = 1 - (1 - top) * (1 - left);
        if (a > 0.003) d.p(x, y, '#0b0f1e', a);
      }
  }),
};

// ---------------------------------------------------------------------------------------------
// Doorways (see door() in scripts/lib/floor-kit.mjs)
// ---------------------------------------------------------------------------------------------
function posts(d, y0, h, innerShadow = true) {
  for (const x of [0, 42]) {
    d.r(x, y0, 6, h, P.wood);
    d.r(x + (x === 0 ? 0 : 4), y0, 2, h, x === 0 ? P.woodLight : P.woodDark);
    d.r(x === 0 ? 5 : 42, y0, 1, h, P.woodDeep);
  }
  if (innerShadow) d.r(6, y0, 3, h, '#000000', 0.18); // shadow inside the left post
}
function beam(d) {
  d.r(0, 0, 48, 9, P.woodDark);
  d.r(0, 0, 48, 2, P.woodDeep);
  d.r(0, 2, 48, 2, P.wood);
  d.r(0, 8, 48, 1, P.woodDeep);
}
function doorLeaf(d, y0, h, withHandle) {
  // the open door leaf, seen edge-on against the right post
  d.r(31, y0, 10, h, P.woodLight);
  d.r(31, y0, 2, h, P.woodDark);
  d.r(39, y0, 2, h, tone(P.woodLight, -0.1));
  if (withHandle) {
    d.r(33, y0 + 16, 4, 2, P.steelDark);
    d.r(33, y0 + 16, 4, 1, P.steelLight);
  }
}

const doors = {
  'door-cap': hd((d) => {
    // looking down into the doorway from above the wall: the floor beyond, framed by the wall top
    d.r(0, 0, 48, 48, '#aeb7c0');
    speckle(d, 9, 0, 30, 48, ['#a3acb6', '#b9c1c9'], 30, 51);
    for (const x of [0, 39]) {
      d.r(x, 0, 9, 48, P.cap);
      speckle(d, x, 0, 9, 48, ['#414b5d'], 8, 53 + x);
    }
    d.r(9, 0, 2, 48, P.capDark);
    d.r(37, 0, 2, 48, P.capDark);
    d.r(11, 0, 26, 48, '#000000', 0.1);
  }),
  'door-upper': hd((d) => {
    d.r(0, 0, 48, 48, '#b5bec7');
    vgrad(d, 6, 9, 36, 39, '#8f99a4', '#aeb7c0');
    posts(d, 0, 48);
    doorLeaf(d, 9, 39, true);
    beam(d);
  }),
  'door-lower': hd((d) => {
    hallBaseHD(d);
    d.r(6, 0, 36, 26, '#000000', 0.1);
    posts(d, 0, 48);
    doorLeaf(d, 0, 30, false);
    d.r(31, 30, 10, 2, '#000000', 0.2);
    // threshold strip
    d.r(6, 42, 36, 6, P.steel);
    d.r(6, 42, 36, 1, P.steelLight);
    d.r(6, 47, 36, 1, P.steelDark);
    for (let x = 9; x < 41; x += 4) d.p(x, 44, P.steelDark);
  }),
  'door-header': hd((d) => {
    d.r(0, 0, 48, 48, P.cap);
    d.r(0, 0, 48, 2, P.capTop);
    d.r(0, 46, 48, 2, P.capDark);
    speckle(d, 0, 2, 48, 44, ['#414b5d', '#353e4e'], 40, 17);
  }),
  'door-lintel': hd((d) => {
    posts(d, 0, 36, false); // no shadow here: this part is drawn over the player
    beam(d);
  }),
};

// ---------------------------------------------------------------------------------------------
// Things on the wall
// ---------------------------------------------------------------------------------------------
function plateHD(d, x, y, w, h, fill, edge) {
  d.r(x + 2, y + 2, w, h, '#0b0f1e', 0.14); // shadow on the wall
  panel(d, x, y, w, h, fill, { outline: edge });
}

const wallThings = {
  'window-upper': hd((d) => {
    faceUpperHD(d);
    d.r(5, 14, 40, 34, '#0b0f1e', 0.1);
    panel(d, 3, 11, 42, 37, P.steelLight, { outline: P.steelDark });
    vgrad(d, 6, 14, 36, 34, '#7fc0ea', '#c4e6f7');
    // clouds
    for (const [cx, cy, s] of [[14, 24, 1], [33, 33, 0.8]]) {
      d.ellipse(cx, cy, 6 * s, 2.5 * s, '#ffffff', 0.9);
      d.ellipse(cx + 3 * s, cy - 2 * s, 3.5 * s, 2.5 * s, '#ffffff', 0.9);
      d.ellipse(cx, cy + 1, 6 * s, 1.5 * s, '#d6ecf8', 0.9);
    }
    d.r(23, 14, 3, 34, P.steelLight); // mullion
    d.r(25, 14, 1, 34, P.steelDark);
    for (let i = 0; i < 12; i++) { d.p(8 + i, 40 - i, '#ffffff', 0.5); d.p(9 + i, 40 - i, '#ffffff', 0.35); }
  }),
  'window-lower': hd((d) => {
    faceLowerHD(d);
    d.r(5, 0, 40, 24, '#0b0f1e', 0.1);
    d.r(3, 0, 42, 22, P.steelLight);
    d.r(3, 0, 1, 22, P.steelDark);
    d.r(44, 0, 1, 22, P.steelDark);
    vgrad(d, 6, 0, 36, 18, '#c4e6f7', '#dff2fb');
    // rooftops far away
    for (const [x, w, h] of [[6, 7, 6], [13, 5, 9], [26, 8, 5], [34, 8, 8]]) d.r(x, 18 - h, w, h, '#a9c3d3');
    d.r(23, 0, 3, 18, P.steelLight);
    d.r(25, 0, 1, 18, P.steelDark);
    // sill
    d.r(0, 18, 48, 5, '#f5f7f9');
    d.r(0, 18, 48, 1, '#ffffff');
    d.r(0, 22, 48, 1, tone('#f5f7f9', -0.2));
    d.r(0, 23, 48, 2, '#0b0f1e', 0.12);
  }),
  'face-monitor': hd((d) => {
    faceUpperHD(d);
    // wall arm
    d.r(21, 3, 6, 9, P.steelDeep);
    d.r(21, 3, 2, 9, P.steelDark);
    d.r(8, 14, 36, 30, '#0b0f1e', 0.16);
    panel(d, 5, 11, 38, 31, '#2b3140', { outline: '#141822' });
    d.r(8, 14, 32, 22, '#0b1510');
    // ECG trace (green), pleth (cyan), numbers
    const ecg = [6, 6, 6, 5, 6, 6, 1, 10, 6, 6, 5, 4, 5, 6, 6, 6, 6, 6, 5, 6, 6, 1, 10, 6, 6, 5];
    ecg.forEach((y, i) => { d.p(9 + i, 14 + y, '#53e08a'); if (i > 0 && Math.abs(y - ecg[i - 1]) > 1) line(d, 9 + i - 1, 14 + ecg[i - 1], 9 + i, 14 + y, '#53e08a'); });
    for (let i = 0; i < 24; i++) d.p(9 + i, 29 - Math.round(2 * Math.sin(i / 2.2) + (i % 7 === 0 ? 1 : 0)), '#5ccff0');
    d.r(34, 15, 5, 3, '#53e08a'); d.r(34, 20, 5, 3, '#ff6b6b'); d.r(34, 26, 5, 3, '#5ccff0'); d.r(34, 31, 4, 2, '#f2d45c');
    // buttons
    for (const [x, c] of [[9, '#53e08a'], [13, '#7d8794'], [17, '#7d8794'], [36, '#ff6b6b']]) d.r(x, 38, 3, 2, c);
  }),
  'face-gas': hd((d) => {
    faceLowerHD(d);
    plateHD(d, 8, 2, 32, 24, '#e3e8ed', P.steelDark);
    d.r(10, 4, 28, 2, '#ffffff', 0.8);
    // oxygen (green), air (yellow), suction (white/black)
    for (const [cx, c] of [[16, '#3f9f5a'], [24, '#e8c547'], [32, '#f3f5f7']]) {
      ball(d, cx, 15, 3.4, 3.4, c);
      d.ellipse(cx, 15, 1.2, 1.2, '#2a2f38');
      d.r(cx - 2, 21, 4, 1, '#5b6470');
    }
  }),
  'face-picture': hd((d) => {
    faceUpperHD(d);
    d.r(8, 14, 36, 28, '#0b0f1e', 0.15);
    panel(d, 5, 11, 38, 30, P.woodDark, { outline: P.woodDeep });
    vgrad(d, 8, 14, 32, 24, '#9fd0ee', '#e8f4fb');
    const v = clip(d, 8, 14, 39, 37); // the view inside the frame
    v.ellipse(32, 20, 3, 3, '#f7d774');
    v.ellipse(15, 34, 13, 7, '#5fa86b');
    v.ellipse(31, 36, 14, 6, '#4a9158');
    v.r(8, 34, 32, 4, '#4a9158');
    v.ellipse(13, 31, 6, 2.5, '#7cc487');
    v.r(23, 26, 2, 6, '#6b5440');
    v.ellipse(24, 24, 4, 4, '#3f8f4f');
    v.ellipse(23, 23, 2, 2, '#62b06f');
  }),
  'face-sanitizer': hd((d) => {
    faceUpperHD(d);
    d.r(18, 15, 16, 26, '#0b0f1e', 0.15);
    panel(d, 15, 12, 17, 27, '#f5f7f9', { outline: '#7d8794' });
    d.r(18, 17, 11, 9, '#4a7fb0');
    d.r(18, 17, 11, 2, '#7fa9d9');
    d.r(19, 20, 3, 5, '#a8d0f0', 0.7);
    d.r(18, 30, 11, 3, '#d4dbe2');
    d.r(21, 39, 5, 3, '#7d8794');
    d.r(22, 42, 3, 1, '#5b6470');
  }),
  'face-clock': hd((d) => {
    faceUpperHD(d);
    d.ellipse(26, 27, 15, 15, '#0b0f1e', 0.15);
    ball(d, 24, 25, 15, 15, '#2a3040', '#141822');
    d.ellipse(24, 25, 12.5, 12.5, '#fbfbf8');
    d.ellipse(25, 26, 12, 12, '#e8eaee', 0.5);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 3 === 0 ? 9.5 : 10.5;
      line(d, Math.round(24 + Math.sin(a) * r), Math.round(25 - Math.cos(a) * r), Math.round(24 + Math.sin(a) * 11.5), Math.round(25 - Math.cos(a) * 11.5), '#2a3040');
    }
    line(d, 24, 25, 24, 16, '#1f2633');
    line(d, 25, 25, 25, 16, '#1f2633', 0.5);
    line(d, 24, 25, 31, 29, '#1f2633');
    line(d, 24, 26, 20, 33, '#d94b4b');
    d.r(23, 24, 3, 3, '#d94b4b');
  }),
};

// ---------------------------------------------------------------------------------------------
// Patient room furniture
// ---------------------------------------------------------------------------------------------
function rail(d, x, y0, y1, lit) {
  const c = lit ? P.steelLight : P.steel;
  d.r(x, y0, 5, y1 - y0 + 1, tone(c, -0.35));
  d.r(x + 1, y0 + 1, 3, y1 - y0 - 1, c);
  d.r(x + 1, y0 + 1, 1, y1 - y0 - 1, '#ffffff', 0.6);
  for (let y = y0 + 6; y < y1; y += 7) d.r(x + 1, y, 3, 1, tone(c, -0.25));
}

const furniture = {
  'bed-head': hd((d) => {
    // headboard
    panel(d, 3, 0, 42, 10, '#c9d2db', { outline: '#6b7682' });
    d.r(5, 2, 38, 2, '#e4e9ee');
    d.r(17, 5, 14, 2, '#2f7f7a');
    // mattress (sheet)
    d.r(6, 9, 36, 39, '#9aa5b1');
    d.r(7, 9, 34, 39, P.sheet);
    d.r(7, 9, 2, 39, '#ffffff');
    d.r(37, 9, 4, 39, '#dce3ea');
    // pillow
    d.r(12, 12, 25, 13, '#0b0f1e', 0.08);
    panel(d, 11, 10, 25, 14, '#ffffff', { outline: '#b8c3ce', dark: '#e2e8ee' });
    d.r(15, 16, 17, 1, '#e2e8ee');
    d.r(11, 24, 25, 2, '#d5dce4');
    // side rails
    rail(d, 0, 20, 46, true);
    rail(d, 43, 20, 46, false);
  }),
  'bed-foot': hd((d) => {
    softShadow(d, 27, 44, 24, 4, 0.25);
    // mattress, blanket folded at the top
    d.r(6, 0, 36, 32, '#9aa5b1');
    d.r(7, 0, 34, 32, P.sheet);
    d.r(5, 2, 38, 30, '#4e7fb8');
    d.r(6, 2, 36, 29, P.blanket);
    d.r(6, 2, 36, 4, '#f4f7fa');
    d.r(6, 6, 36, 1, '#c9d3dc');
    d.r(6, 7, 3, 24, '#8bb5e2');
    d.r(37, 7, 5, 24, '#5f8ec4');
    for (const x of [17, 29]) d.r(x, 12, 1, 18, '#5f8ec4');
    // footboard with the chart holder
    panel(d, 3, 31, 42, 10, '#c9d2db', { outline: '#6b7682' });
    d.r(5, 33, 38, 1, '#e4e9ee');
    panel(d, 18, 32, 12, 7, '#f5f7f9', { outline: '#7d8794' });
    d.r(20, 34, 7, 1, '#7d8794');
    d.r(20, 36, 5, 1, '#7d8794');
    // wheels
    for (const x of [6, 37]) {
      d.r(x, 41, 5, 4, '#2a2f38');
      d.r(x + 1, 41, 2, 1, '#5b6470');
    }
    rail(d, 0, 0, 20, true);
    rail(d, 43, 0, 20, false);
  }),
  'iv-pole': hd((d) => {
    softShadow(d, 26, 43, 12, 3);
    // five-wheel base
    line(d, 24, 40, 13, 43, '#525c69');
    line(d, 24, 40, 35, 43, '#525c69');
    line(d, 24, 40, 19, 45, '#525c69');
    line(d, 24, 40, 30, 45, '#525c69');
    for (const [x, y] of [[12, 43], [35, 43], [18, 45], [30, 45]]) d.r(x, y, 3, 2, '#1f2633');
    // pole and hooks
    d.r(23, 4, 3, 37, P.steelDark);
    d.r(23, 4, 1, 37, P.steelLight);
    d.r(14, 3, 20, 2, P.steelDark);
    d.r(14, 3, 20, 1, P.steelLight);
    // IV bag
    d.r(15, 6, 10, 16, '#0b0f1e', 0.08);
    panel(d, 13, 5, 10, 16, '#eaf5fb', { outline: '#86aec4', light: '#ffffff', dark: '#cfe5f1' });
    d.r(14, 10, 8, 10, '#cbe5f3');
    d.r(15, 7, 5, 2, '#ffffff');
    d.r(15, 12, 5, 3, '#ffffff', 0.8);
    d.r(17, 21, 2, 4, '#b5d4e4');
    // tubing to the pump
    line(d, 18, 25, 17, 30, '#a8cbdd');
    line(d, 17, 30, 22, 33, '#a8cbdd');
    // pump
    panel(d, 25, 20, 12, 13, '#e3e8ed', { outline: '#6b7682' });
    d.r(27, 22, 8, 5, '#20252e');
    d.r(28, 23, 4, 1, '#53e08a');
    d.r(28, 25, 6, 1, '#4fc3a1');
    d.r(27, 29, 2, 2, '#d94b4b');
    d.r(31, 29, 2, 2, '#4a7fb0');
  }),
  curtain: hd((d) => {
    softShadow(d, 26, 44, 18, 2.5, 0.18);
    // ceiling track
    d.r(2, 0, 44, 3, P.steelDark);
    d.r(2, 0, 44, 1, P.steelLight);
    // mesh band at the top, then the fabric in soft folds
    for (let x = 6; x < 42; x++) {
      const k = (x - 6) % 8;
      const c = k < 2 ? '#6fb0aa' : k < 4 ? P.mint : k < 6 ? '#a9d8d3' : '#9ccfca';
      d.r(x, 9, 1, 32, c);
    }
    d.r(6, 3, 36, 6, '#e8f2f1');
    for (let x = 7; x < 41; x += 2) for (let y = 4; y < 8; y += 2) d.p(x, y, '#b9d7d4');
    d.r(6, 8, 36, 1, '#6fb0aa');
    // wavy hem
    for (let x = 6; x < 42; x++) {
      const w = (x - 6) % 8 < 4 ? 0 : 1;
      d.r(x, 41, 1, 1 + w, '#5d9e98');
    }
    d.r(6, 3, 1, 38, '#5d9e98');
    d.r(41, 3, 1, 38, '#5d9e98');
  }),
  sink: hd((d) => {
    softShadow(d, 26, 45, 21, 3);
    // cabinet
    panel(d, 3, 20, 42, 25, '#d9dee3', { outline: '#6b7682' });
    d.r(23, 22, 2, 21, '#9aa5b1');
    for (const x of [18, 28]) d.r(x, 28, 2, 6, '#7d8794');
    // counter and basin
    panel(d, 2, 11, 44, 11, '#f5f7f9', { outline: '#7d8794' });
    d.ellipse(24, 16, 13, 4, '#9aa8b5');
    d.ellipse(24, 15.5, 12, 3.2, '#c6d0d9');
    d.ellipse(24, 17, 3, 1, '#7d8794');
    // faucet
    d.r(22, 3, 4, 10, P.steelDark);
    d.r(22, 3, 1, 10, P.steelLight);
    d.r(22, 3, 9, 3, P.steelDark);
    d.r(22, 3, 9, 1, P.steelLight);
    d.r(29, 6, 2, 3, P.steelDark);
    // soap pump
    panel(d, 37, 3, 6, 9, '#5fb3ad', { outline: '#2f7f7a' });
    d.r(38, 1, 4, 2, '#7d8794');
  }),
  'visitor-chair': hd((d) => {
    softShadow(d, 26, 44, 17, 3.5);
    // legs
    for (const x of [9, 36]) d.r(x, 33, 3, 11, P.woodDeep);
    // back
    panel(d, 9, 4, 30, 20, '#3d6f9f', { outline: '#1e3d5c', light: '#5a8cbc' });
    d.r(13, 8, 22, 1, '#2f5f8a');
    d.r(13, 14, 22, 1, '#2f5f8a', 0.6);
    // seat
    panel(d, 9, 22, 30, 12, '#4a7fb0', { outline: '#1e3d5c', light: '#6f9fd0' });
    // wooden arms
    for (const x of [5, 37]) {
      panel(d, x, 17, 6, 17, P.wood, { outline: P.woodDeep, light: P.woodLight });
    }
  }),
  'bedside-table': hd((d) => {
    softShadow(d, 26, 44, 16, 3);
    panel(d, 8, 16, 32, 28, P.woodLight, { outline: P.woodDeep, light: '#dcc09a' });
    d.r(9, 17, 30, 4, '#dcc09a');
    d.r(9, 21, 30, 1, P.woodDark);
    d.r(10, 29, 28, 1, P.woodDark);
    d.r(21, 24, 6, 2, P.steelDark);
    d.r(21, 33, 6, 2, P.steelDark);
    // cup with a straw, tissue box
    panel(d, 13, 7, 8, 11, '#ffffff', { outline: '#9aa5b1' });
    d.r(14, 10, 6, 6, '#a9dcf3');
    line(d, 18, 2, 19, 9, '#e86f8a');
    panel(d, 25, 9, 11, 8, '#e9c46a', { outline: '#a8873a' });
    d.r(28, 7, 5, 3, '#ffffff');
  }),
  plant: hd((d) => {
    softShadow(d, 26, 44, 13, 3);
    // pot
    d.r(15, 30, 18, 14, '#c06a42');
    d.r(15, 30, 3, 14, '#d98a5f');
    d.r(29, 30, 4, 14, '#9a4f2e');
    d.r(13, 27, 22, 5, '#d98a5f');
    d.r(13, 27, 22, 1, '#eaa47c');
    d.r(13, 31, 22, 1, '#9a4f2e');
    d.r(15, 43, 18, 1, '#7d3f24');
    // leaves: dark ones behind, lit ones in front
    const leaves = [[14, 16, 8, 6, '#2f7040'], [33, 18, 8, 6, '#2f7040'], [24, 10, 9, 8, '#3f8f4f'], [17, 22, 8, 5, '#3f8f4f'],
      [31, 23, 8, 5, '#3f8f4f'], [20, 12, 6, 5, '#62b06f'], [28, 13, 6, 5, '#4fa05e'], [24, 20, 8, 6, '#4fa05e'], [15, 14, 4, 3, '#62b06f']];
    for (const [x, y, rx, ry, c] of leaves) {
      d.ellipse(x, y, rx, ry, tone(c, -0.35));
      d.ellipse(x - 0.5, y - 0.5, rx - 1, ry - 1, c);
      d.ellipse(x - rx * 0.3, y - ry * 0.3, rx * 0.4, ry * 0.35, tone(c, 0.25));
    }
    for (const [x, y] of [[21, 9], [17, 13], [27, 11], [30, 16]]) d.p(x, y, '#a6e0ae');
  }),
  bins: hd((d) => {
    softShadow(d, 26, 44, 21, 3);
    // trash bin
    panel(d, 3, 18, 19, 26, '#6b7682', { outline: '#3b434e', light: '#8e9aa6' });
    panel(d, 2, 15, 21, 5, '#8e9aa6', { outline: '#3b434e', light: '#b0bbc6' });
    for (const x of [8, 13, 18]) d.r(x, 22, 1, 19, '#5b6470');
    // biohazard bin
    panel(d, 26, 18, 19, 26, '#d94b4b', { outline: '#7a2525', light: '#ec7a7a' });
    panel(d, 25, 15, 21, 5, '#e86b6b', { outline: '#7a2525', light: '#f59a9a' });
    d.ellipse(35.5, 30, 5, 5, '#f2c84b');
    d.ellipse(35.5, 30, 3.2, 3.2, '#d94b4b');
    d.ellipse(35.5, 30, 1.4, 1.4, '#f2c84b');
    for (const [x, y] of [[35, 25], [31, 32], [39, 32]]) d.r(x, y, 2, 2, '#f2c84b');
  }),
};

/** Shared tiles that have a full-resolution drawing (the rest still use their 16px drawing, enlarged). */
export const structureHD = { ...floors, ...walls, ...doors, ...wallThings };
export const propsHD = furniture;
export { C };
