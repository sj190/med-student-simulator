// Full-resolution (32px) drawings for the rest of the shared hospital tiles: more floors, wall signs and
// boards, the elevator, and office, waiting-room and break-room furniture. Same rules as hospital-hd.mjs.
//
// Pieces that span tiles (keep these when redrawing):
//   - whiteboard-l / -m / -r sit side by side; the board is rows 6-25 with a tray at rows 26-27
//   - elevator: upper-l, upper-r on the upper wall row; lower-l, lower-r below; the doors meet at the
//     shared edge of the l and r tiles
//   - shelf-, supply-, vending- and fridge- "upper" tiles stand on top of their "lower" tiles
//   - couch-l + couch-r make one sofa; counters and desks join side by side

import { hd, rand } from '../lib/pixels.mjs';
import { ball, line, panel, softShadow, speckle, tone, vgrad } from '../lib/hd.mjs';
import { faceLowerHD, faceUpperHD } from './hospital-hd.mjs';

const W = {
  wood: '#b08a62', woodLight: '#c9a77c', woodTop: '#dcc09a', woodDark: '#8a6d4f', woodDeep: '#5f4a37',
  steel: '#b8c0c9', steelDark: '#7d8794', steelLight: '#e1e6eb', steelDeep: '#525c69',
};

// ---------------------------------------------------------------------------------------------
// Floors and overlays
// ---------------------------------------------------------------------------------------------
const floors = {
  carpet: hd((d) => {
    d.r(0, 0, 32, 32, '#5f7189');
    // low-pile loops: a faint diagonal weave plus scattered fibres
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y * 3) % 6 === 0) d.p(x, y, '#566781', 0.55);
    speckle(d, 0, 0, 32, 32, ['#566781', '#6c7f98', '#52637b'], 90, 9);
    speckle(d, 0, 0, 32, 32, ['#7488a1'], 18, 10, 0.8);
  }),
  'supply-floor': hd((d) => {
    for (const [qx, qy] of [[0, 0], [16, 0], [0, 16], [16, 16]]) {
      d.r(qx, qy, 16, 16, (qx + qy) % 32 ? '#c0c5c8' : '#c4c9cc');
      d.r(qx, qy, 16, 1, '#d4d8da', 0.8);
      d.r(qx, qy, 1, 16, '#d4d8da', 0.8);
      d.r(qx, qy + 15, 16, 1, '#aab0b4');
      d.r(qx + 15, qy, 1, 16, '#aab0b4');
    }
    speckle(d, 1, 1, 30, 30, ['#b6bcc0', '#d2d6d8'], 24, 13, 0.9);
  }),
  'break-floor': hd((d) => {
    // warm kitchen tiles
    for (const [qx, qy] of [[0, 0], [16, 0], [0, 16], [16, 16]]) {
      const c = (qx + qy) % 32 ? '#e6d3b3' : '#ecdcc0';
      d.r(qx, qy, 16, 16, c);
      d.r(qx + 1, qy + 1, 14, 1, '#f6ecd9', 0.9);
      d.r(qx + 1, qy + 1, 1, 14, '#f6ecd9', 0.9);
      d.r(qx, qy + 15, 16, 1, '#cdb690');
      d.r(qx + 15, qy, 1, 16, '#cdb690');
    }
    speckle(d, 1, 1, 30, 30, ['#dcc6a2', '#f0e3cb'], 18, 61, 0.8);
  }),
  light: hd((d) => {
    // a pool of light from a ceiling lamp
    for (let i = 0; i < 4; i++) d.ellipse(16, 16, 16 - i * 3.2, 12 - i * 2.4, '#ffffff', 0.045);
  }),
};

// ---------------------------------------------------------------------------------------------
// Things on the wall
// ---------------------------------------------------------------------------------------------
function plate(d, x, y, w, h, fill, edge) {
  d.r(x + 1, y + 1, w, h, '#0b0f1e', 0.16);
  panel(d, x, y, w, h, fill, { outline: edge });
}

function whiteboard(d, x0, x1, leftEdge, rightEdge) {
  faceUpperHD(d);
  const w = x1 - x0 + 1;
  d.r(x0 + 1, 7, w, 20, '#0b0f1e', 0.12);
  d.r(x0, 6, w, 20, '#fbfcfd');
  vgrad(d, x0, 7, w, 18, '#ffffff', '#eef2f5');
  d.r(x0, 6, w, 1, W.steelDark);
  d.r(x0, 7, w, 1, W.steelLight);
  d.r(x0, 25, w, 1, W.steelDark);
  if (leftEdge) {
    d.r(x0, 6, 1, 20, W.steelDark);
    d.r(x0 + 1, 7, 1, 18, W.steelLight);
  }
  if (rightEdge) d.r(x1, 6, 1, 20, W.steelDark);
  // marker tray
  d.r(x0, 26, w, 2, W.steel);
  d.r(x0, 26, w, 1, W.steelLight);
  d.r(x0, 28, w, 1, '#0b0f1e', 0.1);
}

