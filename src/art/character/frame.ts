// Frame size and head position shared by every character layer.
//
// One animation frame is 32 x 48 pixels: one map tile wide and one and a half tall, so the head pokes
// into the tile above. Feet touch row 46. Facing the camera the body is symmetric around x = 15.5.

export const CHAR_W = 32;
export const CHAR_H = 48;
/** The centre line of facing-camera frames. */
export const MID = (CHAR_W - 1) / 2;

/** 'side' frames face left; right-facing frames are drawn by mirroring them. */
export type View = 'down' | 'up' | 'side';

export interface HeadShape {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export const HEAD: Record<View, HeadShape> = {
  down: { x: 16, y: 15.5, rx: 6.9, ry: 7.3 },
  up: { x: 16, y: 15.5, rx: 6.9, ry: 7.3 },
  side: { x: 15.6, y: 15.5, rx: 6.5, ry: 7.3 },
};
