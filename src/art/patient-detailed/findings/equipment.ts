import { Canvas, Mask, ramp, type Ramp } from '../../character/paint';
import { BLOODY_TUBE, IV_SITE, O2_TUBE, TUBE, TUBE_SHADE, URINE_TUBE, WHITE, WIRE, blend, shade, type Painter } from '../common';
import { M, fillPart, line, mask } from '../draw';

// Equip layer (static, behind the patient): everything here comes with a finding.
// Owns: iv-bag, insulin-drip, heparin-drip (pole, bag, pump, tubing to IV_SITE), emesis-basin,
// nasal-cannula / face-mask (oxygen tubing to the wall), fetal-monitor (cart), foley-catheter and
// suprapubic-catheter (urine bag), chest-tube (drain box), nephrostomy-tube, nephrostomy-tube-right
// (bags), cane. Drawn natively at full size (184 x 204, see the geometry list at the top of draw.ts).
//
// Where tubes meet the patient (the other end is drawn by the body's finding files):
//   IV line         the left forearm at IV_SITE x2 = (126, 102)
//   oxygen tubing   behind the patient's right side at (66, 112), from the flowmeter on the wall
//   fetal monitor   the belt wires end at about (64, 124)
//   Foley / SP      the catheter tubing ends at the top of the urine bag, (132, 144)
//   nephrostomy     out from behind the arms at (130, 126) (left) and (53, 126) (right)
//   chest tube      the tube from the chest dressing ends at about (60, 124)

type Pt = [number, number];

/** Where the IV line goes into the left forearm, full size. */
const IV: Pt = [IV_SITE[0] * 2, IV_SITE[1] * 2];

/** Clear plastic (bags, chambers): pale, with a soft blue-grey edge. */
const PLASTIC: Ramp = { hi: '#ffffff', light: '#f6fbfd', base: '#e7f3f7', dark: '#c8dee6', outline: '#8eaebb' };
const METAL = '#a9b5be';

/** The whole equip layer. Index.ts hands over the legacy painter; everything is drawn on its full-size canvas. */
export function paintEquipment(p: Painter, f: ReadonlySet<string>): void {
  const c = p.canvas;
  const bag = f.has('iv-bag');
  // syringe pump with a small syringe: insulin (orange label) or heparin (blue label)
  const pump = f.has('insulin-drip') || f.has('heparin-drip');
  const label = f.has('insulin-drip') ? '#f4a261' : '#4a7fb0';
  if (bag || pump) paintPole(c);
  // tubing first, so the bag and the pump sit on top of their own lines
  if (bag && pump) {
    // the fluid line runs down behind the pump and joins the syringe line at a Y-connector
    tube(c, [[158, 55], [158, 88], [156, 95], [148, 99], [139, 100]], TUBE, TUBE_SHADE);
    tube(c, [[142, 63], [139, 66], [138, 78], [138, 92], [138, 100]], TUBE, TUBE_SHADE);
    tube(c, [[138, 100], [132, 101], IV], TUBE, TUBE_SHADE);
  } else if (bag) {
    const path = tube(c, [[158, 55], [157, 66], [151, 82], [140, 95], IV], TUBE, TUBE_SHADE);
    rollerClamp(c, path.find(([, y]) => y >= 64) ?? [157, 64]);
  } else if (pump) {
    tube(c, [[142, 63], [139, 66], [138, 80], [135, 94], IV], TUBE, TUBE_SHADE);
  }
  if (bag) paintBag(c);
  if (pump) paintPump(c, label, f.has('insulin-drip') ? '5.0' : '18');
  if (bag && pump) {
    // Y-connector where the two lines meet
    c.rect(137, 99, 3, 3, '#dfe9ee');
    c.set(137, 99, WHITE);
    c.set(139, 101, '#9fb7c2');
  }
  if (f.has('emesis-basin')) paintEmesisBasin(c);
  if (f.has('nasal-cannula') || f.has('face-mask')) paintOxygen(c);
  if (f.has('fetal-monitor')) paintFetalMonitorCart(c);
  if (f.has('foley-catheter') || f.has('suprapubic-catheter')) paintUrineBag(c, f.has('dark-urine'));
  if (f.has('chest-tube')) paintChestDrain(c);
  if (f.has('nephrostomy-tube')) paintNephrostomyBag(c, false);
  if (f.has('nephrostomy-tube-right')) paintNephrostomyBag(c, true);
  if (f.has('cane')) paintCane(c);
}

