/**
 * Bentuk pulau. Dunia MATHVERSE adalah bidang Kartesius: 1 satuan koordinat = 4 meter,
 * sumbu X mengarah ke timur dan sumbu Y ke utara (berlawanan dengan sumbu Z three.js).
 *
 * Tanah tersusun dari petak 2 m x 2 m yang tingginya kelipatan 0,5 m. Berkas ini murni data
 * sehingga bisa dipakai oleh tampilan, tabrakan, peta mini, dan pengujian.
 */
export const UNIT = 4;
export const CELL = 2;
/** Setengah lebar peta dalam petak. */
export const HALF = 48;
export const SIZE = HALF * 2;
export const WATER_LEVEL = -1;
const DEEP = -9;

export enum Tile {
  Water,
  Grass,
  Sand,
  Path,
  Plaza,
  Dirt,
  Meadow,
}

export const toWorld = (cx: number, cy: number) => ({ x: cx * UNIT, z: -cy * UNIT });
export const toCoord = (x: number, z: number) => ({ x: Math.round(x / UNIT) || 0, y: Math.round(-z / UNIT) || 0 });

function hash(ix: number, iz: number, seed = 0) {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Derau halus 0..1. */
export function noise(x: number, z: number, seed = 0) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = hash(ix, iz, seed) + (hash(ix + 1, iz, seed) - hash(ix, iz, seed)) * s(fx);
  const b = hash(ix, iz + 1, seed) + (hash(ix + 1, iz + 1, seed) - hash(ix, iz + 1, seed)) * s(fx);
  return a + (b - a) * s(fz);
}

const ellipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => Math.hypot((x - cx) / rx, (y - cy) / ry);
/** Jarak titik ke ruas garis. */
function segment(x: number, y: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - x1 - t * dx, y - y1 - t * dy);
}

/** Lokasi utama dalam satuan koordinat. */
export const PLACES = {
  plaza: { x: 0, y: 0, name: 'Spawn Plaza', label: 'O' },
  academy: { x: 0, y: 12, name: 'Math Academy', label: 'A' },
  shop: { x: 12, y: 0, name: 'Avatar Shop', label: 'S' },
  arena: { x: -12, y: 0, name: 'Multiplayer Arena', label: 'M' },
  hall: { x: 11, y: 9, name: 'Leaderboard Hall', label: 'L' },
  garden: { x: -11, y: 9, name: 'Taman Kuadran', label: 'T' },
  adventure: { x: 0, y: -12, name: 'Adventure Zone', label: 'Z' },
  lighthouse: { x: 14, y: -11, name: 'Mercusuar', label: 'K' },
} as const;
export type PlaceId = keyof typeof PLACES;

/** Jalan: [x1, y1, x2, y2, setengah lebar]. Dua jalan utama tepat berada di sumbu X dan sumbu Y. */
const ROADS: [number, number, number, number, number][] = [
  [-9, 0, 9.5, 0, 0.62],
  [0, -7, 0, 9.5, 0.62],
  [-11, 6, 11, 6, 0.5],
  [11, 6, 11, 7, 0.5],
  [-11, 6, -11, 7.6, 0.5],
  [14, 0, 14, -4.2, 0.45],
  [0, -9.4, 0, -12.5, 0.5],
  [0, -12.5, -7, -13.5, 0.42],
  [0, -12.5, 4.6, -15, 0.42],
];

