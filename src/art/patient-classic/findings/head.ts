import { blend, shade, dots, GAUZE_SHADE, O2_TUBE, OUT, TAPE, TUBE, TUBE_SHADE, WHITE, type HairTones, type Painter, type Tones } from '../common';

// Head finding overlays (upper layer): things worn on or added to the head, drawn over the plain head
// and hair from body-head.ts. Drawn with the legacy painter (old grid). `head` follows a bowed or tilted
// head; `face` also follows the face; `body` (p) is the unmoved upper-layer painter for parts that hang
// below the chin (reservoir bag, hoses, ventilator tubing).
// Hooks, called by body-upper.ts in this order:
//   paintHeadAfterFace   phototherapy-eye-shields, hearing-aid-right, hearing-aid-left
//   paintHeadAfterHair   frontal-balding, scalp-psoriasis (scale in the hair), unkempt (hair tufts), facial-soot (singed fringe),
//                        parotid-swelling, head-bandage
//   paintTubesAndMasks   ng-tube, face-mask, surgical-mask, nippv-mask, psg-sensors, cpap-mask,
//                        nasal-packing, endotracheal-tube, nasal-cannula

/** Hook: right after the face. */
export function paintHeadAfterFace(face: Painter, f: ReadonlySet<string>): void {
  if (f.has('phototherapy-eye-shields')) {
    // soft eye shields for phototherapy: a padded band over both eyes held by a strap around the head
    face.rect(39, 16, 14, 4, '#3d4f7a');
    face.rect(40, 17, 4, 2, '#4f6496');
    face.rect(48, 17, 4, 2, '#4f6496');
    face.rect(37, 17, 2, 2, '#e8eef4');
    face.rect(53, 17, 2, 2, '#e8eef4');
  }
  if (f.has('hearing-aid-right')) {
    // behind-the-ear hearing aid on the patient's right ear (viewer's left), mirror of hearing-aid-left
    face.rect(36, 16, 2, 5, '#ab957c');
    face.rect(36, 16, 1, 5, '#86735f');
    face.px(37, 16, '#cdbba4');
    face.px(38, 16, '#dfe7ea');
    face.px(38, 17, '#dfe7ea');
    face.px(38, 19, '#5a4a3c');
  }
  if (f.has('hearing-aid-left')) {
    // behind-the-ear hearing aid on the patient's left ear (viewer's right): a beige case with a clear tube into the ear
    face.rect(55, 16, 2, 5, '#ab957c');
    face.rect(56, 16, 1, 5, '#86735f');
    face.px(55, 16, '#cdbba4');
    face.px(54, 16, '#dfe7ea');
    face.px(54, 17, '#dfe7ea');
    face.px(54, 19, '#5a4a3c');
  }
}

/** Hook: right after the hair on top of the head. */
export function paintHeadAfterHair(head: Painter, t: Tones, f: ReadonlySet<string>, style: string, { hair, hairDark }: HairTones): void {
  if (f.has('frontal-balding')) {
    // receding hairline: bare skin over the front and top of the scalp, hair left at the sides
    head.rect(41, 8, 10, 7, t.skin);
    head.rect(40, 10, 1, 4, t.skin);
    head.rect(51, 10, 1, 4, t.skin);
    head.rect(43, 9, 4, 1, t.skinLight); // shine on the bare scalp
    head.px(44, 10, t.skinLight);
    head.rect(41, 8, 10, 1, blend(t.skin, OUT, 0.35)); // top edge of the head
  }
  if (f.has('scalp-psoriasis') && style !== 'bald') {
    // silvery-white scale caught in the hair along the front hairline (the pink plaque on the forehead is in findings/face.ts)
    const scale = '#eeece6';
    const y = style === 'buzz' ? 13 : 14;
    dots(head, [[39, y], [40, y], [43, y], [49, y], [50, y], [52, y], [40, y - 1], [41, y - 1], [44, y - 1], [45, y - 1], [50, y - 1], [51, y - 1]], scale);
    dots(head, [[42, y - 2], [47, y - 2], [41, y], [51, y]], blend(scale, hair, 0.35));
  }
  if (f.has('unkempt')) {
    // messy, uncombed hair: tufts sticking out on top and at the sides
    const top = style === 'buzz' ? 9 : 7;
    for (const [x, y] of [[41, top], [41, top - 1], [42, top], [46, top], [47, top - 1], [52, top + 1], [53, top + 2], [36, 13], [35, 12], [36, 15], [55, 15], [56, 14], [55, 12]]) head.px(x, y, hair);
    head.px(45, top, hairDark);
    head.px(40, top, hairDark);
  }
  if (f.has('facial-soot')) {
    // singed fringe: charred tips and frizzled ends
    const y = style === 'buzz' ? 13 : 14;
    dots(head, [[40, y], [42, y], [49, y], [51, y]], '#2a211c');
    dots(head, [[41, y + 1], [50, y + 1]], '#8a5a2e');
  }
  if (f.has('parotid-swelling')) paintParotids(head, t);
  if (f.has('head-bandage')) paintHeadBandage(head);
}

