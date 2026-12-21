import { blend, shade, dots, paintWelt, GAUZE_SHADE, WHITE, type Painter, type Tones } from '../common';

// Neck finding overlays (upper layer, drawn with the unmoved body painter, so they stay put when the
// head bows or tilts). Drawn with the legacy painter (old grid).
// Hooks, called by body-upper.ts:
//   paintNeckFindings   right after the plain neck: flushing (red neck), jvd, thin-wasted (tendons, collarbones),
//                       thyroid-nodule-right, goiter, retractions, acanthosis-nigricans, webbed-neck,
//                       head-tilt (tight neck muscle), rash-maculopapular, urticaria, central-line-site-red,
//                       port-right, central-line-right, dialysis-catheter
//   paintNeckOverFace   after the face and head extras, before the hair: rash-trunk,
//                       hypopigmented-macules-trunk (neck patches), neck-lymph-nodes, cervical-collar,
//                       laryngectomy-stoma, neck-dressing-left

/** Hook: right after the plain neck. */
export function paintNeckFindings(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const { rect, px, line } = p;
  if (f.has('flushing')) {
    // flushing: the red runs from the cheeks down the whole neck to the upper chest (neckline: findings/torso.ts)
    rect(42, 28, 8, 7, blend(t.skinShade, '#d9534f', 0.42));
    rect(43, 28, 6, 4, blend(t.skin, '#d9534f', 0.38));
  }
  if (f.has('jvd')) {
    // distended jugular vein on the patient's right side of the neck (viewer's left): a thick purple cord from the
    // collarbone up to the angle of the jaw, with a light edge so it stands out as raised
    const vein = blend(t.skin, '#4a3d8f', 0.6);
    rect(43, 31, 2, 4, vein); // full, bulging lower part
    rect(44, 29, 1, 2, vein);
    px(43, 35, vein); // runs on down to the collarbone
    px(43, 30, t.skinLight); // raised edge catching the light
    px(42, 31, t.skinLight);
    px(42, 32, t.skinLight);
    px(45, 30, shade(t.skinShade, -0.1)); // shadow beside the cord
    px(45, 32, shade(t.skinShade, -0.1));
  }
  if (f.has('thin-wasted')) {
    rect(44, 29, 1, 4, t.skinShade); // neck tendons
    rect(47, 29, 1, 4, t.skinShade);
    rect(42, 35, 2, 1, t.skin); // collarbones showing
    rect(48, 35, 2, 1, t.skin);
  }
  if (f.has('thyroid-nodule-right')) {
    // a single round lump on the right side of the lower neck (patient's right = viewer's left), pushing out past
    // the edge of the neck: lit on top, a dark rim underneath
    rect(41, 30, 4, 4, t.skin);
    rect(40, 31, 6, 2, t.skin);
    px(41, 30, t.skinShade);
    rect(42, 30, 2, 1, t.skinLight);
    px(41, 31, t.skinLight);
    px(40, 32, t.skinShade);
    px(45, 32, t.skinShade);
    rect(42, 34, 3, 1, t.skinDark); // shadow under the lump
    px(41, 33, t.skinDark);
    px(44, 33, t.skinShade);
  }
  if (f.has('goiter')) {
    // smooth, two-lobed swelling across the front of the lower neck, wider than the neck itself
    rect(42, 29, 8, 1, t.skin);
    rect(41, 30, 10, 4, t.skin);
    rect(40, 31, 12, 3, t.skin);
    rect(41, 34, 10, 1, t.skin);
    rect(42, 30, 3, 1, t.skinLight); // light on the top of each lobe
    rect(47, 30, 2, 1, t.skinLight);
    px(41, 31, t.skinLight);
    rect(50, 31, 2, 3, t.skinShade); // far side in shade
    px(50, 30, t.skinShade);
    px(40, 33, t.skinShade);
    rect(45, 32, 2, 2, t.skinShade); // dip between the two lobes
    rect(41, 35, 10, 1, t.skinDark); // shadow under the swelling
    px(45, 34, t.skinDark);
    px(46, 34, t.skinDark);
  }
  if (f.has('retractions')) {
    // skin sucked in with each breath: a deep notch above the breastbone and hollows above both collarbones,
    // with the collarbones standing out as light ridges below them
    const deep = shade(t.skinDark, -0.25);
    rect(45, 31, 2, 4, t.skinDark);
    rect(45, 33, 2, 2, deep);
    px(44, 34, t.skinDark);
    px(47, 34, t.skinDark);
    rect(42, 33, 2, 2, t.skinDark);
    rect(48, 33, 2, 2, t.skinDark);
    px(42, 34, deep);
    px(49, 34, deep);
    rect(42, 35, 3, 1, t.skinLight); // collarbones
    rect(47, 35, 3, 1, t.skinLight);
  }
  if (f.has('acanthosis-nigricans')) {
    // dark, thick, velvety bands in the folds on the sides of the lower neck (kept off the chin so it can't read as a beard)
    const dark = blend(t.skin, '#2a1d14', 0.55);
    const fold = shade(dark, -0.25);
    rect(42, 30, 2, 5, dark);
    rect(48, 30, 2, 5, dark);
    px(44, 33, dark);
    px(47, 33, dark);
    for (const y of [31, 33]) {
      rect(42, y, 2, 1, fold); // velvety ridges
      rect(48, y, 2, 1, fold);
    }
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
    // a raised, lit cord with a dark groove on each side
    line([[47, 29], [47, 30], [46, 32], [45, 34], [45, 35]], shade(t.skinShade, -0.12));
    line([[48, 29], [48, 30], [47, 32], [46, 34], [46, 35]], t.skinLight);
    line([[49, 29], [49, 31], [48, 32], [47, 34], [47, 35]], shade(t.skinDark, -0.12));
  }
  if (f.has('rash-maculopapular')) {
    // red spots and small blotches down the neck and onto the upper chest
    const red = blend(t.skin, '#c8323a', 0.65);
    dots(p, [[43, 30], [47, 29], [46, 32], [48, 31], [42, 33], [44, 33], [49, 34], [43, 35], [44, 35], [47, 36], [45, 37], [48, 35]], red);
    rect(45, 29, 2, 1, red);
  }
  if (f.has('urticaria')) {
    paintWelt(p, t, 45, 29);
    paintWelt(p, t, 44, 35);
  }
  if (f.has('central-line-site-red')) {
    // redness of the skin around a central line's insertion site
    // (a wide patch, so a clear ring of red still shows around the line's dressing)
    const red = blend(t.skin, '#d0453a', 0.45);
    rect(42, 29, 4, 1, red);
    rect(41, 30, 6, 5, red);
    rect(42, 35, 4, 1, red);
    rect(42, 30, 4, 5, blend(t.skin, '#c0302a', 0.7)); // angrier red close to the site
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
    // many rosy spots, densest on the neck and in the neckline
    const rose = blend(t.skin, '#e0566a', 0.62);
    dots(p, [[43, 29], [46, 29], [42, 30], [45, 31], [48, 30], [44, 32], [49, 32], [43, 33], [47, 33], [42, 34], [45, 34],
      [48, 34], [44, 35], [47, 35], [46, 36], [43, 36], [45, 37]], rose);
  }
  if (f.has('hypopigmented-macules-trunk')) {
    // clearly paler, flat patches on the neck (no redness)
    const pale = blend(t.skin, '#f4ece2', 0.6);
    rect(43, 30, 3, 2, pale);
    px(44, 29, pale);
    rect(47, 32, 2, 2, pale);
    px(49, 33, pale);
  }
  if (f.has('neck-lymph-nodes')) {
    // a chain of round lumps under the jaw down both sides of the neck, bulging past its outline
    for (const [x, y] of [[40, 29], [41, 32]]) {
      rect(x, y, 3, 2, t.skin);
      px(x, y, t.skinLight);
      px(x + 1, y, t.skinLight);
      rect(x, y + 2, 3, 1, t.skinDark); // shadow under each lump
    }
    for (const [x, y] of [[49, 29], [48, 32]]) {
      rect(x, y, 3, 2, t.skinShade);
      px(x, y, t.skin);
      rect(x, y + 2, 3, 1, t.skinDark);
      px(x + 2, y + 1, t.skinDark);
    }
  }
  if (f.has('cervical-collar')) paintCollar(p);
  if (f.has('laryngectomy-stoma')) {
    // total laryngectomy: a round opening in the lower front of the neck, pink rim around a dark airway, a curved scar above it
    const rim = blend(t.skin, '#c84e5a', 0.65);
    rect(44, 31, 4, 4, rim);
    rect(43, 32, 6, 2, rim);
    rect(45, 32, 2, 2, '#2a1418'); // the airway
    px(44, 31, blend(t.skin, '#e3a0a0', 0.6));
    p.line([[42, 29], [43, 30], [48, 30], [49, 29]], shade(t.skin, -0.38)); // scar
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