/** One quarter of the 2 x 2 elevator (side 'l' or 'r'; upper or lower wall row). */
function elevator(d, side, upper) {
  const L = side === 'l';
  const X = (x, w = 1) => (L ? x : 32 - x - w); // mirror for the right half
  if (upper) faceUpperHD(d);
  else faceLowerHD(d);
  const top = upper ? 10 : 0;
  // steel frame
  d.r(X(4, 28), top, 28, 32 - top, '#5d6773');
  d.r(X(4, 2), top, 2, 32 - top, L ? W.steel : W.steelDeep);
  if (upper) {
    d.r(X(4, 28), 10, 28, 4, '#5d6773');
    d.r(X(4, 28), 10, 28, 1, W.steel);
    d.r(X(6, 26), 13, 26, 1, W.steelDeep);
    // floor indicator over the doors (the two halves make one display)
    d.r(X(20, 12), 2, 12, 6, '#1f2633');
    d.r(X(21, 11), 3, 11, 4, '#20252e');
    if (L) {
      d.r(27, 4, 3, 2, '#ffb347');
      d.p(28, 3, '#ffb347');
      d.r(23, 4, 2, 2, '#ffb347', 0.35);
    } else {
      d.r(2, 4, 2, 2, '#ffb347', 0.5);
      d.r(5, 3, 1, 3, '#ffb347', 0.5);
    }
  }
  // brushed steel door
  const py = upper ? 14 : 0;
  const ph = upper ? 18 : 26;
  const door = L ? '#c3cbd3' : '#b3bcc5';
  d.r(X(6, 26), py, 26, ph, door);
  for (const x of [9, 14, 22, 27]) d.r(X(x), py, 1, ph, tone(door, x % 2 ? 0.08 : -0.05), 0.7);
  d.r(X(7), py, 1, ph, W.steelLight, 0.9);
  d.r(X(31), py, 1, ph, W.steelDeep); // seam where the doors meet
  if (upper) d.r(X(6, 26), 14, 26, 2, '#000000', 0.15);
  else {
    // reflection of the hall light low on the doors, and the threshold
    d.r(X(8, 20), 18, 20, 4, '#ffffff', 0.1);
    d.r(X(4, 28), 26, 28, 6, W.steel);
    d.r(X(4, 28), 26, 28, 1, W.steelLight);
    for (let x = 6; x < 30; x += 4) d.r(X(x, 2), 28, 2, 1, W.steelDark);
    d.r(X(4, 28), 31, 28, 1, W.steelDark);
  }
}