// ---------------------------------------------------------------- small helpers

/** A rectangle with its four corner pixels cut off. */
function rounded(x: number, y: number, w: number, h: number): Mask {
  return mask()
    .rect(x, y, w, h)
    .put(x, y, false)
    .put(x + w - 1, y, false)
    .put(x, y + h - 1, false)
    .put(x + w - 1, y + h - 1, false);
}

/** The shape shrunk by one pixel on every side. */
function erode(m: Mask): Mask {
  const o = mask();
  m.each((x, y) => {
    if (m.has(x - 1, y) && m.has(x + 1, y) && m.has(x, y - 1) && m.has(x, y + 1)) o.put(x, y);
  });
  return o;
}

/** A smooth curve through the points (Catmull-Rom), as whole pixels. */
function curve(pts: Pt[]): Pt[] {
  const out: Pt[] = [];
  const push = (x: number, y: number) => {
    const q: Pt = [Math.round(x), Math.round(y)];
    const last = out[out.length - 1];
    if (!last || last[0] !== q[0] || last[1] !== q[1]) out.push(q);
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(Math.abs(p2[0] - p1[0]), Math.abs(p2[1] - p1[1]), 1) * 3;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const at = (j: 0 | 1) =>
        0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      push(at(0), at(1));
    }
  }
  const end = pts[pts.length - 1];
  push(end[0], end[1]);
  return out;
}

/** A 2-pixel tube along a smooth curve: lit on the top/left, shaded on the bottom/right. Returns its pixels. */
function tube(c: Canvas, pts: Pt[], light: string, dark: string): Pt[] {
  const path = curve(pts);
  path.forEach(([x, y], i) => {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(path.length - 1, i + 1)];
    if (Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1])) c.set(x, y + 1, dark);
    else c.set(x + 1, y, dark);
  });
  for (const [x, y] of path) c.set(x, y, light);
  return path;
}

/** A 1-pixel cable along a smooth curve. */
function wire(c: Canvas, pts: Pt[], hex: string): void {
  for (const [x, y] of curve(pts)) c.set(x, y, hex);
}

/** Soft shadow on the floor, down and to the right of something standing there. */
function floorShadow(c: Canvas, x: number, y: number, w: number): void {
  c.rect(x + 1, y, w, 1, '#56656e', 0.35);
  c.rect(x + 2, y + 1, w - 1, 1, '#56656e', 0.2);
}

/** Tiny 3 x 5 digits for the screens. */
const DIGITS: Record<string, string[]> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '011', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  '.': ['0', '0', '0', '0', '1'],
};

function digits(c: Canvas, x: number, y: number, text: string, hex: string): void {
  for (const ch of text) {
    const g = DIGITS[ch];
    if (!g) continue;
    g.forEach((row, j) => [...row].forEach((b, i) => b === '1' && c.set(x + i, y + j, hex)));
    x += g[0].length + 1;
  }
}

// ---------------------------------------------------------------- IV pole, bag and pump

/** The IV pole: a hook bar on top, a chrome pole with a height collar, a wheeled base on the floor. */
function paintPole(c: Canvas): void {
  // pole
  c.rect(157, 6, 1, 171, '#d9e1e6');
  c.rect(158, 6, 1, 171, METAL);
  c.rect(159, 6, 1, 171, '#7d8b96');
  for (let y = 20; y < 170; y += 37) c.set(157, y, '#ffffff'); // glints on the chrome
  // hook bar with a curled hook at each end
  c.rect(146, 6, 25, 1, '#d9e1e6');
  c.rect(146, 7, 25, 1, '#7d8b96');
  for (const [x, dx] of [[146, -1], [170, 1]] as const) {
    c.set(x, 5, METAL);
    c.set(x, 4, METAL);
    c.set(x + dx, 3, '#7d8b96');
  }
  fillPart(c, mask().rect(156, 3, 5, 3), ramp('#7d8b96')); // top cap
  // height collar with its knob
  fillPart(c, mask().rect(155, 104, 7, 5), ramp('#8a97a1'));
  fillPart(c, mask().rect(162, 105, 3, 3), ramp('#5d6b75'));
  // base: a short hub, two legs splaying to wheels
  fillPart(c, mask().rect(155, 172, 7, 5), ramp('#8a97a1'));
  fillPart(c, mask().line(156, 177, 144, 180, 2).line(161, 177, 173, 180, 2).rect(155, 176, 7, 2), ramp('#7d8b96'));
  for (const x of [143, 174]) fillPart(c, mask().ellipse(x + 0.5, 182.5, 2.5, 2.5), ramp('#2b3440'));
  floorShadow(c, 145, 185, 32);
}

