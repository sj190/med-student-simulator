import { blend, shade, dots, OUT, WHITE, GAUZE_SHADE, TAPE, type BodyLook, type Painter, type Tones } from '../common';

// Face finding overlays (upper layer, drawn with the face painter, which follows a bowed or tilted head).
// Drawn with the legacy painter (old grid). The plain face (neutral / unwell eyes, nose, mouth) is in
// body-head.ts, which calls these hooks in this order:
//   paintFaceSkin       before the eyes: flushing, malar-rash, thin-wasted, temporal-wasting, acne,
//                       acne-severe, rash-maculopapular, perioral-paint-rash, scalp-psoriasis, rash-face-confluent
//   paintEyesOverride   eyes instead of the plain ones: drowsy, endotracheal-tube (closed), ptosis,
//                       proptosis, masked-face, flat-affect
//   paintEyeFindings    after the eyes: ptosis-right, miosis, mydriasis, angle-closure-left, cataracts, tearful,
//                       periorbital-edema, eyes-up, esotropia-right/-left, orbital-swelling-right/-left
//   paintNoseFindings   after the nose: saddle-nose, nose-papule, nose-dressing, retractions (nostrils)
//   paintMouthOverride  mouth instead of the plain one: kussmaul / tachypnea (open), masked-face, flat-affect
//   paintMouthFindings  after the mouth: orofacial-dyskinesia, gingival-hypertrophy, taut-face, drooling,
//                       angioedema, dry-mucosa / red-cracked-lips (cracks), facial-droop-left/-right,
//                       facial-palsy-left/-right, red-eye-left/-right, facial-hair, unkempt (stubble),
//                       diaphoresis, facial-soot
// (Colour-only findings such as jaundice or cyanosis change the tones in common.ts.)

/** Mouth open from fast or deep breathing. */
function breathingHardOf(f: ReadonlySet<string>): boolean {
  return f.has('kussmaul') || f.has('tachypnea');
}

/** Hook: skin colour and marks on the face, before the eyes. */
export function paintFaceSkin(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const { rect } = p;
  if (f.has('flushing')) {
    // the whole face turns red (the shaded far side too), deepest over the cheeks
    const flush = (c: string, k: number) => blend(c, '#d9534f', k);
    if (f.has('moon-face')) {
      rect(39, 13, 13, 15, flush(t.skin, 0.22)); // the wider moon face keeps its own outline and ruddy cheeks
    } else {
      rect(38, 13, 16, 14, flush(t.skin, 0.22));
      rect(39, 27, 13, 1, flush(t.skin, 0.22));
      rect(52, 14, 2, 13, flush(t.skinShade, 0.22));
      rect(40, 13, 4, 2, flush(t.skinLight, 0.22));
    }
    rect(39, 21, 4, 3, flush(t.skin, 0.5));
    rect(49, 21, 4, 3, flush(t.skin, 0.5));
    rect(40, 24, 2, 1, flush(t.skin, 0.5));
    rect(50, 24, 2, 1, flush(t.skin, 0.5));
  }
  if (f.has('malar-rash')) {
    const red = blend(t.skin, '#c2413f', 0.62);
    rect(39, 21, 5, 2, red); // butterfly: both cheeks and the bridge of the nose
    rect(40, 23, 3, 1, red);
    rect(48, 21, 5, 2, red);
    rect(49, 23, 3, 1, red);
    rect(44, 20, 4, 2, red);
  }
  paintSkinMarks(p, t, f);
}