const wallThings = {
  'face-sign': hd((d) => {
    faceUpperHD(d);
    plate(d, 6, 10, 20, 14, '#2f5f8a', '#1a2c42');
    d.r(7, 11, 18, 1, '#4a7fb0');
    d.r(9, 14, 14, 2, '#f5f7f9');
    d.r(9, 18, 9, 1, '#d3eef9');
    d.r(9, 20, 6, 1, '#d3eef9');
  }),
  'face-board': hd((d) => {
    faceUpperHD(d);
    plate(d, 2, 6, 28, 22, '#b98b5a', W.woodDeep);
    d.r(4, 8, 24, 18, '#c99d6b');
    speckle(d, 4, 8, 24, 18, ['#a97b4c', '#d9ae7c'], 50, 71);
    // pinned notes
    const note = (x, y, w, h, c, pin, lines) => {
      d.r(x + 1, y + 1, w, h, '#000000', 0.15);
      d.r(x, y, w, h, c);
      d.r(x, y, w, 1, tone(c, 0.2));
      for (let i = 0; i < lines; i++) d.r(x + 1, y + 3 + i * 2, w - 2 - (i % 2) * 2, 1, tone(c, -0.35));
      ball(d, x + w / 2, y + 0.5, 1.2, 1.2, pin);
    };
    note(5, 10, 8, 8, '#f5f7f9', '#d94b4b', 3);
    note(16, 9, 10, 6, '#e9c46a', '#4a7fb0', 2);
    note(17, 17, 9, 8, '#d3eef9', '#3f8f4f', 3);
    note(6, 20, 8, 5, '#f2a7a7', '#e9c46a', 1);
  }),
  'whiteboard-l': hd((d) => {
    whiteboard(d, 2, 31, true, false);
    d.r(6, 10, 14, 1, '#4a7fb0');
    d.r(6, 13, 20, 1, '#4a7fb0');
    d.r(6, 16, 10, 1, '#4a7fb0');
    d.r(6, 20, 12, 1, '#d94b4b');
    d.p(4, 10, '#2f5f8a');
    d.p(4, 13, '#2f5f8a');
    d.p(4, 16, '#2f5f8a');
  }),
  'whiteboard-m': hd((d) => {
    whiteboard(d, 0, 31, false, false);
    d.r(2, 10, 18, 1, '#3f8f4f');
    d.r(2, 13, 12, 1, '#4a7fb0');
    d.r(18, 13, 10, 1, '#4a7fb0');
    d.box(3, 17, 5, 5, '#d94b4b');
    d.r(10, 18, 14, 1, '#1f2633');
    d.r(10, 21, 9, 1, '#1f2633');
    d.r(12, 26, 6, 1, '#d94b4b'); // markers in the tray
    d.r(20, 26, 5, 1, '#4a7fb0');
  }),
  'whiteboard-r': hd((d) => {
    whiteboard(d, 0, 29, false, true);
    d.r(2, 10, 16, 1, '#1f2633');
    d.r(2, 13, 22, 1, '#1f2633');
    d.r(2, 16, 14, 1, '#1f2633');
    d.r(2, 20, 12, 1, '#3f8f4f');
    d.r(20, 25, 5, 1, '#7d8794'); // eraser
    d.r(20, 26, 5, 1, '#1f2633');
  }),
  'face-arrow': hd((d) => {
    faceUpperHD(d);
    plate(d, 2, 8, 28, 17, '#2f7f7a', '#1d5653');
    d.r(3, 9, 26, 1, '#5fb3ad');
    d.r(6, 12, 7, 1, '#8fc7c2');
    d.r(6, 17, 13, 2, '#ffffff');
    for (let i = 0; i < 5; i++) d.r(18 + i, 13 + i, 1, 10 - 2 * i, '#ffffff');
  }),
  'elevator-upper-l': hd((d) => elevator(d, 'l', true)),
  'elevator-upper-r': hd((d) => elevator(d, 'r', true)),
  'elevator-lower-l': hd((d) => elevator(d, 'l', false)),
  'elevator-lower-r': hd((d) => elevator(d, 'r', false)),
  'elevator-call': hd((d) => {
    faceLowerHD(d);
    plate(d, 10, 2, 12, 18, W.steel, W.steelDark);
    d.r(11, 3, 10, 1, W.steelLight);
    // up (lit) and down buttons
    d.ellipse(16, 8, 3.4, 3.4, '#ffe08a', 0.35);
    ball(d, 16, 8, 2.4, 2.4, '#f2c84b', '#8a6d1f');
    ball(d, 16, 15, 2.4, 2.4, '#9a8a5a', '#5d5444');
  }),
  'face-elevator-sign': hd((d) => {
    faceUpperHD(d);
    plate(d, 6, 8, 20, 17, '#2f5f8a', '#1a2c42');
    // up and down arrows
    for (let i = 0; i < 5; i++) d.r(11 - i, 12 + i, 1 + 2 * i, 1, '#ffffff');
    d.r(10, 17, 3, 4, '#ffffff');
    d.r(20, 12, 3, 4, '#ffffff');
    for (let i = 0; i < 5; i++) d.r(17 + i, 16 + i, 9 - 2 * i, 1, '#ffffff');
  }),
};

// ---------------------------------------------------------------------------------------------
// Furniture
// ---------------------------------------------------------------------------------------------
export function deskTop(d) {
  softShadow(d, 18, 29, 16, 2);
  d.r(0, 10, 32, 14, W.woodLight);
  d.r(0, 10, 32, 1, W.woodTop);
  for (const [x, y, w] of [[3, 14, 9], [16, 19, 11], [22, 13, 7]]) d.r(x, y, w, 1, tone(W.woodLight, -0.06), 0.8);
  d.r(0, 23, 32, 1, tone(W.woodLight, -0.15));
  d.r(0, 24, 32, 4, W.wood);
  d.r(0, 24, 32, 1, tone(W.wood, 0.12));
  d.r(0, 28, 32, 1, W.woodDark);
}

export function cartBody(d, body, dark, light) {
  softShadow(d, 18, 29, 13, 2.5);
  panel(d, 4, 8, 24, 20, body, { outline: dark, light, dark: tone(body, -0.15) });
  d.r(4, 6, 24, 3, W.steelDark);
  d.r(4, 6, 24, 1, W.steel);
  for (const y of [14, 20]) {
    d.r(5, y, 22, 1, dark);
    d.r(14, y - 3, 4, 1, light);
  }
  d.r(14, 24, 4, 1, light);
  for (const x of [6, 22]) {
    d.r(x, 28, 4, 3, '#1f2633');
    d.p(x + 1, 28, '#5b6470');
  }
}

