// Big pictures cut into tiles: a scene is painted once in pixel coordinates (e.g. 64x32 px for a 4x2-tile
// window) and each tile gets its own slice. Used for gallery windows, the nursery window, wall screens,
// aquariums and the like. A floor script adds the tiles with pictureTiles() and their art with pictureArt().
//
//   const TILES = [...pictureTiles('nursery-glass', 4, 2, true)];   // nursery-glass-0-0 ... nursery-glass-3-1
//   const ART = { ...pictureArt('nursery-glass', 4, 2, nurseryScene) };
//   picture(f, 'nursery-glass', 4, 2, x, y);                           // walls layer, x..x+3, y..y+1

import { rand } from './pixels.mjs';

/** Art for one tile (column c, row r) of a picture painted by scene(P). P has p, r, ellipse in picture px. */
export const slice = (scene, c, r) => (d) => {
  const ox = c * 16;
  const oy = r * 16;
  scene({
    p: (x, y, col, a) => d.p(x - ox, y - oy, col, a),
    r: (x, y, w, h, col, a) => d.r(x - ox, y - oy, w, h, col, a),
    ellipse: (cx, cy, rx, ry, col, a) => d.ellipse(cx - ox, cy - oy, rx, ry, col, a),
  });
};

/** Tile list entries for a cols x rows picture: name-c-r, all blocking or not. */
export const pictureTiles = (name, cols, rows, blocks = true) =>
  Array.from({ length: cols * rows }, (_, i) => [`${name}-${i % cols}-${Math.floor(i / cols)}`, blocks]);

/**
 * Art entries for a cols x rows picture painted by scene(P). base(d, c, r), if given, paints each tile
 * first (e.g. the wall face behind a screen: faceUpper on row 0, the floor's lower face on row 1).
 */
export const pictureArt = (name, cols, rows, scene, base) =>
  Object.fromEntries(Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const art = slice(scene, c, r);
    return [`${name}-${c}-${r}`, base ? (d) => { base(d, c, r); art(d); } : art];
  }));

/** Puts a picture on a layer ('walls' for wall pictures, 'decor' for furniture, 'above' for tops). */
export function picture(f, name, cols, rows, x, y, layer = 'walls') {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) f.put(layer, x + c, y + r, f.F(`${name}-${c}-${r}`));
}

/**
 * A freestanding aquarium, 32x32 px (2x2 tiles). The top row goes on the Above layer (drawn over people
 * behind it), the bottom row (tank and stand) on the Decor layer and blocks.
 */
export function aquariumScene(P) {
  // stand
  P.ellipse(17, 30.5, 15, 2, '#000000', 0.2);
  P.r(1, 21, 30, 9, '#6b4a30'); P.r(1, 21, 30, 1, '#8a6545'); P.r(1, 29, 30, 1, '#4a3322');
  P.r(15, 22, 1, 7, '#4a3322'); P.r(6, 25, 3, 1, '#c9a24a'); P.r(23, 25, 3, 1, '#c9a24a');
  // tank: water with a light gradient, gravel, plants, a rock
  P.r(2, 3, 28, 18, '#3f8fbf');
  P.r(2, 3, 28, 6, '#5fb0d8');
  P.r(2, 9, 28, 4, '#4fa0cc');
  P.r(2, 17, 28, 4, '#c9b38a');
  const rnd = rand(41);
  for (let i = 0; i < 26; i++) P.p(2 + Math.floor(rnd() * 28), 17 + Math.floor(rnd() * 4), ['#a8916a', '#e0cfa8', '#8a7a5c'][i % 3]);
  P.ellipse(22, 17, 4, 2.5, '#7d8794'); P.ellipse(21.5, 16.5, 3, 1.5, '#9aa3ad');
  for (const [x, h, c] of [[5, 9, '#3f8f4f'], [7, 6, '#62b06f'], [11, 7, '#3f8f4f'], [26, 10, '#357a43'], [28, 6, '#62b06f']]) {
    for (let y = 0; y < h; y++) P.p(x + (Math.floor(y / 2) % 2), 17 - y, c);
  }
  // fish: [x, y, body, fin, facing right]
  const fish = (x, y, body, fin, right) => {
    P.ellipse(x, y, 2.2, 1.3, body);
    P.r(right ? x - 4 : x + 2, y - 1, 2, 3, fin);
    P.p(right ? x + 1 : x - 1, y - 1, '#1f2633');
  };
  fish(9, 7, '#f28c28', '#e85d5d', true);
  fish(21, 10, '#f2c94c', '#e9a53a', false);
  fish(14, 13, '#7cc4ff', '#4a7fb0', true);
  fish(25, 5, '#f28c28', '#f2c94c', false);
  for (const [x, y] of [[18, 4], [19, 7], [18, 10], [19, 13]]) P.p(x, y, '#d3eef9');
  // glass shine, frame and lid with a light
  for (let y = 3; y < 21; y++) P.r(4 + Math.floor((y - 3) / 3), y, 2, 1, '#ffffff', 0.18);
  P.r(1, 2, 30, 1, '#2a313d'); P.r(1, 21, 30, 1, '#2a313d');
  P.r(1, 2, 1, 19, '#2a313d'); P.r(30, 2, 1, 19, '#2a313d');
  P.r(1, 0, 30, 3, '#3b4455'); P.r(1, 0, 30, 1, '#5d6773'); P.r(8, 2, 16, 1, '#fffbe0', 0.7);
}