/** Hook: draws the eyes (with brows) for findings that replace the plain eyes; returns false to draw the plain eyes. */
export function paintEyesOverride(p: Painter, t: Tones, f: ReadonlySet<string>, brow: string): boolean {
  const { rect, px } = p;
  if (f.has('drowsy') || f.has('endotracheal-tube')) {
    for (const x of [41, 48]) {
      rect(x, 16, 3, 1, brow);
      rect(x, 18, 3, 1, t.skinShade); // closed lids
      rect(x, 19, 3, 1, blend(t.skinDark, OUT, 0.5)); // lash line
    }
  } else if (f.has('ptosis')) {
    for (const x of [41, 48]) {
      rect(x, 15, 3, 1, brow); // brows lifted, trying to raise the lids
      rect(x, 17, 3, 1, t.skinShade); // lids hang over the top half of the eyes
      rect(x, 18, 3, 1, blend(t.skinShade, OUT, 0.6)); // heavy dark lid edge
      rect(x, 19, 3, 1, t.eyeWhite);
      px(x + 1, 19, OUT);
    }
  } else if (f.has('proptosis')) {
    for (const x of [41, 48]) {
      rect(x, 15, 3, 1, brow);
      rect(x, 16, 3, 1, t.skinShade); // lids pulled back
      rect(x, 17, 3, 3, t.eyeWhite); // wide eyes, white showing above the iris
      rect(x + 1, 18, 1, 2, OUT);
    }
  } else if (f.has('masked-face')) {
    for (const x of [41, 48]) {
      rect(x, 16, 3, 1, brow); // brows flat and still
      rect(x, 17, 3, 3, t.eyeWhite); // fixed, rarely blinking stare
      px(x + 1, 18, OUT);
      px(x + 1, 19, OUT);
    }
  } else if (f.has('flat-affect')) {
    for (const x of [41, 48]) {
      rect(x, 16, 3, 1, brow);
      rect(x, 17, 3, 2, t.skinShade); // heavy lids, looking down
      rect(x, 19, 3, 1, t.eyeWhite);
      px(x + 1, 19, OUT);
    }
  } else {
    return false;
  }
  return true;
}