/** IV fluid bag hanging from the pole: clear bag with a printed label, ports and a drip chamber. */
function paintBag(c: Canvas): void {
  // hook and the bag's hanging tab
  c.rect(158, 8, 1, 3, '#7d8b96');
  fillPart(c, mask().rect(154, 10, 9, 4), PLASTIC, { outline: 'soft' });
  c.rect(157, 11, 3, 1, '#9fbecb'); // the hole in the tab
  // bag body, a little narrower at the bottom
  const body = mask().rows(13, [
    [148, 167],
    ...Array.from({ length: 23 }, (): [number, number] => [147, 168]),
    [148, 167],
    [149, 166],
    [151, 164],
    [153, 162],
  ]);
  fillPart(c, body, PLASTIC);
  // the fluid inside: everything below the level line, slightly blue
  const fluid = body.clone().clipRows(19, 41);
  fluid.each((x, y) => {
    if (!body.has(x - 1, y) || !body.has(x + 1, y) || !body.has(x, y + 1)) return;
    c.set(x, y, x > 164 || y > 37 ? '#bcdcea' : '#d3eaf3');
  });
  c.rect(148, 19, 20, 1, '#f4fbfd'); // fluid level
  // printed label
  c.rect(151, 22, 13, 11, '#c5d6dd');
  c.rect(152, 23, 11, 9, '#fbfcfd');
  c.rect(152, 23, 11, 2, '#4a7fb0');
  c.rect(152, 23, 11, 1, '#6a9bc8');
  c.rect(153, 26, 8, 1, '#8ea4ae');
  c.rect(153, 28, 6, 1, '#8ea4ae');
  c.rect(153, 30, 9, 1, '#8ea4ae');
  // volume marks along the right edge
  for (let y = 16; y <= 34; y += 3) c.rect(165, y, y % 2 ? 2 : 1, 1, '#7d9aa6');
  // shine on the plastic
  c.rect(149, 15, 1, 20, '#ffffff', 0.85);
  c.set(150, 14, '#ffffff');
  c.set(165, 14, '#ffffff', 0.7);
  // two ports at the bottom: a medication port (blue cap) and the spike port
  c.rect(154, 41, 2, 2, '#c8dee6');
  fillPart(c, mask().rect(153, 43, 4, 2), ramp('#4a7fb0'));
  fillPart(c, mask().rect(157, 41, 3, 4), PLASTIC);
  // drip chamber: clear, with fluid in the bottom and a falling drop
  fillPart(c, mask().rect(156, 44, 5, 2), ramp('#eef2f5'));
  fillPart(c, rounded(155, 46, 7, 9), PLASTIC);
  c.rect(156, 51, 5, 3, '#bcdcea');
  c.rect(156, 51, 5, 1, '#e3f2f8');
  c.set(158, 48, '#5fa8e0');
  c.set(158, 47, '#a7d3f5');
  c.set(156, 47, '#ffffff');
}

/** The roller clamp on the fluid line. */
function rollerClamp(c: Canvas, [x, y]: Pt): void {
  fillPart(c, mask().rect(x - 2, y - 2, 5, 6), ramp('#e6eef2'));
  c.rect(x, y - 1, 1, 3, '#4a7fb0');
  c.set(x, y - 1, '#7cc4ff');
}