export function shelf(d, top) {
  d.r(2, 0, 28, 32, W.woodDeep);
  d.r(4, 0, 24, 32, '#4d3c2c');
  d.r(2, 0, 1, 32, W.woodDark);
  if (top) {
    d.r(2, 0, 28, 3, W.woodDark);
    d.r(2, 0, 28, 1, W.woodLight);
  }
  const colors = ['#d94b4b', '#4a7fb0', '#e9c46a', '#3f8f4f', '#7a4fa0', '#f5f7f9', '#2f7f7a', '#b8562c'];
  const rnd = rand(top ? 81 : 83);
  for (const y of top ? [5, 18] : [3, 16]) {
    let x = 4;
    let i = 0;
    while (x < 27) {
      const w = 2 + Math.floor(rnd() * 2);
      const h = 9 + Math.floor(rnd() * 3);
      if (x + w > 28) break;
      const c = colors[(i * 3 + y) % colors.length];
      d.r(x, y + 11 - h, w, h, c);
      d.r(x, y + 11 - h, 1, h, tone(c, 0.2));
      d.r(x, y + 13 - h, w, 1, tone(c, -0.3)); // spine band
      x += w + (rnd() < 0.2 ? 1 : 0);
      i++;
    }
    d.r(2, y + 11, 28, 2, W.woodDark);
    d.r(2, y + 11, 28, 1, W.woodLight);
  }
  if (!top) d.r(2, 30, 28, 2, '#1f2633');
}

export function supplyRack(d, top) {
  d.r(2, 0, 2, 32, W.steelDark);
  d.r(28, 0, 2, 32, W.steelDark);
  d.r(2, 0, 1, 32, W.steelLight);
  const box = ['#e9c46a', '#f5f7f9', '#8fc7c2', '#d9a3a3', '#a8d8f0'];
  for (const y of top ? [9, 23] : [7, 21]) {
    const a = box[y % 5];
    const b = box[(y + 2) % 5];
    panel(d, 5, y - 7, 9, 7, a, { outline: tone(a, -0.45) });
    panel(d, 16, y - 6, 11, 6, b, { outline: tone(b, -0.45) });
    d.r(7, y - 4, 4, 1, '#ffffff', 0.7); // labels
    d.r(19, y - 3, 5, 1, '#ffffff', 0.7);
    d.r(4, y, 24, 2, W.steel);
    d.r(4, y, 24, 1, W.steelLight);
  }
  if (!top) d.r(2, 30, 28, 2, '#1f2633');
}

export function counterBase(d) {
  softShadow(d, 16, 30, 17, 2);
  d.r(0, 0, 32, 14, W.woodLight);
  d.r(0, 0, 32, 2, W.woodTop);
  d.r(0, 12, 32, 2, W.woodDark);
  d.r(0, 14, 32, 15, W.wood);
  d.r(0, 18, 32, 4, '#2f7f7a');
  d.r(0, 18, 32, 1, '#5fb3ad');
  d.r(0, 21, 32, 1, '#1d5653');
  d.r(0, 28, 32, 2, W.woodDeep);
}

export function kitchenCounter(d) {
  softShadow(d, 16, 30, 17, 2);
  d.r(0, 4, 32, 10, '#e3e8ed');
  d.r(0, 4, 32, 2, '#ffffff');
  d.r(0, 12, 32, 2, '#b8c0c9');
  speckle(d, 0, 6, 32, 6, ['#d4dbe2', '#f0f3f6'], 14, 91);
  d.r(0, 14, 32, 15, W.woodLight);
  d.r(0, 14, 32, 1, W.woodTop);
  d.r(15, 15, 2, 13, W.woodDark);
  for (const x of [11, 19]) d.r(x, 20, 2, 2, W.steelDark);
  d.r(0, 28, 32, 2, W.woodDark);
}

export function couch(d, left) {
  const X = (x, w = 1) => (left ? x : 32 - x - w);
  softShadow(d, left ? 20 : 12, 29, 16, 2.5);
  const dark = '#3f5863';
  const base = '#5f8291';
  const back = '#4f6d7a';
  const lit = '#7ea2b1';
  d.r(X(2, 30), 4, 30, 13, back);
  d.r(X(2, 30), 4, 30, 1, dark);
  d.r(X(4, 28), 6, 28, 9, base);
  d.r(X(4, 28), 6, 28, 1, lit);
  d.r(X(31), 6, 1, 9, dark); // cushion seam where the two halves meet
  d.r(X(2, 30), 16, 30, 8, base);
  d.r(X(2, 30), 16, 30, 1, lit);
  d.r(X(2, 30), 22, 30, 2, dark);
  d.r(X(31), 16, 1, 6, dark);
  // arm
  d.r(X(0, 6), 10, 6, 16, dark);
  d.r(X(1, 4), 11, 4, 13, back);
  d.r(X(1, 4), 10, 4, 2, lit);
  d.r(X(4, 2), 26, 2, 3, W.woodDeep);
}