/** Hook: after the eyes. */
export function paintEyeFindings(p: Painter, t: Tones, look: BodyLook, brow: string): void {
  const { rect, px } = p;
  const f = look.findings;
  const unwell = look.mood === 'unwell';
  if (f.has('ptosis-right') && !f.has('drowsy') && !f.has('endotracheal-tube') && !f.has('ptosis')) {
    // Horner syndrome on the patient's right (viewer's left): the upper lid droops and the pupil is small
    // (only half the eye shows, under a heavy dark lid, next to the wide-open left eye)
    rect(41, 17, 3, 1, t.skinShade);
    rect(41, 18, 3, 1, blend(t.skinShade, OUT, 0.6));
    rect(41, 19, 3, 1, t.eyeWhite);
    px(42, 19, OUT);
  }
  if (f.has('miosis') && !f.has('drowsy') && !f.has('endotracheal-tube')) {
    // pinpoint pupils: a dot in the middle of a wide, pale iris (only the lower row shows under heavy lids)
    const heavy = f.has('ptosis') || f.has('flat-affect') || unwell;
    for (const x of [41, 48]) {
      for (const y of heavy ? [19] : [18, 19]) {
        rect(x, y, 3, 1, t.eyeWhite);
        px(x + 1, y, '#b08d58');
      }
      // the pupil is smaller than one block of the picture, so it is a dot drawn at half size
      rect(x + 1.5, heavy ? 19 : 18.5, 0.5, heavy ? 0.5 : 1, OUT);
    }
  }
  if (f.has('mydriasis') && !f.has('drowsy') && !f.has('endotracheal-tube') && !f.has('flat-affect') && !f.has('ptosis')) {
    // dilated pupils: the dark centre fills most of each eye, with a small catchlight
    for (const x of [41, 48]) {
      rect(x, 18, 3, 2, t.eyeWhite);
      rect(x + 1, 18, 2, 2, OUT);
      px(x + 1, 18, '#3a4250');
    }
  }
  if (f.has('angle-closure-left') && !f.has('drowsy') && !f.has('endotracheal-tube')) {
    // acute angle closure in the patient's left eye (viewer's right): red white of the eye, hazy cornea, mid-dilated pupil
    // (the red spreads to both corners, so the wider grey pupil sits in a ring of red)
    const red = '#d9504c';
    rect(48, 18, 4, 2, red);
    rect(49, 18, 2, 2, '#5a6474');
    px(49, 18, '#a4b0bc'); // cloudy cornea: a grey haze over the pupil
    px(50, 18, '#7c8898');
    rect(48, 20, 4, 1, blend(t.skin, '#d0453a', 0.45)); // red, sore lower lid
  }
  if (f.has('cataracts') && !f.has('drowsy') && !f.has('endotracheal-tube') && !f.has('mydriasis')) {
    // cloudy grey-white pupils, framed by a darkened iris so the white centre stands out
    const fullEye = !f.has('ptosis') && !f.has('flat-affect') && !unwell;
    const iris = '#55606c';
    for (const x of [42, 49]) {
      for (const y of fullEye ? [18, 19] : [19]) {
        px(x - 1, y, iris);
        px(x, y, y === 18 || !fullEye ? '#eef2f5' : '#ccd6de');
        px(x + 1, y, iris);
      }
    }
  }
  if (f.has('tearful') && !f.has('drowsy') && !f.has('endotracheal-tube')) {
    // red-rimmed lower lids, a tear welling at each eye and one running down the patient's right cheek
    const rim = blend(t.skin, '#d0453a', 0.5);
    const tear = '#a9d8f2';
    rect(41, 20, 3, 1, rim);
    rect(48, 20, 3, 1, rim);
    px(43, 19, '#ffffff');
    px(48, 19, '#ffffff');
    px(42, 21, tear);
    px(42, 22, tear);
    px(41, 23, tear);
    px(41, 24, tear);
    px(41, 25, '#dff2fb'); // a drop gathering at the end of the streak
    px(49, 21, tear);
  }
  if (f.has('periorbital-edema')) {
    // puffy upper lids and bags under both eyes
    const lid = f.has('proptosis') ? 16 : 17;
    const puff = shade(t.skin, 0.22);
    for (const x of [40, 47]) {
      rect(x, lid, 5, 1, puff); // swollen upper lid
      px(x, 18, puff); // puffy corners
      px(x + 4, 18, puff);
      rect(x, 20, 5, 2, puff); // big bags under the eyes
      rect(x + 1, 22, 3, 1, t.skinDark); // shadow under the bags
      px(x, 21, t.skinShade);
      px(x + 4, 21, t.skinShade);
    }
  }
  if (f.has('eyes-up')) {
    // oculogyric crisis: both eyes fixed upward, white showing below the irises, brows raised
    for (const x of [41, 48]) {
      rect(x, 15, 3, 1, brow);
      rect(x, 16, 3, 1, t.skin);
      rect(x, 17, 3, 3, t.eyeWhite);
      rect(x + 1, 17, 1, 1, OUT);
      rect(x, 20, 3, 1, t.skin);
    }
  }
  // esotropia-right/-left: one eye turned in toward the nose (the pupil sits at the inner corner)
  for (const [id, x, inner] of [['esotropia-right', 41, 43], ['esotropia-left', 48, 48]] as [string, number, number][]) {
    if (!f.has(id)) continue;
    rect(x, 18, 3, 2, t.eyeWhite);
    rect(inner, 18, 1, 2, OUT);
  }
  // orbital-swelling-right/-left: one eye only, red-purple swollen lids narrowing the eye to a slit, red white
  for (const [id, x] of [['orbital-swelling-right', 40], ['orbital-swelling-left', 47]] as [string, number][]) {
    if (!f.has(id)) continue;
    const swollen = blend(shade(t.skin, 0.15), '#b0405a', 0.4);
    rect(x, 16, 5, 2, swollen); // puffy upper lid
    rect(x, 18, 5, 1, blend(t.skinShade, OUT, 0.3)); // lid edge
    rect(x + 1, 19, 3, 1, blend(t.eyeWhite, '#e0605a', 0.5)); // narrowed, red eye
    px(x + 2, 19, OUT);
    rect(x, 20, 5, 2, swollen); // puffy lower lid
    px(x, 19, swollen);
    px(x + 4, 19, swollen);
  }
}

/** Hook: after the nose. */
export function paintNoseFindings(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  const { rect, px } = p;
  if (f.has('saddle-nose')) {
    // collapsed bridge of the nose: the upper ridge sinks flat, leaving a dip above an upturned tip
    // (no bridge line at all, then a short, wide, rounded tip with both nostrils showing)
    rect(45, 20, 1, 2, t.skin);
    px(45, 22, t.skinLight);
    px(44, 22, t.skinShade);
    px(46, 22, t.skinShade);
    px(44, 23, t.skinDark);
    px(45, 23, t.skinShade);
    px(46, 23, t.skinDark);
  }
  if (f.has('nose-papule')) {
    // pearly, shiny pink bump on the left side of the nose with a tiny red vessel across it (basal cell carcinoma)
    p.rect(47, 21, 2, 2, blend(t.skin, '#f2c4c4', 0.65));
    px(47, 21, blend(t.skin, '#fbf1ee', 0.8)); // pearly shine
    px(48, 22, blend(t.skin, '#c0303a', 0.7)); // the vessel
    px(47, 22, blend(t.skin, '#d0505a', 0.6));
  }
  if (f.has('nose-dressing')) {
    // small square dressing on the left side of the nose (after skin surgery)
    rect(46, 20, 3, 3, WHITE);
    px(48, 22, GAUZE_SHADE);
    px(46, 20, TAPE);
  }
  if (f.has('retractions')) {
    // nostrils flaring out with each breath: a wide nose base with the flared sides shaded
    px(44, 23, t.skinDark);
    px(47, 23, t.skinDark);
    px(43, 23, t.skinShade);
    px(48, 23, t.skinShade);
    px(44, 22, t.skinShade);
    px(47, 22, t.skinShade);
  }
}