/** Syringe pump clamped to the pole, with the syringe lying in its cradle on top. */
function paintPump(c: Canvas, label: string, rate: string): void {
  // pole clamp on the right
  fillPart(c, mask().rect(173, 76, 3, 5), ramp('#7d8b96'));
  fillPart(c, mask().rect(176, 75, 3, 7), ramp('#5d6b75'));
  // body
  fillPart(c, rounded(142, 67, 32, 24), ramp('#d3dbe1'));
  c.rect(144, 68, 28, 1, '#eef2f5');
  // cradle ledge the syringe rests in
  c.rect(143, 66, 25, 1, '#9aa7b1');
  // screen with the rate in green, a running arrow and a dim units line
  fillPart(c, mask().rect(145, 71, 19, 12), ramp('#3b4650'));
  c.rect(146, 72, 17, 10, '#112620');
  digits(c, 148, 74, rate, '#4ade80');
  for (const [dx, dy] of [[0, 0], [1, 1], [2, 2], [1, 3], [0, 4]]) c.set(158 + dx, 74 + dy, '#2f9e5c'); // running
  c.rect(148, 80, 8, 1, '#2f7a52');
  c.set(162, 72, '#ffffff', 0.25); // glare on the glass
  c.set(146, 72, '#ffffff', 0.25);
  // buttons: start and stop, a running light
  fillPart(c, mask().rect(166, 71, 5, 4), ramp('#e9c46a'));
  fillPart(c, mask().rect(166, 76, 5, 4), ramp('#9aa7b1'));
  c.rect(167, 82, 3, 1, '#4ade80');
  c.set(167, 82, '#c8f7d8');
  // key pad
  for (let x = 146; x <= 160; x += 5) {
    c.rect(x, 85, 3, 2, '#aab6be');
    c.rect(x, 85, 3, 1, '#c3ced6');
  }
  // the pusher block driving the plunger
  fillPart(c, mask().rect(167, 58, 6, 9), ramp('#9aa7b1'));
  // syringe: barrel with marks, the drug label, a dark stopper, plunger rod and thumb press
  c.rect(163, 63, 4, 2, '#e9eef1');
  c.rect(163, 64, 4, 1, '#c3ced6');
  fillPart(c, mask().rect(166, 60, 2, 8), ramp('#f4f6f8'));
  fillPart(c, mask().rect(145, 60, 19, 7), PLASTIC);
  c.rect(161, 61, 2, 5, '#4a5158'); // rubber stopper
  fillPart(c, mask().rect(148, 60, 9, 7), ramp(label)); // drug label
  c.rect(150, 62, 5, 1, WHITE);
  c.rect(150, 64, 3, 1, shade(label, 0.45));
  for (let x = 158; x <= 160; x += 2) c.set(x, 61, '#6f8a96'); // marks on the barrel
  c.rect(146, 61, 1, 2, '#ffffff'); // shine
  // the nozzle on the left, where the line leaves
  c.rect(142, 62, 3, 3, '#e3edf1');
  c.set(142, 64, '#9fb7c2');
}

// ---------------------------------------------------------------- on the bed and the wall

/** Emesis basin: a pink, kidney-shaped bowl lying on the bed beside the patient's right hip. */
function paintEmesisBasin(c: Canvas): void {
  // top outline seen from above: two round lobes joined, with the kidney dip on the far side
  const top = mask().ellipse(28, 107.5, 8, 6).ellipse(45, 107.5, 8, 6).rect(28, 103, 17, 10);
  top.minus(mask().ellipse(36.5, 100, 7.5, 4.2));
  // the outside wall showing below the rim
  const wall = top.shift(0, 1).or(top.shift(0, 2)).or(top.shift(0, 3)).minus(top);
  fillPart(c, wall, ramp('#c46f8a'), { shading: false, outline: 'soft' });
  // rim
  fillPart(c, top, ramp('#ecaabd'), { shading: false });
  // the inside of the bowl, two pixels in from the rim: shadowed under the far (top-left) side, lit near side
  const bowl = erode(erode(top));
  bowl.each((x, y) => {
    const far = !bowl.has(x, y - 1) || !bowl.has(x - 1, y) || !bowl.has(x, y - 2);
    const near = !bowl.has(x, y + 1) || !bowl.has(x + 1, y);
    c.set(x, y, far ? '#a9566f' : near ? '#e59bb0' : '#cf7f97');
  });
  // shine on the rim
  c.rect(23, 103, 3, 1, '#fde9ef');
  c.set(22, 104, '#fde9ef');
  c.rect(45, 102, 3, 1, '#fde9ef');
}

