import * as Phaser from 'phaser';

export const TILE = 48;
/** Size of one pixel of the old 16px art in world pixels (old textures are shown at this scale). */
export const PX = TILE / 16;

/** A rectangle from the map's "Spawns" object layer, converted to tile units. */
export interface SpawnObject {
  name: string;
  type: string;
  tileX: number;
  tileY: number;
  tileW: number;
  tileH: number;
  props: Record<string, string | number | boolean>;
}

/**
 * Wraps a Tiled map: draws its tile layers and answers "can I walk onto this tile?".
 * Every tileset image must already be loaded with the tileset's name as its texture key.
 * A tile blocks if its tileset entry has the property `collides = true` (set in Tiled),
 * or if a character/bed has reserved it with `occupy()`.
 */
export class GridMap {
  readonly map: Phaser.Tilemaps.Tilemap;
  readonly layers: Phaser.Tilemaps.TilemapLayer[] = [];
  private occupied = new Set<string>();

  constructor(scene: Phaser.Scene, mapKey: string) {
    this.map = scene.make.tilemap({ key: mapKey });
    const tilesets = this.map.tilesets.map((ts) => {
      const added = this.map.addTilesetImage(ts.name, ts.name);
      if (!added) throw new Error(`Tileset image "${ts.name}" is not loaded`);
      return added;
    });
    this.map.layers.forEach((data, i) => {
      const layer = this.map.createLayer(data.name, tilesets, 0, 0) as Phaser.Tilemaps.TilemapLayer | null;
      if (!layer) return;
      // tile layers sit under characters, except "Above" (tree tops, lamp heads, archways) which is drawn over them
      layer.setDepth(data.name === 'Above' ? 8000 : i - 100);
      layer.setCollisionByProperty({ collides: true });
      this.layers.push(layer);
    });
  }

  get widthPx(): number {
    return this.map.widthInPixels;
  }
  get heightPx(): number {
    return this.map.heightInPixels;
  }

  isBlocked(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return true;
    if (this.occupied.has(`${tx},${ty}`)) return true;
    return this.layers.some((layer) => layer.getTileAt(tx, ty)?.collides ?? false);
  }

  occupy(tx: number, ty: number): void {
    this.occupied.add(`${tx},${ty}`);
  }

  release(tx: number, ty: number): void {
    this.occupied.delete(`${tx},${ty}`);
  }

  /** All objects in an object layer, in tile units, with Tiled custom properties flattened. */
  objects(layerName: string): SpawnObject[] {
    const layer = this.map.getObjectLayer(layerName);
    if (!layer) return [];
    return layer.objects.map((o) => {
      const props: SpawnObject['props'] = {};
      const raw = (o.properties ?? []) as { name: string; value: string | number | boolean }[];
      for (const p of raw) props[p.name] = p.value;
      return {
        name: o.name ?? '',
        type: o.type ?? '',
        tileX: Math.round((o.x ?? 0) / TILE),
        tileY: Math.round((o.y ?? 0) / TILE),
        tileW: Math.max(1, Math.round((o.width ?? TILE) / TILE)),
        tileH: Math.max(1, Math.round((o.height ?? TILE) / TILE)),
        props,
      };
    });
  }

  /** Draws Tiled text objects (room signs etc.) from an object layer. */
  addLabels(scene: Phaser.Scene, layerName: string): void {
    const layer = this.map.getObjectLayer(layerName);
    if (!layer) return;
    for (const o of layer.objects) {
      const t = o.text as { text?: string; color?: string } | undefined;
      if (!t?.text) continue;
      scene.add
        .text((o.x ?? 0) + (o.width ?? 0) / 2, (o.y ?? 0) + (o.height ?? 0) / 2, t.text, {
          fontFamily: 'monospace',
          fontSize: `${8 * PX}px`,
          color: t.color ?? '#f4f1de',
          resolution: 2,
        })
        .setOrigin(0.5)
        .setDepth(10000);
    }
  }
}