interface Sample {
  h: number;
  t: Tile;
}
/** Tinggi dan jenis tanah untuk titik koordinat (cx, cy). */
function sample(cx: number, cy: number): Sample {
  const wob = (noise(cx * 0.35 + 50, cy * 0.35 + 50, 1) - 0.5) * 0.26 + (noise(cx * 0.9 + 9, cy * 0.9 + 9, 2) - 0.5) * 0.1;
  // Nilai < 1 berarti di dalam pulau.
  const main = ellipse(cx, cy, 0.5, 5, 18.6, 12.7) + wob;
  const wild = ellipse(cx, cy, -3.6, -14.9, 13, 5.7) + wob;
  const islet = ellipse(cx, cy, 14, -11, 3.1, 2.8) + wob * 0.6;
  const inside = Math.min(main, wild, islet);
  if (inside >= 1) return { h: DEEP, t: Tile.Water };

  const road = Math.min(...ROADS.map(([a, b, c, d, w]) => segment(cx, cy, a, b, c, d) - w));
  const plaza = Math.hypot(cx, cy);
  if (plaza < 4.25) return { h: 0, t: Tile.Plaza };
  const beach = inside > (inside === islet ? 0.72 : 0.9);
  if (road < 0 && !beach) return { h: inside === wild ? wildHeight(cx, cy) : 0, t: inside === wild ? Tile.Dirt : Tile.Path };
  if (beach) return { h: road < 0 ? 0 : -0.5, t: road < 0 ? Tile.Path : Tile.Sand };

  if (inside === wild) {
    const h = wildHeight(cx, cy);
    return { h, t: noise(cx * 0.6, cy * 0.6, 5) > 0.74 ? Tile.Dirt : Tile.Meadow };
  }
  if (inside === islet) return { h: 0, t: Tile.Grass };
  return { h: mainHeight(cx, cy, main), t: Tile.Grass };
}

/** Bukit bertingkat di sudut barat laut dan timur laut pulau utama. */
function mainHeight(cx: number, cy: number, edge: number) {
  const nw = 1 - Math.hypot((cx + 14.2) / 3.6, (cy - 5) / 3);
  const ne = 1 - Math.hypot((cx - 15.2) / 2.9, (cy - 5.4) / 2.6);
  const n = 1 - Math.hypot((cx + 7.6) / 2.2, (cy - 14.2) / 1.9);
  const hill = Math.max(nw * 5.2, ne * 4.2, n * 3.4);
  // Bukit melandai sebelum tribun arena supaya tidak menembus bangunannya.
  const room = Math.min(1, (Math.hypot(cx + 12, cy) - 5) / 1.4);
  if (hill <= 0 || edge > 0.88 || room <= 0) return 0;
  return Math.min(2.5, Math.round(hill * room * 2) / 2);
}
/** Zona Petualangan: satu bukit besar di barat dan beberapa gundukan. */
function wildHeight(cx: number, cy: number) {
  const big = 1 - Math.hypot((cx + 10.4) / 5, (cy + 15) / 3.6);
  const small = 1 - Math.hypot((cx + 2.6) / 2.4, (cy + 17.3) / 1.6);
  const h = Math.max(big * 9, small * 3.6);
  if (h <= 0) return 0;
  return Math.min(5, Math.round(h * 2) / 2);
}

export interface Terrain {
  heights: Float32Array;
  tiles: Uint8Array;
}
let cached: Terrain | null = null;
export function terrain(): Terrain {
  if (cached) return cached;
  const heights = new Float32Array(SIZE * SIZE);
  const tiles = new Uint8Array(SIZE * SIZE);
  for (let iz = 0; iz < SIZE; iz++) {
    for (let ix = 0; ix < SIZE; ix++) {
      const x = (ix - HALF + 0.5) * CELL;
      const z = (iz - HALF + 0.5) * CELL;
      const s = sample(x / UNIT, -z / UNIT);
      heights[iz * SIZE + ix] = s.h;
      tiles[iz * SIZE + ix] = s.t;
    }
  }
  return (cached = { heights, tiles });
}

const indexAt = (x: number, z: number) => {
  const ix = Math.floor(x / CELL) + HALF;
  const iz = Math.floor(z / CELL) + HALF;
  return ix < 0 || iz < 0 || ix >= SIZE || iz >= SIZE ? -1 : iz * SIZE + ix;
};
/** Tinggi tanah di posisi dunia; sangat rendah kalau laut. */
export function groundAt(x: number, z: number): number {
  const i = indexAt(x, z);
  return i < 0 ? DEEP : terrain().heights[i]!;
}
export function tileAt(x: number, z: number): Tile {
  const i = indexAt(x, z);
  return i < 0 ? Tile.Water : terrain().tiles[i]!;
}
export { hash as cellHash };