/** Hook: draws the mouth for findings that replace the plain one; returns false to draw the plain mouth. */
export function paintMouthOverride(p: Painter, t: Tones, f: ReadonlySet<string>): boolean {
  const { rect, px } = p;
  if (breathingHardOf(f)) {
    rect(44, 25, 4, 2, '#4a2222'); // open, breathing hard
    rect(44, 24, 4, 1, t.lips);
    rect(44, 27, 4, 1, t.lips);
  } else if (f.has('masked-face')) {
    rect(44, 25, 4, 1, t.lips); // straight, slightly parted lips that don't move
    rect(45, 25, 2, 1, '#4a2222');
  } else if (f.has('flat-affect')) {
    rect(44, 25, 4, 1, t.lips); // corners turned down (same as the unwell mouth)
    px(43, 26, t.lips);
    px(48, 26, t.lips);
  } else {
    return false;
  }
  return true;
}

/** Hook: after the mouth. */
export function paintMouthFindings(p: Painter, t: Tones, look: BodyLook, brow: string): void {
  const { rect, px } = p;
  const f = look.findings;
  const breathingHard = breathingHardOf(f);
  const lipsDark = shade(t.lips, -0.3);
  if (f.has('orofacial-dyskinesia')) {
    // puckered, pursed lips with the tongue tip pushing out and one cheek bulging (lip smacking, tongue movements)
    rect(43, 24, 6, 3, t.skin);
    rect(44, 24, 3, 3, t.lips); // a round, puckered mouth
    px(45, 25, lipsDark);
    rect(47, 25, 2, 1, '#e0606c'); // tongue tip poking out at the corner
    px(48, 25, '#c8485a');
    rect(49, 22, 2, 3, shade(t.skin, 0.14)); // cheek pushed out by the tongue from inside
    rect(51, 23, 1, 2, t.skinDark);
    px(50, 25, t.skinShade);
  }
  if (f.has('gingival-hypertrophy')) {
    // lips parted over swollen, dusky red gums that bulge down over the teeth
    rect(43, 24, 6, 1, t.lips);
    rect(43, 25, 6, 2, '#b8505e');
    rect(44, 25, 4, 1, '#9c3d4c');
    px(45, 26, '#f1ece2'); // tips of teeth showing under the swollen gum
    px(47, 26, '#f1ece2');
    rect(43, 27, 6, 1, t.lips);
  }
  if (f.has('taut-face')) {
    // tight, shiny facial skin: a small pursed mouth with fine lines running out from the lips
    rect(43, 24, 6, 3, t.skin);
    rect(45, 25, 2, 1, t.lips); // small mouth
    const line = blend(t.skinShade, t.skinDark, 0.6);
    dots(p, [[44, 24], [47, 24], [44, 26], [47, 26], [43, 25], [48, 25], [42, 25], [49, 25], [45, 27], [46, 27], [43, 27], [48, 27]], line);
    rect(39, 21, 3, 1, t.skinLight); // shine over the cheeks, nose and forehead
    rect(49, 21, 3, 1, t.skinLight);
    px(46, 21, t.skinLight);
    rect(44, 15, 4, 1, t.skinLight);
  }
  if (f.has('drooling')) {
    // saliva running from the corner of the mouth down the chin
    const spit = '#bfe2f4';
    px(47, 26, shade(t.lips, -0.3));
    rect(48, 25, 1, 4, spit);
    px(48, 29, '#e6f5fc'); // a drop about to fall
    px(48, 26, '#ffffff'); // wet shine
  }
  if (f.has('angioedema')) {
    // swollen lips and puffy cheeks bulging past the outline of the face
    rect(43, 24, 6, 3, t.lips);
    px(42, 25, t.lips);
    px(49, 25, t.lips);
    rect(43, 25, 6, 1, breathingHard ? '#4a2222' : lipsDark);
    rect(44, 24, 2, 1, shade(t.lips, 0.25));
    rect(37, 22, 1, 5, t.skin);
    rect(54, 22, 1, 5, t.skinShade);
    px(38, 27, t.skin);
    px(53, 27, t.skinShade);
    rect(40, 22, 2, 1, t.skinLight);
    rect(49, 22, 2, 1, t.skinLight);
  }
  if (f.has('dry-mucosa') || f.has('red-cracked-lips')) {
    // dry, cracked lips: fuller lips (both rows show) split by dark cracks, with pale flakes on the dry ones
    const crack = shade(t.lips, -0.4);
    if (breathingHard) {
      px(45, 24, crack);
      px(47, 27, crack);
      px(44, 27, crack);
    } else {
      const ownMouth = f.has('angioedema') || f.has('orofacial-dyskinesia') || f.has('taut-face') || f.has('gingival-hypertrophy');
      if (!ownMouth) rect(44, 24, 4, 1, t.lips);
      rect(45, 24, 1, 2, crack);
      px(47, 24, crack);
      px(46, 25, crack);
    }
    if (f.has('dry-mucosa')) {
      const flake = blend(t.lips, '#f4efe8', 0.6);
      px(44, 24, flake);
      px(47, breathingHard ? 27 : 25, flake);
    }
  }
  if (f.has('facial-droop-left')) paintFacialDroop(p, t, 'left', breathingHard);
  if (f.has('facial-droop-right')) paintFacialDroop(p, t, 'right', breathingHard);
  // facial-palsy-left/-right: the whole side of the face is weak (Bell palsy pattern): lower brow,
  // eye that stays wide open with the lower lid sagging, flat cheek and sagging mouth corner
  for (const [id, x, side] of [['facial-palsy-left', 48, 'left'], ['facial-palsy-right', 41, 'right']] as [string, number, 'left' | 'right'][]) {
    if (!f.has(id)) continue;
    rect(x, 16, 3, 1, t.skin);
    rect(x, 17, 3, 1, brow);
    rect(x, 18, 3, 3, t.eyeWhite);
    rect(x + 1, 18, 1, 2, OUT);
    rect(x, 21, 3, 1, t.skinShade);
    paintFacialDroop(p, t, side, breathingHard);
  }
  // red-eye-left/-right: redness of one eye only (the whites on either side of the iris)
  for (const [id, x, palsy] of [['red-eye-left', 48, 'facial-palsy-left'], ['red-eye-right', 41, 'facial-palsy-right']] as [string, number, string][]) {
    if (!f.has(id)) continue;
    if (f.has('drowsy') || f.has('endotracheal-tube')) continue; // eyes closed
    const red = blend(t.eyeWhite, '#d9433d', 0.78);
    const hooded = !f.has(palsy) && (look.mood === 'unwell' || f.has('ptosis') || f.has('flat-affect') || (x === 41 && f.has('ptosis-right'))); // only the lower half shows
    const top = hooded ? 19 : 18;
    const bottom = f.has(palsy) ? 20 : 19;
    rect(x, top, 1, bottom - top + 1, red);
    rect(x + 2, top, 1, bottom - top + 1, red);
    rect(x, bottom + 1, 3, 1, blend(t.skin, '#d0453a', 0.45)); // red rim of the lower lid
  }
  if (f.has('facial-hair')) {
    // dark hair on the upper lip and chin
    const h = blend(blend(brow, '#1d1510', 0.4), t.skin, 0.35);
    const lipY = breathingHard ? 23 : 24;
    rect(44, lipY, 4, 1, h);
    if (!breathingHard) rect(44, 26, 4, 1, blend(h, t.skin, 0.5));
    rect(breathingHard ? 42 : 43, 27, breathingHard ? 2 : 6, 1, h);
    if (breathingHard) rect(48, 27, 2, 1, h);
    rect(43, 28, 6, 1, blend(h, t.skinShade, 0.3));
  }
  if (f.has('unkempt')) {
    // stubble on the upper lip, jaw and chin
    const stubble = blend(t.skin, brow, 0.35);
    dots(p, [[43, 24], [48, 24], [40, 25], [51, 25], [39, 26], [41, 26], [50, 26], [52, 26], [40, 27], [42, 27], [44, 27], [46, 27], [48, 27], [50, 27], [43, 28], [47, 28]], stubble);
  }

  if (f.has('diaphoresis')) {
    const drop = '#dff4ff';
    const edge = '#8ccbea';
    for (const [x, y] of [[41, 15], [46, 14], [50, 15], [52, 19], [39, 20]]) {
      px(x, y, drop);
      px(x, y + 1, edge);
    }
    px(51, 23, drop);
    px(51, 24, edge);
    px(44, 30, drop); // on the neck
    px(44, 31, edge);
  }
  if (f.has('facial-soot')) {
    // soot around the nostrils and mouth
    dots(p, [[44, 23], [47, 23]], '#2b2b2b');
    dots(p, [[44, 22], [47, 22], [43, 23], [42, 25], [49, 25], [45, 26], [46, 27], [41, 24], [50, 23]], blend(t.skin, '#2b2b2b', 0.55));
  }
}

