import { blend, shade, dots, paintWelt, GAUZE_SHADE, WHITE, type Painter, type Tones } from '../common';

// Neck finding overlays (upper layer, drawn with the unmoved body painter, so they stay put when the
// head bows or tilts). Drawn with the legacy painter (old grid).
// Hooks, called by body-upper.ts:
//   paintNeckFindings   right after the plain neck: jvd, thin-wasted (tendons, collarbones),
//                       thyroid-nodule-right, goiter, retractions, acanthosis-nigricans, webbed-neck,
//                       head-tilt (tight neck muscle), rash-maculopapular, urticaria, central-line-site-red,
//                       port-right, central-line-right, dialysis-catheter
//   paintNeckOverFace   after the face and head extras, before the hair: rash-trunk,
//                       hypopigmented-macules-trunk (neck patches), neck-lymph-nodes, cervical-collar,
//                       laryngectomy-stoma, neck-dressing-left

/** Hook: right after the plain neck. */
export function paintNeckFindings(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const { rect, px, line } = p;
  if (f.has('jvd')) {
    // full jugular vein on the side of the neck
    p.line([[43, 34], [43, 31], [44, 28]], '#7d6aa8');
    px(42, 33, shade(t.skinShade, -0.15));
  }
  if (f.has('thin-wasted')) {
    rect(44, 29, 1, 4, t.skinShade); // neck tendons
    rect(47, 29, 1, 4, t.skinShade);
    rect(42, 35, 2, 1, t.skin); // collarbones showing
    rect(48, 35, 2, 1, t.skin);
  }
  if (f.has('thyroid-nodule-right')) {
    // a single round lump on the right side of the lower neck (patient's right = viewer's left)
    rect(41, 30, 4, 3, t.skin);
    px(42, 29, t.skin); px(43, 29, t.skin);
    px(42, 30, t.skinLight); px(43, 30, t.skinLight);
    px(40, 31, t.skinShade); px(41, 33, t.skinShade); px(42, 33, t.skinShade); px(43, 33, t.skinShade); px(44, 32, t.skinShade);
  }
  if (f.has('goiter')) {
    // smooth swelling across the front of the lower neck
    rect(42, 29, 8, 1, t.skin);
    rect(41, 30, 10, 4, t.skin);
    rect(49, 30, 2, 4, t.skinShade);
    rect(42, 34, 8, 1, t.skinShade);
    rect(43, 30, 4, 1, t.skinLight);
    px(45, 33, t.skinShade); // faint dip between the two lobes
  }
  if (f.has('retractions')) {
    // skin sucked in above the breastbone and along the collarbones with each breath
    rect(45, 33, 2, 2, t.skinDark);
    px(44, 34, t.skinShade);
    px(47, 34, t.skinShade);
    rect(42, 34, 2, 1, t.skinDark);
    rect(48, 34, 2, 1, t.skinDark);
  }
  if (f.has('acanthosis-nigricans')) {
    // dark, velvety skin in the folds on the sides of the lower neck (kept off the chin so it can't read as a beard)
    const dark = blend(t.skin, '#2a1d14', 0.4);
    rect(42, 31, 1, 4, dark);
    rect(49, 31, 1, 4, dark);
    px(43, 33, dark);
    px(48, 33, dark);
    px(43, 34, shade(dark, -0.15));
    px(48, 34, shade(dark, -0.15));
  }
  if (f.has('webbed-neck')) {
    // pterygium colli: broad folds of skin running from the sides of the neck out to the shoulders
    for (let y = 29; y < 34; y++) {
      const w = y - 28;
      rect(42 - w, y, w, 1, t.skin);
      rect(50, y, w, 1, t.skin);
      px(42 - w, y, t.skinShade); // outer edge of each fold
      px(49 + w, y, t.skinShade);
    }
    line([[41, 29], [37, 33]], t.skinShade); // crease where each fold meets the neck
    line([[50, 29], [54, 33]], t.skinShade);
  }
  if (f.has('head-tilt')) {
    // tight neck muscle running from behind the ear down to the breastbone
    line([[48, 29], [48, 30], [47, 32], [46, 34]], t.skinLight);
    line([[49, 29], [49, 30], [48, 32], [47, 34]], t.skinDark);
  }
  if (f.has('rash-maculopapular')) {
    dots(p, [[43, 30], [47, 29], [46, 32], [43, 35], [44, 35], [47, 36], [45, 37]], blend(t.skin, '#c84a4a', 0.55));
  }
  if (f.has('urticaria')) {
    paintWelt(p, t, 45, 29);
    paintWelt(p, t, 44, 35);
  }
  if (f.has('central-line-site-red')) {
    // redness of the skin around a central line's insertion site
    const red = blend(t.skin, '#d0453a', 0.45);
    rect(41, 30, 5, 5, red);
    px(41, 30, t.skin);
    px(45, 34, t.skin);
  }
  if (f.has('port-right')) {
    // implanted port below the right collarbone, accessed: a clear dressing over the needle, one line running up and over the shoulder
    rect(37, 37, 5, 4, '#eef4f6');
    rect(37, 37, 5, 1, '#d4dde2');
    rect(38, 38, 3, 2, '#c9d3da');
    px(39, 38, '#7f8c96');
    p.line([[38, 37], [36, 35], [35, 33]], '#f2f2f2');
  }
  if (f.has('central-line-right')) {
    // central venous catheter in the right side of the neck: clear dressing, a single line, then three thin limbs with caps on the upper chest
    rect(42, 31, 3, 3, '#eef4f6');
    px(43, 32, '#9aa7b1');
    p.line([[43, 34], [43, 36]], '#f2f2f2');
    p.line([[43, 37], [41, 39]], '#f2f2f2');
    p.line([[43, 37], [43, 39]], '#f2f2f2');
    p.line([[43, 37], [45, 39]], '#f2f2f2');
    px(41, 40, '#e8e8e8');
    px(43, 40, '#2f6fb3');
    px(45, 40, '#8a5a3a');
  }
  if (f.has('dialysis-catheter')) {
    // temporary dialysis line in the right side of the neck: clear dressing, then two limbs with red and blue caps on the upper chest
    rect(42, 31, 3, 3, '#eef4f6');
    px(43, 32, '#9aa7b1');
    p.line([[43, 34], [42, 37], [41, 39]], '#f2f2f2');
    p.line([[44, 34], [44, 37], [44, 39]], '#f2f2f2');
    rect(40, 39, 2, 2, '#c0392b');
    rect(43, 39, 2, 2, '#2f6fb3');
  }
}

