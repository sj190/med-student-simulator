import { IV_SITE, O2_TUBE, TUBE, TUBE_SHADE, WHITE, WIRE, BLOODY_TUBE, type Painter } from '../common';

// Equip layer (static, behind the patient): everything here comes with a finding.
// Owns: iv-bag, insulin-drip, heparin-drip (pole, bag, pump, tubing to IV_SITE), emesis-basin,
// nasal-cannula / face-mask (oxygen tubing to the wall), fetal-monitor (cart), foley-catheter and
// suprapubic-catheter (urine bag), chest-tube (drain box), nephrostomy-tube, nephrostomy-tube-right
// (bags), cane. Drawn with the legacy painter (old 92 x 102 grid).

/** The whole equip layer. */
export function paintEquipment(p: Painter, f: ReadonlySet<string>): void {
  const { rect, px, line } = p;
  const bag = f.has('iv-bag');
  // infusion pump with a syringe: insulin (orange label) or heparin (blue label)
  const pump = f.has('insulin-drip') || f.has('heparin-drip');
  const syringeLabel = f.has('insulin-drip') ? '#f4a261' : '#4a7fb0';
  if (bag || pump) {
    // pole
    rect(78, 3, 2, 87, '#9aa7b1');
    rect(78, 3, 1, 87, '#c3ced6');
    rect(73, 3, 12, 1, '#9aa7b1');
    rect(71, 89, 16, 2, '#7d8b96');
    px(71, 91, '#2b3440');
    px(86, 91, '#2b3440');
  }
  if (bag) {
    rect(74, 4, 10, 1, '#a9cbd6'); // hanger
    rect(73, 5, 12, 15, TUBE_SHADE);
    rect(74, 6, 10, 13, '#e4f4f9');
    rect(74, 9, 10, 10, '#cfeaf3'); // fluid
    rect(75, 11, 8, 5, WHITE); // label
    rect(76, 12, 6, 1, '#4a7fb0');
    rect(76, 14, 4, 1, '#9fb3bb');
    rect(78, 20, 2, 4, '#e4f4f9'); // drip chamber
    px(78, 22, '#7cc4ff');
  }
  if (pump) {
    rect(72, 31, 14, 3, WHITE); // syringe
    rect(72, 31, 3, 3, syringeLabel); // drug label
    rect(86, 32, 2, 1, '#9aa7b1');
    rect(71, 34, 16, 11, '#c3ced6'); // pump body
    rect(71, 34, 16, 1, '#dfe7ec');
    rect(73, 36, 8, 4, '#1d3a2f');
    rect(74, 37, 3, 1, '#4ade80');
    rect(78, 37, 2, 2, '#4ade80');
    rect(82, 36, 3, 2, '#e9c46a');
    rect(82, 39, 3, 2, '#7d8b96');
    rect(73, 42, 12, 1, '#9aa7b1');
  }
  // tubing to the IV in the forearm
  if (bag && pump) {
    line([[79, 24], [79, 30]], TUBE);
    line([[72, 44], [70, 47], [66, 50], IV_SITE], TUBE);
    line([[72, 45], [70, 48], [66, 51]], TUBE_SHADE);
  } else if (bag) {
    line([[79, 24], [77, 34], [72, 44], [67, 49], IV_SITE], TUBE);
    line([[78, 34], [73, 44], [68, 49]], TUBE_SHADE);
  } else if (pump) {
    line([[72, 44], [70, 47], [66, 50], IV_SITE], TUBE);
  }
  if (f.has('emesis-basin')) {
    // kidney-shaped basin on the bed, left of the patient
    rect(12, 54, 13, 3, '#d98aa0');
    rect(13, 53, 11, 1, '#e9a3b5');
    rect(11, 55, 1, 1, '#d98aa0');
    rect(25, 55, 1, 1, '#d98aa0');
    rect(17, 54, 3, 1, '#c27088'); // the dip in the kidney shape
    rect(12, 57, 13, 1, '#b25f77');
  }
  if (f.has('nasal-cannula') || f.has('face-mask')) {
    // oxygen tubing from the patient to the wall outlet behind the bed
    line([[33, 56], [26, 50], [22, 44], [21, 40]], O2_TUBE);
    rect(19, 38, 5, 3, '#4ade80');
  }
  if (f.has('fetal-monitor')) paintFetalMonitorCart(p);
  if (f.has('foley-catheter') || f.has('suprapubic-catheter')) paintUrineBag(p, f.has('dark-urine'));
  if (f.has('chest-tube')) paintChestDrain(p);
  if (f.has('nephrostomy-tube')) paintNephrostomyBag(p);
  if (f.has('nephrostomy-tube-right')) paintNephrostomyBagRight(p);
  if (f.has('cane')) {
    // a wooden walking cane leaning against the wall at the foot of the bed, crook handle at the top
    line([[88, 92], [86, 76], [85, 62]], '#7a5230');
    line([[89, 92], [87, 76], [86, 63]], '#5a3a20'); // shaded side
    line([[85, 62], [84, 60], [82, 60], [81, 62]], '#7a5230');
    px(88, 92, '#2b3440'); // rubber tip
  }
}