/** Oxygen: a flowmeter on the wall outlet, its tubing looping down to the patient. */
function paintOxygen(c: Canvas): void {
  // wall outlet plate with the green oxygen band
  fillPart(c, rounded(41, 71, 11, 13), ramp('#e3e8eb'));
  c.rect(42, 72, 9, 2, '#3fae6a');
  c.rect(42, 72, 9, 1, '#6cc98f');
  c.rect(44, 79, 5, 2, '#9aa7b1'); // the socket
  // flowmeter: a green knob on top, a clear tube with a float ball and scale marks
  fillPart(c, mask().ellipse(46.5, 58, 3.5, 2.2), ramp('#3fae6a'));
  c.set(45, 57, '#a8ecc0');
  fillPart(c, mask().rect(43, 60, 8, 2), ramp('#c3ced6'));
  fillPart(c, mask().rect(44, 62, 6, 10), PLASTIC);
  for (let y = 63; y <= 70; y += 2) c.set(45, y, '#7d9aa6');
  c.rect(47, 66, 2, 2, '#2f9e5c');
  c.set(47, 66, '#8ee6ae');
  fillPart(c, mask().rect(43, 72, 8, 2), ramp('#c3ced6'));
  // the outlet nozzle the tubing pushes onto
  fillPart(c, mask().rect(45, 84, 4, 4), ramp('#4ade80'));
  tube(c, [[46, 88], [47, 96], [51, 103], [58, 108], [66, 112]], O2_TUBE, '#9ccfc2');
}

/** fetal-monitor: a monitor on a wheeled stand beside the bed, screen and paper strip each showing two traces. */
function paintFetalMonitorCart(c: Canvas): void {
  // stand and wheeled base
  fillPart(c, mask().rect(17, 136, 4, 40), ramp(METAL), { outline: 'soft' });
  fillPart(c, mask().rect(7, 175, 24, 3).line(9, 177, 7, 179, 2).line(29, 177, 31, 179, 2), ramp('#7d8b96'));
  for (const x of [7, 19, 31]) fillPart(c, mask().ellipse(x + 0.5, 180.5, 2, 2), ramp('#2b3440'));
  floorShadow(c, 8, 183, 28);
  // the monitor box
  fillPart(c, rounded(3, 108, 33, 29), ramp('#e2e5e3'));
  c.rect(5, 109, 29, 1, '#f6f7f6');
  // screen: baby's heart rate (green, with its number) above contractions (orange)
  fillPart(c, mask().rect(5, 111, 22, 18), ramp('#3b4650'));
  c.rect(6, 112, 20, 16, '#0f1d1a');
  digits(c, 7, 113, '142', '#4ade80');
  c.rect(20, 114, 1, 1, '#e76f6f'); // little heart
  c.rect(22, 114, 1, 1, '#e76f6f');
  c.rect(20, 115, 3, 1, '#e76f6f');
  c.set(21, 116, '#e76f6f');
  const fhr = [0, -1, 0, 1, 0, -1, -2, -1, 0, 1, 0, -1, 0, 1, 1, 0, -1, 0, 1, 0];
  fhr.forEach((d, i) => c.set(6 + i, 120 + d, '#4ade80'));
  c.rect(6, 123, 20, 1, '#22382f'); // divider
  const toco = [0, 0, 0, 0, -1, -2, -3, -3, -3, -2, -1, 0, 0, 0, 0, 0, 0, -1, -1, 0];
  toco.forEach((d, i) => c.set(6 + i, 127 + d, '#f4a261'));
  c.set(25, 112, '#ffffff', 0.25);
  // knobs and lights on the right
  fillPart(c, mask().ellipse(31, 114.5, 2.5, 2.5), ramp('#9aa7b1'));
  fillPart(c, mask().rect(29, 119, 5, 3), ramp('#7cc4ff'));
  c.set(30, 124, '#4ade80');
  c.set(32, 124, '#f4a261');
  // cable sockets on the right side
  for (const y of [126, 130]) fillPart(c, mask().rect(34, y, 3, 3), ramp('#5d6b75'));
  // the paper strip feeding out of the printer slot: pink grid, heart-rate trace above, contractions below
  c.rect(7, 132, 20, 2, '#3b4650');
  const paper = mask().rect(8, 133, 18, 18).rect(9, 151, 17, 1).rect(11, 152, 15, 1);
  fillPart(c, paper, ramp('#f8f4ef'), { outline: 'soft' });
  for (let x = 10; x < 25; x += 3) for (let y = 135; y < 151; y++) c.set(x, y, '#f0cdd5');
  for (let y = 136; y < 151; y += 3) for (let x = 9; x < 25; x++) c.set(x, y, '#f0cdd5');
  c.rect(9, 142, 16, 1, '#d99aaa');
  const strip = [0, -1, 0, 1, 0, -1, 0, 0, 1, 0, -1, -1, 0, 1, 0, 0];
  strip.forEach((d, i) => c.set(9 + i, 138 + d, '#3a3f4a'));
  const strip2 = [0, 0, 0, -1, -2, -3, -3, -2, -1, 0, 0, 0, 0, -1, -1, 0];
  strip2.forEach((d, i) => c.set(9 + i, 148 + d, '#3a3f4a'));
  c.rect(9, 152, 2, 1, '#d6cfc6'); // the curl at the end
  // wires from the belts on the belly, sagging to the sockets
  wire(c, [[64, 123], [52, 131], [42, 130], [36, 127]], WIRE);
  wire(c, [[66, 125], [54, 135], [43, 134], [36, 131]], '#5d6f7d');
}

