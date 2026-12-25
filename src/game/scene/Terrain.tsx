import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { CELL, cellHash, HALF, noise, SIZE, terrain, Tile, WATER_LEVEL } from '../world/terrain';

const CHUNK = 24;
const FLOOR = WATER_LEVEL - 2.4;

const TOP: Record<Tile, string[]> = {
  [Tile.Water]: ['#000000'],
  [Tile.Grass]: ['#86D06C', '#7CC863', '#8FD876'],
  [Tile.Meadow]: ['#6DBE6A', '#63B45F', '#79C873'],
  [Tile.Sand]: ['#F6E3B0', '#F1DBA3', '#FAE9BC'],
  [Tile.Path]: ['#E9DFC9', '#E2D6BC', '#EFE6D4'],
  [Tile.Plaza]: ['#EEF3FC', '#E4EBF8'],
  [Tile.Dirt]: ['#C9A06C', '#C19662', '#D0A976'],
};
const SIDE: Record<Tile, string> = {
  [Tile.Water]: '#000000', [Tile.Grass]: '#B98A57', [Tile.Meadow]: '#A97C4D', [Tile.Sand]: '#E3CB91', [Tile.Path]: '#CBBE9F', [Tile.Plaza]: '#C3CFE6', [Tile.Dirt]: '#A67C4C',
};
const LIP: Partial<Record<Tile, string>> = { [Tile.Grass]: '#63B04C', [Tile.Meadow]: '#4F9F52' };

const color = new THREE.Color();
const parse = (hex: string) => color.set(hex).toArray() as [number, number, number];

/** Satu potong tanah: sisi atas tiap petak ditambah dinding di tempat ketinggian berubah. */
function chunkGeometry(cx: number, cz: number): THREE.BufferGeometry | null {
  const { heights, tiles } = terrain();
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const at = (ix: number, iz: number) => (ix < 0 || iz < 0 || ix >= SIZE || iz >= SIZE ? FLOOR : Math.max(FLOOR, heights[iz * SIZE + ix]!));
  const quad = (v: number[][], n: [number, number, number], colors: [number, number, number][]) => {
    const s = pos.length / 3;
    v.forEach((p, i) => {
      pos.push(p[0]!, p[1]!, p[2]!);
      nor.push(...n);
      col.push(...colors[i]!);
    });
    idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
  };
  const mul = (c: [number, number, number], k: number): [number, number, number] => [c[0] * k, c[1] * k, c[2] * k];

  for (let iz = cz * CHUNK; iz < Math.min(SIZE, (cz + 1) * CHUNK); iz++) {
    for (let ix = cx * CHUNK; ix < Math.min(SIZE, (cx + 1) * CHUNK); ix++) {
      const t = tiles[iz * SIZE + ix] as Tile;
      if (t === Tile.Water) continue;
      const h = at(ix, iz);
      const x0 = (ix - HALF) * CELL;
      const z0 = (iz - HALF) * CELL;
      const x1 = x0 + CELL;
      const z1 = z0 + CELL;
      const shades = TOP[t];
      const pick = t === Tile.Plaza ? (Math.floor(ix / 2) + Math.floor(iz / 2)) % 2 : Math.floor((noise(ix * 0.35, iz * 0.35, 4) * 0.7 + cellHash(ix, iz, 3) * 0.3) * shades.length * 0.999);
      const base = mul(parse(shades[pick]!), 0.97 + cellHash(ix, iz, 8) * 0.05);
      // Sudut yang menempel pada petak lebih tinggi digelapkan sedikit (bayangan sudut).
      const ao = (dx: number, dz: number) => (Math.max(at(ix + dx, iz), at(ix, iz + dz), at(ix + dx, iz + dz)) > h + 0.2 ? 0.8 : 1);
      const c00 = mul(base, ao(-1, -1));
      const c01 = mul(base, ao(-1, 1));
      const c11 = mul(base, ao(1, 1));
      const c10 = mul(base, ao(1, -1));
      quad([[x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0]], [0, 1, 0], [c00, c01, c11, c10]);

      const wall = (nh: number, a: [number, number], b: [number, number], n: [number, number, number]) => {
        if (nh >= h) return;
        const side = parse(SIDE[t]);
        const lip = LIP[t];
        let top = h;
        if (lip) {
          const y = Math.max(nh, h - 0.28);
          const g = parse(lip);
          quad([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]], n, [mul(g, 0.92), mul(g, 0.92), g, g]);
          top = y;
        }
        if (top > nh) {
          const low = mul(side, 0.74);
          quad([[a[0], nh, a[1]], [b[0], nh, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]], n, [low, low, side, side]);
        }
      };
      wall(at(ix, iz + 1), [x0, z1], [x1, z1], [0, 0, 1]);
      wall(at(ix, iz - 1), [x1, z0], [x0, z0], [0, 0, -1]);
      wall(at(ix + 1, iz), [x1, z1], [x1, z0], [1, 0, 0]);
      wall(at(ix - 1, iz), [x0, z0], [x0, z1], [-1, 0, 0]);
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

export const landMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });

export function Terrain() {
  const chunks = useMemo(() => {
    const n = Math.ceil(SIZE / CHUNK);
    const out: THREE.BufferGeometry[] = [];
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      const g = chunkGeometry(x, z);
      if (g) out.push(g);
    }
    return out;
  }, []);
  useEffect(() => () => chunks.forEach((g) => g.dispose()), [chunks]);
  return chunks.map((g, i) => <mesh key={i} geometry={g} material={landMaterial} receiveShadow />);
}