/** fetal-monitor: a small monitor on a wheeled stand beside the bed, with a paper strip; the belt wires run to it. */
function paintFetalMonitorCart({ rect, px, line }: Painter): void {
  rect(8, 69, 2, 21, '#9aa7b1'); // stand
  rect(3, 89, 13, 2, '#7d8b96'); // base and wheels
  px(3, 91, '#2b3440');
  px(15, 91, '#2b3440');
  rect(2, 57, 15, 12, '#dfe3e6'); // monitor box
  rect(2, 68, 15, 1, '#b4bec6');
  rect(3, 58, 9, 6, '#13211e'); // screen: baby's heart rate (green) and contractions (orange)
  line([[4, 60], [6, 59], [7, 60], [9, 59], [10, 60]], '#4ade80');
  line([[4, 62], [6, 62], [8, 61], [10, 62]], '#f4a261');
  px(14, 59, '#4ade80'); // buttons
  px(14, 61, '#9aa7b1');
  rect(4, 69, 7, 4, WHITE); // paper strip with a trace
  line([[4, 70], [6, 71], [8, 70], [10, 71]], '#d98aa0');
  line([[31, 62], [24, 64], [17, 63]], WIRE); // wires from the belts
}

/** foley-catheter: a urine bag hanging from the bed frame, yellow or dark red (dark-urine) (its tubing from the patient is on the lower layer). */
function paintUrineBag({ rect, px }: Painter, dark: boolean): void {
  rect(66, 69, 1, 3, '#2b3440'); // hook on the frame
  rect(63, 72, 10, 12, TUBE_SHADE);
  rect(64, 73, 8, 10, '#eef4f6');
  rect(64, 76, 8, 7, dark ? '#8c2f24' : '#e3c75a'); // urine
  rect(64, 76, 8, 1, dark ? '#a8483a' : '#efd87a');
  rect(65, 79, 3, 2, WHITE); // label
  px(67, 84, '#9aa7b1'); // drain spout
}

/** nephrostomy-tube: tubing from the patient's left flank down to a small urine bag hanging on the bed frame (right of the Foley bag). */
function paintNephrostomyBag({ rect, px, line }: Painter): void {
  line([[66, 64], [70, 67], [75, 70]], TUBE_SHADE); // emerges from behind the left arm
  rect(76, 69, 1, 3, '#2b3440'); // hook on the frame
  rect(73, 72, 8, 10, TUBE_SHADE);
  rect(74, 73, 6, 8, '#eef4f6');
  rect(74, 76, 6, 5, '#e8d36a'); // clear yellow urine
  rect(74, 76, 6, 1, '#f2e08a');
  px(77, 82, '#9aa7b1'); // drain spout
}

/** nephrostomy-tube-right: mirror of the left one: tubing from the patient's right flank to a urine bag on the near bed frame. */
function paintNephrostomyBagRight({ rect, px, line }: Painter): void {
  line([[25, 64], [21, 67], [16, 70]], TUBE_SHADE); // emerges from behind the right arm
  rect(15, 69, 1, 3, '#2b3440'); // hook on the frame
  rect(11, 72, 8, 10, TUBE_SHADE);
  rect(12, 73, 6, 8, '#eef4f6');
  rect(12, 76, 6, 5, '#e8d36a'); // clear yellow urine
  rect(12, 76, 6, 1, '#f2e08a');
  px(14, 82, '#9aa7b1'); // drain spout
}

/** chest-tube: a drainage box standing on the floor beside the bed (tubing up to the chest). */
function paintChestDrain({ rect, line }: Painter): void {
  line([[29, 63], [24, 70], [19, 78]], BLOODY_TUBE);
  line([[30, 63], [25, 70], [20, 78]], '#c98f8f');
  rect(14, 77, 8, 2, '#9aa7b1'); // handle
  rect(11, 79, 14, 15, '#9aa7b1');
  rect(12, 80, 12, 13, '#eef2f5');
  rect(12, 82, 3, 10, '#d9e2e8'); // three chambers: collection (blood), water seal, suction
  rect(12, 87, 3, 5, '#b23b3b');
  rect(16, 82, 3, 10, '#d9e2e8');
  rect(16, 88, 3, 4, '#7cc4ff');
  rect(20, 82, 3, 10, '#d9e2e8');
  rect(20, 85, 3, 7, '#a7d3f5');
  rect(11, 94, 14, 1, '#7f939d'); // shadow on the floor
}