/** An office chair seen from behind (body = backrest colour, dark = seat and outline). */
export function chairBack(d, body, dark) {
  softShadow(d, 17, 29, 10, 2.5);
  d.r(9, 25, 14, 2, '#1f2633');
  for (const x of [8, 15, 22]) d.r(x, 27, 2, 2, '#1f2633');
  d.r(14, 20, 4, 5, W.steelDark);
  d.r(14, 20, 1, 5, W.steel);
  panel(d, 6, 15, 20, 7, dark, { outline: tone(dark, -0.45) });
  panel(d, 8, 1, 16, 16, body, { outline: tone(dark, -0.35), light: tone(body, 0.18) });
  d.r(10, 4, 3, 9, '#ffffff', 0.1);
}

const furniture = {
  'desk-monitor': hd((d) => {
    deskTop(d);
    panel(d, 6, 0, 20, 14, '#2a2f38', { outline: '#11151c' });
    vgrad(d, 8, 2, 16, 10, '#2d8f74', '#1d5f50');
    d.r(9, 3, 10, 1, '#a6ecd9');
    d.r(9, 5, 7, 1, '#6fd0b4');
    d.r(9, 7, 12, 1, '#6fd0b4');
    d.r(9, 9, 5, 1, '#f2d45c');
    d.r(14, 14, 4, 2, '#2a2f38');
    panel(d, 8, 17, 16, 4, '#e3e8ed', { outline: '#9aa5b1' });
    for (let x = 10; x < 22; x += 2) d.p(x, 18, '#b8c0c9');
    panel(d, 26, 18, 3, 4, '#e3e8ed', { outline: '#9aa5b1' });
  }),
  'desk-papers': hd((d) => {
    deskTop(d);
    d.r(4, 12, 10, 11, '#0b0f1e', 0.1);
    panel(d, 3, 11, 10, 11, '#ffffff', { outline: '#b8c0c9' });
    panel(d, 5, 9, 10, 12, '#f5f7f9', { outline: '#b8c0c9' });
    for (const [y, w] of [[12, 6], [14, 5], [16, 6], [18, 3]]) d.r(7, y, w, 1, '#7d8794');
    // mug
    panel(d, 19, 9, 6, 7, '#d94b4b', { outline: '#7a2525' });
    d.r(20, 10, 4, 1, '#5a3a22');
    d.r(25, 11, 2, 3, '#a83a3a');
    // phone
    panel(d, 18, 18, 10, 5, '#1f2633', { outline: '#0b0f1e' });
    d.r(20, 19, 6, 1, '#4a5466');
  }),
  'office-chair': hd((d) => chairBack(d, '#3d5068', '#26344a')),
  printer: hd((d) => {
    softShadow(d, 18, 30, 14, 2);
    panel(d, 4, 15, 24, 15, '#6b7682', { outline: '#3b434e' });
    d.r(6, 22, 20, 1, '#4a5466');
    d.r(6, 25, 20, 1, '#4a5466');
    panel(d, 2, 6, 28, 11, '#e3e8ed', { outline: W.steelDark });
    d.r(6, 12, 16, 2, '#1f2633');
    panel(d, 8, 1, 16, 7, '#ffffff', { outline: W.steel });
    d.r(10, 3, 10, 1, '#d4dbe2');
    d.r(24, 9, 2, 1, '#44d17a');
    d.r(24, 11, 2, 1, '#7d8794');
  }),
  coffee: hd((d) => {
    softShadow(d, 17, 30, 16, 2);
    d.r(0, 12, 32, 4, W.woodLight);
    d.r(0, 12, 32, 1, W.woodTop);
    d.r(0, 16, 32, 13, W.woodDark);
    d.r(15, 17, 1, 11, W.woodDeep);
    d.r(11, 21, 2, 2, W.steel);
    d.r(18, 21, 2, 2, W.steel);
    d.r(0, 28, 32, 1, W.woodDeep);
    // machine with a carafe
    panel(d, 3, 0, 13, 14, '#1f2633', { outline: '#0b0f1e', light: '#3a4350' });
    d.r(5, 2, 9, 3, '#4a5466');
    d.p(12, 3, '#d94b4b');
    d.r(6, 7, 6, 6, '#5a3a22');
    d.r(6, 7, 6, 1, W.steelLight, 0.7);
    d.r(7, 8, 1, 4, '#ffffff', 0.3);
    // mugs, with steam from one
    panel(d, 19, 6, 5, 6, '#d94b4b', { outline: '#7a2525' });
    panel(d, 25, 6, 5, 6, '#4a7fb0', { outline: '#1e3d5c' });
    for (const [x, y] of [[21, 4], [22, 2], [21, 0]]) d.p(x, y, '#ffffff', 0.5);
  }),
  'shelf-lower': hd((d) => shelf(d, false)),
  'shelf-upper': hd((d) => shelf(d, true)),
  'crash-cart': hd((d) => {
    cartBody(d, '#d94b4b', '#7a2525', '#f0a0a0');
    panel(d, 8, 0, 16, 8, '#4a5466', { outline: '#1f2633' });
    d.r(10, 2, 8, 4, '#0b1510');
    line(d, 10, 4, 12, 4, '#53e08a');
    line(d, 13, 2, 14, 5, '#53e08a');
    d.r(15, 4, 3, 1, '#53e08a');
    d.r(20, 2, 2, 2, '#f2c84b');
  }),
  'med-cart': hd((d) => {
    cartBody(d, '#4a7fb0', '#1e3d5c', '#a8d8f0');
    panel(d, 9, 2, 14, 5, '#e3e8ed', { outline: '#9aa5b1' });
    d.r(11, 0, 3, 3, '#f5f7f9');
    d.r(11, 0, 3, 1, '#d94b4b');
    d.r(16, 1, 4, 2, '#e9c46a');
  }),
  wheelchair: hd((d) => {
    softShadow(d, 17, 29, 14, 2.5);
    for (const x of [6, 24]) d.r(x, 0, 2, 14, W.steelDark);
    panel(d, 8, 2, 16, 12, '#2d3e50', { outline: '#1a2430', light: '#3d5068' });
    panel(d, 8, 14, 16, 6, '#2d3e50', { outline: '#1a2430', light: '#3d5068' });
    // big wheels seen from the front
    for (const x of [2, 24]) {
      d.r(x, 10, 6, 18, '#1f2633');
      d.r(x + 2, 12, 2, 14, W.steel);
      d.r(x + 2, 12, 1, 14, W.steelLight);
    }
    d.r(10, 20, 3, 6, W.steelDark);
    d.r(19, 20, 3, 6, W.steelDark);
    d.r(8, 26, 6, 2, '#1f2633');
    d.r(18, 26, 6, 2, '#1f2633');
  }),
  'waiting-chairs': hd((d) => {
    softShadow(d, 17, 29, 16, 2.5);
    d.r(0, 24, 32, 2, W.steelDark);
    d.r(0, 24, 32, 1, W.steel);
    for (const x of [0, 16]) {
      panel(d, x + 2, 5, 12, 11, '#2f7f7a', { outline: '#1d5653', light: '#4fa39d' });
      panel(d, x + 2, 15, 12, 7, '#2f7f7a', { outline: '#1d5653', light: '#5fb3ad' });
      d.r(x + 4, 7, 2, 6, '#ffffff', 0.12);
    }
    d.r(2, 22, 2, 6, W.steelDark);
    d.r(28, 22, 2, 6, W.steelDark);
  }),
  'linen-cart': hd((d) => {
    softShadow(d, 18, 29, 13, 2.5);
    panel(d, 4, 4, 24, 22, '#4a7fb0', { outline: '#1e3d5c', light: '#6f9cc8' });
    d.r(6, 5, 9, 4, '#f4f7fa');
    d.r(6, 8, 9, 1, '#c9d3dc');
    d.r(16, 5, 10, 4, '#e3ecf4');
    d.r(16, 8, 10, 1, '#b8c6d4');
    d.r(2, 2, 28, 3, W.steel);
    d.r(2, 2, 28, 1, W.steelLight);
    for (const x of [4, 24]) {
      d.r(x, 26, 2, 2, W.steelDark);
      d.r(x, 28, 4, 3, '#1f2633');
    }
  }),
  'supply-lower': hd((d) => supplyRack(d, false)),
  'supply-upper': hd((d) => supplyRack(d, true)),
  counter: hd((d) => {
    counterBase(d);
    panel(d, 6, 3, 9, 7, '#ffffff', { outline: '#b8c0c9' });
    d.r(8, 5, 5, 1, W.steelDark);
    d.r(8, 7, 3, 1, W.steelDark);
    d.r(19, 5, 6, 2, '#2f5f8a'); // a pen
  }),
  'counter-computer': hd((d) => {
    counterBase(d);
    panel(d, 8, 0, 16, 10, '#3a4350', { outline: '#1f2633' });
    d.r(10, 2, 12, 6, '#4a5466');
    d.r(10, 2, 12, 1, '#5b6470');
    d.r(14, 10, 4, 2, '#3a4350');
  }),
  'counter-side': hd((d) => {
    d.r(6, 0, 20, 32, W.woodLight);
    d.r(6, 0, 2, 32, W.woodTop);
    d.r(24, 0, 2, 32, W.woodDark);
    d.r(26, 0, 4, 32, W.wood);
    d.r(26, 0, 2, 32, '#2f7f7a');
    d.r(28, 0, 2, 32, '#000000', 0.15);
    d.r(30, 0, 2, 32, '#0b0f1e', 0.08);
  }),
  'wet-floor': hd((d) => {
    softShadow(d, 17, 29, 9, 2);
    for (let y = 0; y < 24; y++) {
      const half = Math.floor(y / 3) + 2;
      d.r(16 - half, 3 + y, half * 2, 1, '#e9c46a');
      d.p(16 - half, 3 + y, '#b8952f');
      d.p(15 + half, 3 + y, '#b8952f');
    }
    d.r(14, 3, 4, 1, '#b8952f');
    // a tiny slipping figure
    d.r(14, 11, 2, 2, '#1f2633');
    line(d, 15, 13, 16, 18, '#1f2633');
    line(d, 16, 18, 19, 20, '#1f2633');
    line(d, 16, 18, 13, 21, '#1f2633');
    line(d, 15, 15, 12, 14, '#1f2633');
    d.r(9, 23, 14, 1, '#1f2633', 0.6);
    d.r(6, 27, 20, 2, '#b8952f');
  }),
  wow: hd((d) => {
    softShadow(d, 17, 29, 10, 2);
    d.r(14, 12, 3, 14, W.steelDark);
    d.r(14, 12, 1, 14, W.steel);
    d.r(8, 26, 16, 2, W.steelDark);
    for (const x of [7, 15, 23]) d.r(x, 28, 2, 2, '#1f2633');
    panel(d, 5, 10, 22, 4, '#e3e8ed', { outline: '#9aa5b1' });
    panel(d, 7, 0, 18, 11, '#2a2f38', { outline: '#11151c' });
    vgrad(d, 9, 2, 14, 7, '#2d8f74', '#1d5f50');
    d.r(10, 3, 7, 1, '#a6ecd9');
    d.r(10, 5, 10, 1, '#6fd0b4');
    panel(d, 20, 14, 4, 6, W.steel, { outline: W.steelDark });
  }),
  'vending-upper': hd((d) => {
    d.r(2, 2, 28, 30, '#2f5f8a');
    d.r(2, 2, 28, 2, '#4a7fb0');
    d.r(2, 2, 1, 30, '#21476a');
    d.r(28, 2, 2, 30, '#21476a');
    d.r(5, 6, 18, 26, '#1f3c5a');
    d.r(6, 7, 16, 25, '#d3eef9');
    const can = ['#d94b4b', '#e9c46a', '#62b06f', '#4a7fb0', '#f08a4b', '#7a4fa0'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const col = can[(r * 2 + c) % can.length];
        d.r(8 + c * 4, 8 + r * 8, 3, 6, col);
        d.r(8 + c * 4, 8 + r * 8, 1, 6, tone(col, 0.25));
      }
      d.r(7, 14 + r * 8, 14, 1, '#8e9aa6');
    }
    for (let i = 0; i < 8; i++) d.p(9 + i, 30 - i * 2, '#ffffff', 0.5); // glass glint
    panel(d, 24, 8, 4, 5, '#20252e', { outline: '#11151c' });
    d.r(25, 10, 2, 1, '#4fc3a1');
    panel(d, 24, 15, 4, 9, '#8e9aa6', { outline: '#5b6470' });
    for (let y = 17; y < 23; y += 2) d.r(25, y, 2, 1, '#e3e8ed');
  }),
  'vending-lower': hd((d) => {
    softShadow(d, 17, 30, 15, 2);
    d.r(2, 0, 28, 28, '#2f5f8a');
    d.r(2, 0, 1, 28, '#21476a');
    d.r(28, 0, 2, 28, '#21476a');
    d.r(5, 0, 18, 8, '#1f3c5a');
    d.r(6, 0, 16, 7, '#d3eef9');
    d.r(5, 8, 18, 2, '#8e9aa6');
    panel(d, 6, 14, 16, 8, '#1f2633', { outline: '#0b0f1e' });
    d.r(8, 16, 12, 4, '#3a4350');
    d.r(24, 4, 4, 2, '#1f2633'); // coin slot
    d.r(2, 26, 28, 2, '#21476a');
    d.r(4, 28, 24, 1, '#1f2633');
  }),
  'fridge-upper': hd((d) => {
    d.r(4, 2, 24, 30, '#f5f7f9');
    d.r(4, 2, 24, 2, '#ffffff');
    d.r(25, 3, 3, 29, '#e3e8ed');
    d.r(4, 2, 24, 1, W.steel);
    d.r(4, 2, 1, 30, W.steel);
    d.r(27, 2, 1, 30, W.steelDark);
    d.r(4, 17, 24, 2, W.steel);
    d.r(4, 19, 24, 1, '#ffffff');
    d.r(22, 7, 2, 8, W.steelDark);
    d.r(22, 22, 2, 10, W.steelDark);
    // notes on the door
    panel(d, 8, 22, 6, 5, '#e9c46a', { outline: '#a8873a' });
    panel(d, 11, 26, 5, 5, '#f2a7a7', { outline: '#b86a6a' });
  }),
  'fridge-lower': hd((d) => {
    softShadow(d, 17, 30, 13, 2);
    d.r(4, 0, 24, 28, '#f5f7f9');
    d.r(25, 0, 3, 28, '#e3e8ed');
    d.r(4, 0, 1, 28, W.steel);
    d.r(27, 0, 1, 28, W.steelDark);
    d.r(4, 26, 24, 2, W.steel);
    d.r(22, 0, 2, 10, W.steelDark);
    d.r(6, 28, 20, 2, W.steelDark);
  }),
  'kitchen-counter': hd(kitchenCounter),
  'kitchen-sink': hd((d) => {
    kitchenCounter(d);
    d.r(6, 6, 20, 6, '#8e9aa6');
    d.r(7, 7, 18, 4, '#aebbc6');
    d.r(7, 7, 18, 1, '#7d8794');
    d.r(15, 9, 2, 1, '#5b6470');
    d.r(14, 0, 3, 7, W.steelDark);
    d.r(14, 0, 1, 7, W.steelLight);
    d.r(14, 0, 7, 2, W.steelDark);
    d.r(14, 0, 7, 1, W.steelLight);
  }),
  microwave: hd((d) => {
    kitchenCounter(d);
    panel(d, 3, 0, 24, 12, '#1f2633', { outline: '#0b0f1e', light: '#3a4350' });
    d.r(5, 2, 14, 8, '#3a4350');
    d.r(6, 3, 4, 1, '#6b7682');
    d.r(6, 3, 1, 5, '#6b7682', 0.6);
    d.r(21, 2, 4, 2, '#4fc3a1');
    for (const y of [6, 8]) d.r(21, y, 4, 1, W.steel);
  }),
  'break-table': hd((d) => {
    softShadow(d, 18, 28, 13, 3);
    d.r(14, 17, 4, 9, W.steelDark);
    d.r(14, 17, 1, 9, W.steel);
    d.r(9, 26, 14, 2, W.steelDark);
    d.ellipse(16, 11, 14.5, 9.5, W.woodDark);
    d.ellipse(16, 10.5, 13.5, 8.3, W.woodLight);
    d.ellipse(15, 9.5, 11, 6, W.woodTop);
    // a cup and a plate with a sandwich
    panel(d, 7, 7, 5, 5, '#ffffff', { outline: '#9aa5b1' });
    d.r(8, 8, 3, 1, '#d94b4b');
    d.ellipse(21, 11, 4.5, 3, '#9aa5b1');
    d.ellipse(21, 10.8, 4, 2.5, '#ffffff');
    d.r(18, 9, 6, 3, '#e9c46a');
    d.r(18, 10, 6, 1, '#62b06f');
  }),
  'break-chair': hd((d) => {
    softShadow(d, 17, 29, 9, 2);
    d.r(8, 22, 2, 7, W.steelDark);
    d.r(22, 22, 2, 7, W.steelDark);
    panel(d, 8, 3, 16, 13, '#d94b4b', { outline: '#7a2525', light: '#ec7a7a' });
    panel(d, 8, 15, 16, 7, '#c84444', { outline: '#7a2525', light: '#ec7a7a' });
  }),
  'couch-l': hd((d) => couch(d, true)),
  'couch-r': hd((d) => couch(d, false)),
  'water-cooler': hd((d) => {
    softShadow(d, 17, 30, 9, 2);
    d.ellipse(16, 7, 7, 7, '#5fa8d4');
    d.ellipse(16, 7, 6, 6, '#9fd3f0');
    d.r(10, 6, 12, 5, '#7cc4ef');
    d.r(12, 2, 2, 5, '#ffffff', 0.7);
    d.r(14, 12, 4, 2, '#4a7fb0');
    panel(d, 8, 13, 16, 17, '#f5f7f9', { outline: W.steel });
    d.r(12, 16, 2, 4, '#4a7fb0');
    d.r(18, 16, 2, 4, '#d94b4b');
    d.r(11, 22, 10, 2, W.steelDark);
    d.r(11, 22, 10, 1, W.steel);
  }),
};

export const structureHD2 = { ...floors, ...wallThings };
export const propsHD2 = furniture;