/** Hook: last thing on the upper layer: tubes and masks on the face. */
export function paintTubesAndMasks(face: Painter, p: Painter, f: ReadonlySet<string>): void {
  if (f.has('ng-tube')) {
    // tube out of one nostril, taped to the nose, over the cheek and the shoulder
    face.rect(45, 21, 3, 2, TAPE);
    face.line([[47, 23], [49, 24], [51, 26], [53, 29], [56, 33], [58, 35]], '#e3dcb2');
  }
  if (f.has('face-mask')) paintFaceMask(face, p);
  if (f.has('surgical-mask')) {
    // pale blue pleated mask over the nose and mouth, loops running back to the ears
    const blue = '#b9d6ea';
    const pleat = '#93b6cf';
    face.rect(41, 21, 10, 6, blue);
    face.rect(42, 27, 8, 1, blue);
    face.rect(41, 21, 10, 1, '#e8f1f7'); // wire edge over the nose
    face.rect(41, 23, 10, 1, pleat);
    face.rect(41, 25, 10, 1, pleat);
    face.line([[41, 22], [38, 20]], '#e8f1f7');
    face.line([[50, 22], [53, 20]], '#e8f1f7');
  }
  if (f.has('nippv-mask')) paintNippvMask(face, p);
  if (f.has('psg-sensors')) {
    // sleep-study sensors: small electrodes on the forehead, beside the eyes and on the chin, wires gathered over the head
    const pad = '#e8e2d0';
    const wire = '#5a6470';
    for (const [x, y] of [[43, 12], [48, 12], [39, 18], [52, 18], [45, 27]] as [number, number][]) {
      face.rect(x, y, 2, 1, pad);
      face.px(x, y + 1, wire);
    }
    face.line([[44, 11], [44, 7]], wire);
    face.line([[49, 11], [49, 7]], wire);
    face.line([[39, 17], [37, 12]], wire);
    face.line([[53, 17], [55, 12]], wire);
  }
  if (f.has('cpap-mask')) paintCpapMask(face, p);
  if (f.has('nasal-packing')) {
    // gauze packing showing at the patient's right nostril, with a small gauze pad taped under the nose
    face.px(44, 22, WHITE);
    face.px(45, 22, GAUZE_SHADE);
    face.rect(43, 23, 5, 1, WHITE);
    face.px(43, 23, TAPE);
    face.px(47, 23, TAPE);
    face.px(45, 23, blend(WHITE, '#b8443a', 0.35)); // a little old blood on the pad
  }
  if (f.has('endotracheal-tube')) paintBreathingTube(face, p);
  if (f.has('nasal-cannula')) {
    const c = O2_TUBE;
    face.rect(44, 23, 4, 1, c); // prongs under the nose
    face.line([[44, 23], [40, 22], [38, 21]], c); // over the cheeks to the ears
    face.line([[48, 23], [52, 22], [54, 21]], c);
    face.line([[37, 22], [38, 27], [42, 32], [45, 36]], c); // down to the chin slider
    face.line([[55, 22], [53, 27], [49, 32], [46, 36]], c);
    face.rect(44, 36, 3, 2, '#9fd8c9');
    face.line([[45, 38], [40, 46], [34, 56]], c);
  }
}

/** parotid-swelling: puffy swelling in front of and below both ears. */
function paintParotids({ rect, px }: Painter, t: Tones): void {
  // big rounded bulges that push the outline of the face out below both ears (the ear lobes lift)
  rect(36, 21, 2, 7, t.skin); // patient's right
  rect(35, 22, 1, 5, t.skin);
  px(38, 27, t.skin);
  rect(35, 22, 2, 2, t.skinLight); // the swelling catches the light
  px(35, 26, t.skinShade);
  px(36, 27, t.skinShade);
  rect(54, 21, 2, 7, t.skinShade); // patient's left
  rect(56, 22, 1, 5, t.skinShade);
  px(53, 27, t.skinShade);
  px(56, 26, t.skinDark);
  px(55, 27, t.skinDark);
  rect(37, 18, 1, 3, shade(t.skinShade, -0.1)); // ears pushed out a little
  rect(54, 18, 1, 3, shade(t.skinShade, -0.1));
}

/** head-bandage: white gauze wrapped around the head. */
function paintHeadBandage({ rect, px }: Painter): void {
  rect(38, 11, 16, 1, WHITE);
  rect(37, 12, 18, 3, WHITE);
  rect(37, 14, 18, 1, GAUZE_SHADE);
  for (let x = 38; x < 54; x += 3) {
    px(x, 12, GAUZE_SHADE); // gauze weave
    px(x + 1, 13, GAUZE_SHADE);
  }
  rect(55, 13, 1, 3, WHITE); // loose end
  px(55, 15, GAUZE_SHADE);
  px(41, 13, '#d9a0a0'); // a little blood showing through
}