/** A clear urine bag hanging from the side bed frame by its hanger: yellow urine, volume marks, a drain spout. */
function urineBag(c: Canvas, x: number, y: number, w: number, h: number, urine: string, level: number, labelled: boolean): void {
  // hanger: a bar on top of the bag, hooked over the frame rail at both ends
  for (const hx of [x + 1, x + w - 2]) {
    c.rect(hx, 136, 1, y - 135, '#5d6b75');
    c.set(hx, 135, '#8a97a1');
    c.set(hx + (hx === x + 1 ? 1 : -1), 135, '#8a97a1');
  }
  fillPart(c, mask().rect(x, y - 1, w, 2), ramp('#c3ced6'), { shading: false, outline: 'soft' });
  // bag
  const body = rounded(x, y + 1, w, h);
  fillPart(c, body, PLASTIC);
  // urine, below the level line
  body.each((px, py) => {
    if (py < y + 1 + level || !body.has(px - 1, py) || !body.has(px + 1, py) || !body.has(px, py + 1)) return;
    const edge = !body.has(px + 2, py) || !body.has(px, py + 2);
    c.set(px, py, py === y + 1 + level ? shade(urine, 0.3) : edge ? shade(urine, -0.15) : urine);
  });
  // volume marks on the right
  for (let my = y + 4; my < y + h - 3; my += 3) c.rect(x + w - 4, my, (my - y) % 2 ? 2 : 1, 1, blend('#5d707a', urine, 0.3));
  if (labelled) {
    fillPart(c, mask().rect(x + 3, y + h - 9, 7, 6), ramp('#f7f9fa'), { outline: 'soft' });
    c.rect(x + 4, y + h - 7, 4, 1, '#9fb3bb');
  }
  // shine on the plastic
  c.rect(x + 1, y + 3, 1, h - 7, '#ffffff', 0.75);
  c.set(x + w - 3, y + 3, '#ffffff', 0.8);
  // drain spout with its clamp
  const sx = x + Math.floor(w / 2);
  c.rect(sx, y + h + 1, 2, 4, '#c3ced6');
  c.set(sx, y + h + 1, '#e3edf1');
  fillPart(c, mask().rect(sx - 1, y + h + 2, 4, 2), ramp('#4a7fb0'));
}

/** foley-catheter / suprapubic-catheter: a urine bag hanging below the bed frame; the catheter tubing (drawn
 *  by the lower body) comes down to its inlet at the top. */
function paintUrineBag(c: Canvas, dark: boolean): void {
  urineBag(c, 126, 147, 21, 24, dark ? '#8c2f24' : '#e3c75a', 7, true);
  // inlet port where the catheter tubing ends
  c.rect(132, 143, 2, 6, URINE_TUBE);
  c.rect(133, 143, 1, 6, '#c9b98e');
}

/** nephrostomy-tube(-right): tubing out from behind the arm, down over the bed to a smaller urine bag on the frame. */
function paintNephrostomyBag(c: Canvas, right: boolean): void {
  const X = (x: number) => (right ? M(x) : x);
  // the bag (mirrored for the patient's right side)
  const bx = right ? M(164) : 150;
  urineBag(c, bx, 147, 15, 18, '#e8d36a', 6, false);
  const pts: Pt[] = [[130, 126], [141, 130], [151, 137], [157, 142], [157, 148]];
  tube(c, pts.map(([x, y]): Pt => [X(x), y]), URINE_TUBE, '#c9b98e');
}