/** Spots and shading on the skin of the face: thin-wasted, temporal-wasting, acne, rash-maculopapular. */
function paintSkinMarks(p: Painter, t: Tones, f: ReadonlySet<string>): void {
  if (f.has('thin-wasted')) {
    // sunken temples, sharp cheekbones and deep hollows below them
    p.rect(39, 15, 2, 2, t.skinShade); // temples
    p.rect(51, 15, 1, 2, t.skinShade);
    p.rect(52, 15, 1, 2, t.skinDark);
    p.rect(39, 21, 3, 1, t.skinLight); // cheekbones
    p.rect(49, 21, 3, 1, t.skinLight);
    p.rect(39, 22, 2, 4, t.skinShade); // hollow cheeks
    p.px(41, 23, t.skinShade);
    p.px(41, 24, t.skinShade);
    p.rect(39, 23, 1, 2, t.skinDark);
    p.rect(50, 23, 1, 2, t.skinShade);
    p.rect(51, 22, 2, 4, t.skinDark);
  }
  if (f.has('temporal-wasting')) {
    // long, narrow face: deep hollows at the temples and thin jaw muscles, with the cheeks otherwise normal
    p.rect(39, 15, 2, 3, t.skinShade);
    p.px(39, 16, t.skinDark);
    p.px(39, 17, t.skinDark);
    p.rect(51, 15, 1, 3, t.skinShade);
    p.rect(52, 15, 1, 3, t.skinDark);
    p.rect(38, 23, 2, 4, t.skinShade); // narrow jaw: shadow along both sides of the lower face
    p.rect(38, 24, 1, 3, t.skinDark);
    p.rect(51, 23, 1, 4, t.skinShade);
    p.rect(52, 23, 2, 4, t.skinDark);
    p.px(41, 15, t.skinLight); // bony ridges stand out next to the hollows
    p.px(50, 15, t.skinLight);
    p.rect(39, 21, 2, 1, t.skinLight);
    p.rect(50, 21, 2, 1, t.skinLight);
  }
  if (f.has('acne')) {
    const spot = blend(t.skin, '#c0453f', 0.7);
    dots(p, [[43, 15], [49, 15], [46, 14], [41, 15], [40, 22], [42, 23], [39, 21], [41, 24], [50, 23], [51, 21], [49, 24],
      [52, 22], [44, 27], [47, 27], [39, 24], [50, 26], [45, 28]], spot);
    dots(p, [[40, 21], [50, 22], [42, 26]], blend(t.skin, '#f4e6c8', 0.6)); // whiteheads
  }
  if (f.has('acne-severe')) {
    // severe nodular acne: larger deep-red nodules on the cheeks and jaw with small pitted scars
    const nodule = blend(t.skin, '#a8332e', 0.65);
    for (const [x, y] of [[39, 22], [51, 22], [40, 25], [50, 25], [42, 27]]) {
      p.rect(x, y, 2, 2, nodule);
      p.px(x, y, blend(nodule, '#ffffff', 0.25)); // shine on the raised nodule
    }
    dots(p, [[41, 21], [49, 21], [44, 15], [48, 14]], blend(t.skin, '#c0453f', 0.6));
    dots(p, [[42, 20], [51, 20], [40, 23]], shade(t.skin, -0.25)); // small pitted scars
  }
  if (f.has('rash-maculopapular')) {
    const spot = blend(t.skin, '#c84a4a', 0.65);
    dots(p, [[44, 14], [40, 15], [47, 15], [50, 15], [51, 15], [39, 22], [42, 22], [50, 21], [48, 23], [52, 24], [40, 26], [41, 26],
      [49, 27], [43, 21], [39, 19], [52, 19], [46, 28]], spot);
    p.rect(40, 23, 2, 1, spot); // a few spots run together into small patches
    p.rect(50, 25, 2, 1, spot);
  }
  if (f.has('perioral-paint-rash')) {
    // inhalant use: red, chapped skin in a ring around the mouth and under the nose, with flecks of blue paint
    const red = blend(t.skin, '#c0443f', 0.58);
    p.rect(44, 23, 4, 1, red); // under the nose (the nose tip is drawn over the middle later)
    p.rect(43, 24, 7, 1, red);
    p.rect(43, 27, 7, 1, red);
    p.rect(42, 25, 1, 2, red);
    p.rect(50, 25, 1, 2, red);
    const paint = '#3f6fc4';
    dots(p, [[45, 23], [48, 24], [43, 27], [49, 27], [46, 28]], paint);
  }
  if (f.has('scalp-psoriasis')) {
    // silvery-white scale over pink skin along the front hairline, just reaching onto the forehead
    // (the hair is drawn over rows 13-14 later; the scale on the hair itself is in findings/head.ts)
    const pink = blend(t.skin, '#d0606a', 0.6);
    const scale = '#eeece6';
    p.rect(41, 13, 4, 1, pink);
    p.rect(47, 13, 4, 1, pink);
    p.rect(41, 14, 3, 1, scale);
    p.rect(48, 14, 3, 1, scale);
    p.px(42, 13, scale); p.px(49, 13, scale);
    p.rect(44, 14, 4, 1, pink); // a pink plaque edged with scale along the whole hairline
    p.rect(39, 15, 14, 1, pink);
    dots(p, [[45, 14], [46, 14], [40, 15], [41, 15], [49, 15]], scale);
  }
  if (f.has('rash-face-confluent')) {
    // blotchy red rash that runs together along the hairline, in front of the ears and over the cheeks
    const red = blend(t.skin, '#c0443f', 0.55);
    const deep = blend(t.skin, '#a8302e', 0.65);
    p.rect(40, 13, 12, 1, red);
    p.rect(39, 14, 3, 1, red);
    p.rect(46, 14, 2, 1, red);
    p.rect(50, 14, 3, 1, red);
    p.rect(39, 15, 3, 1, red); // the hairline part shows below the fringe
    p.rect(45, 15, 3, 1, red);
    p.rect(50, 15, 3, 1, red);
    p.rect(39, 16, 1, 3, red);
    p.rect(52, 16, 1, 3, red);
    p.rect(38, 19, 2, 4, red);
    p.rect(52, 19, 2, 4, red);
    p.rect(39, 21, 4, 3, red);
    p.rect(49, 21, 4, 3, red);
    p.rect(40, 25, 3, 2, red);
    p.rect(49, 25, 3, 2, red);
    dots(p, [[41, 13], [45, 13], [50, 13], [39, 20], [52, 20], [40, 22], [51, 22], [41, 25], [50, 26], [44, 26], [47, 25]], deep);
  }
}

/** Facial droop: drawn for the patient's left (viewer's right) and mirrored for the right. */
function paintFacialDroop({ px }: Painter, t: Tones, side: 'left' | 'right', open: boolean): void {
  const m = (x: number) => (side === 'left' ? x : 91 - x);
  // (exaggerated so it reads at game size: the mouth slants clearly down toward the weak side)
  if (open) {
    px(m(47), 24, t.skin);
    px(m(48), 26, '#4a2222');
    px(m(48), 27, t.lips);
    px(m(49), 28, t.lips);
  } else {
    px(m(48), 24, t.skin); // no lift on this side
    px(m(47), 25, t.skin);
    px(m(47), 26, t.lips); // the corner sags
    px(m(48), 26, t.lips);
    px(m(49), 27, t.lips);
  }
  px(m(50), 24, t.skinShade); // the cheek hangs lower and looks flat
  px(m(50), 25, t.skinShade);
  px(m(50), 26, t.skinShade);
  px(m(51), 27, t.skinShade);
  px(m(42), 22, t.skinShade); // the other side keeps its smile line
  px(m(42), 23, t.skinShade);
  px(m(42), 24, t.skinShade);
}
