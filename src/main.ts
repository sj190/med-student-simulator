import * as Phaser from 'phaser';
import { TitleScene } from './scenes/TitleScene';
import { FloorScene } from './scenes/FloorScene';
import { SummaryScene } from './scenes/SummaryScene';
import { HudScene } from './scenes/HudScene';
import { EncounterScene } from './scenes/EncounterScene';
import { ElevatorScene } from './scenes/ElevatorScene';
import { StudyMenuScene } from './scenes/StudyMenuScene';
import { CreatorScene } from './scenes/CreatorScene';
import { installAudio } from './systems/Audio';
import { AudioControls } from './ui/AudioControls';
import { saves } from './systems/saves';
import { SaveToast } from './ui/SaveToast';
import { FeedbackForm } from './ui/FeedbackForm';
import { PauseMenu } from './ui/PauseMenu';

// Load the saved progress (this browser, or the website the game is framed in), then keep saving.
saves.start();

import { GAME_H, GAME_W } from './systems/view';

// Base resolution (src/systems/view.ts). Everything is drawn at this size, then scaled to fit the window.
export const GAME_WIDTH = GAME_W;
export const GAME_HEIGHT = GAME_H;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#10141f',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [TitleScene, FloorScene, HudScene, EncounterScene, SummaryScene, ElevatorScene, StudyMenuScene, CreatorScene],
});

new SaveToast(game);
// The speech-bubble button in the top-right corner: players send feedback (content/settings.json → feedback).
const feedback = new FeedbackForm(game);
// Esc, P or the pause button: sound, look, feedback, help and options (content/settings.json → pause).
const pause = new PauseMenu(game, feedback);
// Music and sound effects (content/audio/), with the speaker button in the corner.
installAudio(game, (engine) => {
  pause.setAudio(engine);
  return new AudioControls(game, engine);
});

// Handy for testing in the browser console during development (not included in the public build).
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
