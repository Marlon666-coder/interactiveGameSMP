import { createRng } from '@/systems/rng';
import { CELL, groundAt, HALF, noise, PLACES, Tile, tileAt, UNIT } from './terrain';
import type { Collider } from './WorldBuilder';

export type PropKind = 'oak' | 'pine' | 'blossom' | 'palm' | 'bush' | 'rock' | 'flower' | 'grass' | 'mushroom';
export interface Prop {
  x: number;
  y: number;
  z: number;
  scale: number;
  rot: number;
  tint: number;
}
/** Setengah lebar dan tinggi kotak tabrakan untuk skala 1. null = bisa dilewati. */
const SOLID: Record<PropKind, [number, number] | null> = {
  oak: [0.42, 4], pine: [0.38, 5], blossom: [0.4, 4], palm: [0.34, 5], bush: null, rock: [0.62, 0.8], flower: null, grass: null, mushroom: null,
};
/** Jarak bebas dari bangunan. */
const MARGIN: Record<PropKind, number> = { oak: 1.9, pine: 1.7, blossom: 1.9, palm: 1.6, bush: 0.9, rock: 1, flower: 0.6, grass: 0.4, mushroom: 0.6 };

export interface PropField {
  items: Record<PropKind, Prop[]>;
  colliders: Collider[];
}

/** Menyebar tumbuhan dan batu secara acak tetapi selalu sama, menghindari jalan dan bangunan. */
export function scatterProps(blocks: readonly Collider[], keepClear: readonly { x: number; z: number; r: number }[]): PropField {
  const rng = createRng(20261225);
  const items: Record<PropKind, Prop[]> = { oak: [], pine: [], blossom: [], palm: [], bush: [], rock: [], flower: [], grass: [], mushroom: [] };
  const colliders: Collider[] = [];
  const big: { x: number; z: number; r: number }[] = [];

  const free = (x: number, z: number, m: number) =>
    !blocks.some((c) => x > c.minX - m && x < c.maxX + m && z > c.minZ - m && z < c.maxZ + m && c.maxY > groundAt(x, z) + 0.05) &&
    !keepClear.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + m);
  /** Seluruh tapak harus rata dan bukan jalan. */
  const flat = (x: number, z: number, r: number, allowed: readonly Tile[]) => {
    const h = groundAt(x, z);
    for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] as const) {
      if (groundAt(x + dx, z + dz) !== h || !allowed.includes(tileAt(x + dx, z + dz))) return false;
    }
    return true;
  };
  /** Pohon tidak tumbuh terlalu dekat jalan supaya bangunan terlihat dan kamera tidak terhalang. */
  const offRoad = (x: number, z: number) => {
    for (let i = 0; i < 8; i++) {
      const t = tileAt(x + Math.cos((i * Math.PI) / 4) * 3.6, z + Math.sin((i * Math.PI) / 4) * 3.6);
      if (t === Tile.Path || t === Tile.Plaza) return false;
    }
    return true;
  };
  const put = (kind: PropKind, x: number, z: number, scale: number, spacing: number, allowed: readonly Tile[]) => {
    const r = spacing > 0 ? 0.9 : 0.35;
    if (!flat(x, z, r, allowed) || !free(x, z, MARGIN[kind])) return false;
    if (spacing > 4 && kind !== 'palm' && !offRoad(x, z)) return false;
    if (spacing && big.some((b) => Math.hypot(b.x - x, b.z - z) < (b.r + spacing) / 2)) return false;
    const y = groundAt(x, z);
    items[kind].push({ x, y, z, scale, rot: rng.next() * Math.PI * 2, tint: rng.next() });
    if (spacing) big.push({ x, z, r: spacing });
    const s = SOLID[kind];
    if (s) colliders.push({ minX: x - s[0] * scale, maxX: x + s[0] * scale, minY: y, maxY: y + s[1] * scale, minZ: z - s[0] * scale, maxZ: z + s[0] * scale });
    return true;
  };

  const land = [Tile.Grass, Tile.Meadow, Tile.Dirt] as const;
  const span = HALF * CELL - 6;
  const nearPlace = (x: number, z: number, id: keyof typeof PLACES) => Math.hypot(x / UNIT - PLACES[id].x, -z / UNIT - PLACES[id].y);
  for (let i = 0; i < 9000; i++) {
    const x = (rng.next() * 2 - 1) * span;
    const z = (rng.next() * 2 - 1) * span;
    const t = tileAt(x, z);
    if (t === Tile.Water) continue;
    const wild = t === Tile.Meadow || t === Tile.Dirt;
    const dense = noise(x * 0.045 + 7, z * 0.045 + 3, 9);
    const roll = rng.next();
    const scale = 0.85 + rng.next() * 0.45;
    if (t === Tile.Sand) {
      if (roll < 0.09) put('palm', x, z, scale, 6.5, [Tile.Sand]);
      else if (roll < 0.13) put('rock', x, z, scale * 0.8, 3, [Tile.Sand]);
      continue;
    }
    if (dense > (wild ? 0.42 : 0.53) && roll < 0.42) {
      const garden = nearPlace(x, z, 'garden') < 5.5;
      const kind = garden ? 'blossom' : wild ? (roll < 0.26 ? 'pine' : 'oak') : roll < 0.3 ? 'oak' : roll < 0.37 ? 'blossom' : 'pine';
      put(kind, x, z, scale, wild ? 4.2 : 5, land);
    } else if (roll < 0.47) put('bush', x, z, scale, 0, land);
    else if (roll < 0.5) put('rock', x, z, scale, 3, land);
    else if (wild && roll < 0.54) put('mushroom', x, z, scale, 0, land);
    else if (roll < 0.7) put('flower', x, z, scale, 0, land);
    else put('grass', x, z, scale, 0, land);
  }
  return { items, colliders };
}
