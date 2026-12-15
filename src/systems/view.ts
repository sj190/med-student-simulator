import * as Phaser from 'phaser';

// Screen sizes.
//
// The game draws at GAME_W x GAME_H. The map is drawn 1:1, with 48px tiles ("3x" art).
// Screens laid out before the 3x art (title, HUD, encounter, summary...) still use a 640x360 layout.
// useLogicalView() zooms their camera by UI_ZOOM so that layout fills the screen. Each screen can move
// to a native 960x540 layout later; until then, 1 layout pixel = 1.5 screen pixels.

export const GAME_W = 960;
export const GAME_H = 540;
/** The layout size of screens that use useLogicalView(). */
export const VIEW = { width: 640, height: 360 } as const;
export const UI_ZOOM = GAME_W / VIEW.width;

/** Lets a scene lay itself out in VIEW (640x360) coordinates; text is rendered sharp at the zoomed size. */
export function useLogicalView(scene: Phaser.Scene): void {
  const cam = scene.cameras.main;
  cam.setOrigin(0, 0);
  cam.setZoom(UI_ZOOM);
  const sharpen = (go: Phaser.GameObjects.GameObject) => {
    if (go instanceof Phaser.GameObjects.Text) go.setResolution(UI_ZOOM);
  };
  scene.children.list.forEach(sharpen);
  scene.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, sharpen);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, sharpen));
}
