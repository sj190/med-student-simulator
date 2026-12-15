import * as Phaser from 'phaser';
import { settings, ui } from '../content';
import { progress } from '../systems/progress';
import { saves, type SaveStatus } from '../systems/saves';
import { useLogicalView, VIEW } from '../systems/view';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    useLogicalView(this);
    const { width, height } = VIEW;
    const cx = width / 2;

    // Simple placeholder backdrop: a hospital-green band with a red cross.
    this.add.rectangle(cx, height * 0.38, width, 150, 0x1f6f6b);
    this.add.rectangle(cx, 62, 14, 42, 0xd94b4b);
    this.add.rectangle(cx, 62, 42, 14, 0xd94b4b);

    this.add
      .text(cx, height * 0.38, 'MED STUDENT\nSIMULATOR', {
        fontFamily: 'monospace',
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#f4f1de',
        align: 'center',
        stroke: '#0b3b39',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const t = ui.saves;
    const prompt = this.add
      .text(cx, height * 0.76, t.loading, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#f4f1de',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, height - 14, 'For education only. Not medical advice.', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#8a93a6',
      })
      .setOrigin(0.5);

    // Where progress is saved (and, for a guest on the website, a Sign in link).
    const status = this.add
      .text(cx, height * 0.86, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#b8c0d0',
        align: 'center',
        wordWrap: { width: width - 60 },
      })
      .setOrigin(0.5);
    const signIn = this.add
      .text(cx, height * 0.86 + 14, `[ ${t.signIn} ]`, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#8fd3c8',
      })
      .setOrigin(0.5)
      .setVisible(false);
    const showStatus = (s: SaveStatus) => {
      const text: Record<string, string> = {
        local: t.local,
        parent: s.signedIn && s.where !== 'device' ? t.account : t.guest,
        blocked: t.newer,
        loading: '',
      };
      status.setText(s.notice && s.notice !== 'newer' ? t[s.notice] : text[s.mode]);
      status.setColor(s.notice ? '#e9b872' : '#b8c0d0');
      signIn.setVisible(saves.canSignIn);
      if (saves.canSignIn) signIn.setInteractive({ useHandCursor: true });
    };
    const stopListening = saves.onStatus(showStatus);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopListening);
    signIn.on('pointerdown', () => saves.signIn());

    // "Change your look" (once a look has been chosen; a new player gets the creator on starting)
    const changeLook = this.add
      .text(cx, height * 0.76 + 18, `[ ${ui.creator.titleLink} ]`, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#8fd3c8',
      })
      .setOrigin(0.5)
      .setVisible(false);

    let started = false;
    const go = (scene: string, data: object) => {
      if (started) return;
      started = true;
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(scene, data));
    };
    const start = () => {
      const floorId = progress.currentFloor ?? settings.startFloor;
      // a new player (no look chosen yet) makes their character first
      if (progress.appearance) go('Floor', { floorId });
      else go('Creator', { mode: 'first', floorId });
    };
    changeLook.on('pointerdown', () => go('Creator', { mode: 'change' }));

    // Wait for the saved progress before letting the player in.
    void saves.ready.then(() => {
      if (!this.scene.isActive()) return;
      prompt.setText('Press SPACE or click to start');
      this.tweens.add({ targets: prompt, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
      showStatus(saves.status);
      if (progress.appearance) changeLook.setVisible(true).setInteractive({ useHandCursor: true });
      this.input.keyboard?.on('keydown-SPACE', start);
      this.input.on('pointerdown', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
        if (!over.includes(signIn) && !over.includes(changeLook)) start();
      });
    });
  }
}