/** Hook: after the face and head extras, before the hair on top. */
export function paintNeckOverFace(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const { rect, px } = p;
  if (f.has('rash-trunk')) {
    // small rosy blanching spots on the neck and upper chest; the face is spared
    const rose = blend(t.skin, '#e0566a', 0.45);
    for (const [x, y] of [[42, 30], [45, 31], [48, 30], [43, 33], [47, 33], [44, 35], [46, 36], [49, 32], [42, 34]]) px(x, y, rose);
  }
  if (f.has('hypopigmented-macules-trunk')) {
    const pale = blend(t.skin, '#f4e9dc', 0.45);
    rect(43, 30, 2, 2, pale);
    rect(47, 32, 2, 2, pale);
    px(46, 29, pale);
  }
  if (f.has('neck-lymph-nodes')) {
    // lumps under the jaw along both sides of the neck
    for (const [x, y] of [[41, 29], [41, 32]]) {
      rect(x, y, 2, 2, t.skin);
      px(x, y, t.skinLight);
    }
    for (const [x, y] of [[49, 29], [49, 32]]) {
      rect(x, y, 2, 2, t.skinShade);
      px(x + 1, y + 1, t.skinDark);
    }
  }
  if (f.has('cervical-collar')) paintCollar(p);
  if (f.has('laryngectomy-stoma')) {
    // total laryngectomy: a round opening in the lower front of the neck, pink rim around a dark airway, a curved scar above it
    rect(44, 32, 4, 3, blend(t.skin, '#c46a6a', 0.5));
    rect(45, 33, 2, 1, '#3a1f22');
    px(45, 32, blend(t.skin, '#d98a8a', 0.6));
    p.line([[42, 30], [44, 31], [48, 31], [50, 30]], shade(t.skin, -0.3));
  }
  if (f.has('neck-dressing-left')) {
    // gauze dressing taped along the left side of the neck (viewer's right), along the front edge of the neck muscle
    rect(48, 29, 3, 5, WHITE);
    rect(48, 33, 3, 1, GAUZE_SHADE);
    px(50, 29, GAUZE_SHADE);
    rect(48, 28, 3, 1, '#e8dcc0'); // tape
    rect(48, 34, 3, 1, '#e8dcc0');
  }
}

/** cervical-collar: rigid neck brace from under the chin to the collarbones, with a front opening. */
function paintCollar({ rect }: Painter): void {
  rect(41, 28, 10, 1, '#a8987a'); // chin rest
  rect(39, 29, 14, 6, '#ece4cf');
  rect(38, 31, 16, 4, '#ece4cf');
  rect(39, 29, 14, 1, '#d8ccb0');
  rect(50, 29, 3, 6, '#cdbf9e'); // shade on the far side
  rect(52, 31, 2, 4, '#cdbf9e');
  rect(38, 35, 16, 1, '#a8987a');
  rect(44, 31, 4, 2, '#4a4a52'); // front opening
  rect(38, 32, 1, 2, '#5d7fa8'); // straps
  rect(53, 32, 1, 2, '#5d7fa8');
}