/** face-mask: clear mask over nose and mouth (on the face), reservoir bag and tubing below the chin (on the body). */
function paintFaceMask(face: Painter, body: Painter): void {
  const rows: [number, number, number][] = [[20, 44, 47], [21, 43, 48], [22, 42, 49], [23, 41, 50], [24, 41, 50], [25, 41, 50], [26, 41, 50], [27, 42, 49], [28, 43, 48]];
  for (const [y, x0, x1] of rows) {
    face.rect(x0, y, x1 - x0 + 1, 1, 'rgba(214, 240, 246, 0.5)'); // see-through plastic
    face.px(x0, y, '#9fc9d4');
    face.px(x1, y, '#9fc9d4');
  }
  face.rect(44, 20, 4, 1, '#9fc9d4');
  face.rect(43, 28, 6, 1, '#9fc9d4');
  face.px(41, 24, '#7d8b96'); // side valves
  face.px(50, 24, '#7d8b96');
  face.line([[41, 22], [38, 20]], '#7d8b96'); // elastic strap
  face.line([[50, 22], [53, 20]], '#7d8b96');
  // reservoir bag hanging under the chin, oxygen tubing down to the wall outlet
  body.rect(45, 29, 2, 2, '#9fc9d4');
  body.rect(43, 31, 6, 1, '#bfe6cf');
  body.rect(42, 32, 8, 6, '#bfe6cf');
  body.rect(43, 38, 6, 1, '#a3d3b8');
  body.rect(48, 32, 2, 6, '#a3d3b8');
  body.rect(43, 32, 2, 2, '#dcf3e5');
  body.line([[42, 37], [38, 46], [34, 56]], O2_TUBE);
}

/** nippv-mask: a snug bilevel (BiPAP) mask over nose and mouth with head straps and a wide hose to the machine; no reservoir bag. */
function paintNippvMask(face: Painter, body: Painter): void {
  const rows: [number, number, number][] = [[20, 44, 47], [21, 43, 48], [22, 42, 49], [23, 41, 50], [24, 41, 50], [25, 41, 50], [26, 41, 50], [27, 42, 49]];
  for (const [y, x0, x1] of rows) {
    face.rect(x0, y, x1 - x0 + 1, 1, 'rgba(214, 240, 246, 0.45)');
    face.px(x0, y, '#5d6f7d'); // firm gray cushion around the edge
    face.px(x1, y, '#5d6f7d');
  }
  face.rect(44, 20, 4, 1, '#5d6f7d');
  face.rect(42, 27, 8, 1, '#5d6f7d');
  face.line([[41, 21], [38, 16]], '#3d4a56'); // upper straps toward the crown
  face.line([[50, 21], [53, 16]], '#3d4a56');
  face.line([[41, 26], [38, 27]], '#3d4a56'); // lower straps behind the neck
  face.line([[50, 26], [53, 27]], '#3d4a56');
  face.rect(45, 27, 2, 2, '#9aa7b1'); // elbow connector
  // wide hose down over the chest to the machine beside the bed
  body.line([[45, 29], [44, 34], [40, 42], [34, 52]], '#b8c4cc');
  body.line([[46, 29], [45, 34], [41, 42], [35, 52]], '#8e9ca6');
}

/** cpap-mask: a small nasal CPAP mask over the nose with head straps and a slim hose to the machine. */
function paintCpapMask(face: Painter, body: Painter): void {
  const rows: [number, number, number][] = [[19, 45, 46], [20, 44, 47], [21, 44, 47], [22, 43, 48], [23, 43, 48]];
  for (const [y, x0, x1] of rows) {
    face.rect(x0, y, x1 - x0 + 1, 1, 'rgba(214, 240, 246, 0.5)');
    face.px(x0, y, '#6b7c89'); // soft cushion edge
    face.px(x1, y, '#6b7c89');
  }
  face.rect(44, 23, 4, 1, '#6b7c89');
  face.line([[43, 21], [38, 20]], '#3d4a56'); // straps toward the temples, below the eyes
  face.line([[48, 21], [53, 20]], '#3d4a56');
  face.line([[43, 23], [39, 24]], '#3d4a56'); // lower straps under the ears
  face.line([[48, 23], [52, 24]], '#3d4a56');
  face.px(45, 24, '#9aa7b1'); // swivel connector
  face.px(46, 24, '#9aa7b1');
  // slim hose down over the chest to the bedside machine
  body.line([[45, 25], [44, 30], [41, 38], [36, 48]], '#b8c4cc');
}

/** endotracheal-tube: tube taped at the mouth (on the face), ventilator tubing over the shoulder (on the body). */
function paintBreathingTube(face: Painter, body: Painter): void {
  face.rect(40, 24, 12, 2, TAPE); // tape over the upper lip and cheeks
  face.rect(45, 24, 2, 4, TUBE); // tube out of the mouth
  face.rect(46, 24, 1, 4, TUBE_SHADE);
  face.rect(44, 28, 4, 2, '#d9e2e8'); // connector
  face.rect(44, 28, 4, 1, '#4a7fb0');
  face.line([[47, 26], [50, 29]], '#cfe8f5'); // cuff line and pilot balloon
  face.px(50, 30, '#7cc4ff');
  // corrugated ventilator tubing, away over the patient's right shoulder
  for (let i = 0; i < 8; i++) body.rect(44 - i * 2, 30 + Math.round(i * 0.75), 2, 2, i % 2 ? '#a8c8e8' : '#7fa6cc');
}