// ---------------------------------------------------------------- on the floor

/** chest-tube: the drainage box on the floor. Three chambers seen through its clear front: suction control
 *  (water), water seal (water at the bottom) and the collection chamber the chest tube drains into (blood). */
function paintChestDrain(c: Canvas): void {
  // the tube from the chest dressing, carrying some blood
  const path = tube(c, [[60, 124], [57, 134], [51, 142], [45, 147], [44, 152]], BLOODY_TUBE, '#b97b7b');
  path.forEach(([x, y], i) => i % 6 === 3 && c.set(x, y, '#c25050'));
  floorShadow(c, 21, 189, 33);
  // carrying handle
  fillPart(c, mask().rect(27, 145, 17, 6).minus(mask().rect(30, 148, 11, 3)), ramp('#9aa7b1'));
  // box
  fillPart(c, rounded(20, 150, 31, 39), ramp('#e9eef1'));
  c.rect(22, 151, 27, 1, '#ffffff');
  // header strip with a colour mark over each chamber
  c.rect(22, 153, 27, 3, '#c3ced6');
  c.rect(24, 154, 4, 1, '#4a7fb0');
  c.rect(31, 154, 4, 1, '#4a7fb0');
  c.rect(39, 154, 7, 1, '#b23b3b');
  // chamber windows
  const window = (x: number, w: number) => {
    fillPart(c, mask().rect(x, 157, w, 29), { ...PLASTIC, base: '#dde8ed', light: '#eaf2f5' });
  };
  window(22, 7);
  window(30, 6);
  window(37, 12);
  // suction control: water filled high, with bubbles
  c.rect(23, 164, 5, 21, '#7cb9e8');
  c.rect(23, 164, 5, 1, '#b8dcf6');
  c.rect(27, 165, 1, 20, '#5d9bd0');
  for (const [x, y] of [[24, 168], [25, 173], [24, 178]]) c.set(x, y, '#e6f4fd');
  // water seal: a little water at the bottom, marks above it
  c.rect(31, 177, 4, 8, '#5fa8e0');
  c.rect(31, 177, 4, 1, '#a7d3f5');
  for (let y = 160; y < 176; y += 3) c.set(31, y, '#8ea4ae');
  // collection: three columns that fill in turn, blood in each
  c.rect(41, 158, 1, 27, '#a9bcc6');
  c.rect(45, 158, 1, 27, '#a9bcc6');
  const blood = (x: number, w: number, top: number) => {
    c.rect(x, top, w, 185 - top, '#a3282c');
    c.rect(x, top, w, 1, '#cc4a4a');
    c.rect(x + w - 1, top + 1, 1, 184 - top, '#7d1d22');
  };
  blood(38, 3, 161);
  blood(42, 3, 172);
  blood(46, 2, 181);
  for (const x of [38, 42, 46]) for (let y = 160; y < 184; y += 4) c.set(x, y, '#5d6b75');
  // shine on the front
  c.rect(22, 158, 1, 10, '#ffffff', 0.6);
  // inlet on the top where the chest tube connects
  fillPart(c, mask().rect(42, 148, 4, 3), ramp('#c3ced6'));
}

/** cane: a wooden walking cane with a crook handle, leaning against the foot of the bed. */
function paintCane(c: Canvas): void {
  const wood = ramp('#8a5a32');
  const shaft = mask().line(176, 182, 170, 126, 3);
  const crook = mask().ellipse(165, 125, 6.5, 5.5).minus(mask().ellipse(165, 125, 3.5, 2.5)).clipRows(119, 125);
  crook.rect(158, 125, 4, 3); // the end of the handle turns down
  fillPart(c, shaft.or(crook), wood);
  // wood grain
  for (const [x, y] of [[173, 150], [174, 162], [172, 140]]) line(c, [x, y], [x, y + 3], wood.dark, 0.6);
  // metal collar and rubber tip
  c.rect(174, 181, 4, 1, '#c3ced6');
  fillPart(c, rounded(174, 182, 4, 4), ramp('#3a414a'));
  floorShadow(c, 175, 186, 6);
}
