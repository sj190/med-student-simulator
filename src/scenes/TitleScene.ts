import * as Phaser from 'phaser';
import { buildCharacterTexture } from '../art/character';
import { floors, settings, ui } from '../content';
import { GridMap, TILE } from '../systems/GridMap';
import { playerLook, progress } from '../systems/progress';
import { saves, type SaveStatus } from '../systems/saves';
import { useLogicalView, VIEW } from '../systems/view';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  /** The title screen shows the real campus behind the title: the same map and tiles as the game. */
  preload(): void {
    const key = floors.campus.map;
    const loadTilesets = () => {
      const data = this.cache.tilemap.get(key)?.data as { tilesets?: { name: string }[] } | undefined;
      for (const ts of data?.tilesets ?? []) {
        if (!this.textures.exists(ts.name)) this.load.image(ts.name, `assets/tiles/${ts.name}.png?v=${__BUILD__}`);
      }
    };
    if (this.cache.tilemap.exists(key)) loadTilesets();
    else {
      this.load.once(`filecomplete-tilemapJSON-${key}`, loadTilesets);
      this.load.tilemapTiledJSON(key, `assets/maps/${key}.tmj?v=${__BUILD__}`);
    }
  }

  create(): void {
    useLogicalView(this);
    const { width, height } = VIEW;
    const cx = width / 2;

    this.backdrop(width, height);

    this.add
      .text(cx, height * 0.22, 'MED STUDENT\nSIMULATOR', {
        fontFamily: 'monospace',
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#f4f1de',
        align: 'center',
        stroke: '#0b3b39',
        strokeThickness: 6,
        shadow: { offsetX: 0, offsetY: 3, color: '#06201f', blur: 0, fill: true, stroke: true },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9000);

    const t = ui.saves;
    const prompt = this.add
      .text(cx, height * 0.76, t.loading, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#f4f1de',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9000);

    this.add
      .text(cx, height - 14, 'For education only. Not medical advice.', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#8a93a6',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9000);

    // Where progress is saved (and, for a guest on the website, a Sign in link).
    const status = this.add
      .text(cx, height * 0.86, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#b8c0d0',
        align: 'center',
        wordWrap: { width: width - 60 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9000);
    const signIn = this.add
      .text(cx, height * 0.86 + 14, `[ ${t.signIn} ]`, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#8fd3c8',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9000)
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
      .setScrollFactor(0)
      .setDepth(9000)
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

  /**
   * The campus seen from above, slowly drifting past the hospital front, with the student standing at the
   * entrance and a dark band behind the title so it stays readable.
   */
  private backdrop(width: number, height: number): void {
    const grid = new GridMap(this, floors.campus.map);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, grid.widthPx, grid.heightPx);
    // centre on the hospital's main doors (the campus exit to the lobby)
    const door = grid.objects('Spawns').find((o) => o.type === 'exit' && o.props.to === 'lobby');
    const doorX = door ? (door.tileX + door.tileW / 2) * TILE : grid.widthPx / 2;
    const doorY = door ? (door.tileY + door.tileH + 2) * TILE : 256;
    cam.setScroll(doorX - width / 2 - 140, 0);
    this.tweens.add({ targets: cam, scrollX: doorX - width / 2 + 140, duration: 26000, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });

    // the student, outside the main doors
    buildCharacterTexture(this, 'title-player', playerLook());
    this.add.image(doorX, doorY, 'title-player', 'down-0').setOrigin(0.5, 1).setDepth(10);

    // shade: darker at the top and bottom, a band behind the title
    const g = this.add.graphics().setScrollFactor(0).setDepth(8500);
    g.fillGradientStyle(0x08131c, 0x08131c, 0x08131c, 0x08131c, 0.5, 0.5, 0, 0);
    g.fillRect(0, 0, width, height * 0.2);
    g.fillGradientStyle(0x08131c, 0x08131c, 0x08131c, 0x08131c, 0, 0, 0.88, 0.88);
    g.fillRect(0, height * 0.58, width, height * 0.42);
    g.fillStyle(0x08131c, 0.62); // behind the start prompt and the save status
    g.fillRoundedRect(width / 2 - 180, height * 0.7, 360, height * 0.22, 8);
    g.fillStyle(0x0b3b39, 0.72);
    g.fillRoundedRect(width / 2 - 190, height * 0.22 - 54, 380, 108, 10);
    g.lineStyle(2, 0x8fd3c8, 0.6);
    g.strokeRoundedRect(width / 2 - 190, height * 0.22 - 54, 380, 108, 10);
  }
}
