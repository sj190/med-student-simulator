// Frame size and head position shared by every character layer.
//
// One animation frame is 48 x 72 pixels: one map tile wide and one and a half tall, so the head pokes
// into the tile above. Feet touch the bottom row (row 70). Facing the camera the body is symmetric
// around x = 23.5.

export const CHAR_W = 48;
export const CHAR_H = 72;

/** 'side' frames face left; right-facing frames are drawn by mirroring them. */
export type View = 'down' | 'up' | 'side';

export interface HeadShape {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export const HEAD: Record<View, HeadShape> = {
  down: { x: 23.5, y: 22.5, rx: 9.6, ry: 10.4 },
  up: { x: 23.5, y: 22.5, rx: 9.6, ry: 10.4 },
  side: { x: 23, y: 22.5, rx: 9.2, ry: 10.4 },
};
