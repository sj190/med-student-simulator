import * as Phaser from 'phaser';
import { TitleScene } from './scenes/TitleScene';
import { PlaceholderScene } from './scenes/PlaceholderScene';

// Base resolution. Everything is drawn at this size, then scaled up crisply to fit the window.
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#10141f',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [TitleScene, PlaceholderScene],
});
