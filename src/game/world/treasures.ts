import { fr } from '@/math/format';
import { createRng, hashString } from '@/systems/rng';

export interface TreasureSpot {
  id: number;
  x: number;
  y: number;
  clueX: string;
  clueY: string;
}

/**
 * Titik harta dalam satuan koordinat. Semuanya diperiksa di tests/unit/world.test.ts:
 * berada di darat, tidak tertutup bangunan, dan bisa dicapai dari Spawn Plaza.
 */
const SPOTS: readonly (readonly [number, number])[] = [
  [6, 3], [7, -3], [-6, 3], [-6, -4], [5, -5], [16, 7], [8, 14], [-7, 15], [-14, 11], [-13, 6],
  [3, 8], [-4, 7], [17, 2], [-7, -5], [10, -4], [12, 14], [-3, -11], [4, -11], [-6, -16], [-12, -14],
  [-9, -13], [-14, -16], [2, -17], [7, -14], [-2, -15], [5, -18], [-8, -18], [12, -10], [16, -11], [-15, 8],
];

const n = (v: number) => (v < 0 ? `(−${-v})` : `${v}`);
/** Menyamarkan sebuah bilangan bulat menjadi operasi hitung singkat. */
function clue(value: number, seed: number): string {
  const r = createRng(seed);
  const kinds = ['tambah', 'kurang', 'kali', 'bagi', 'campur'] as const;
  for (;;) {
    switch (r.pick(kinds)) {
      case 'tambah': {
        const a = r.nonZero(-12, 12);
        return `$${n(a).replace(/^\((.*)\)$/, '$1')} + ${n(value - a)}$`;
      }
      case 'kurang': {
        const a = r.int(2, 15);
        return `$${a} − ${n(a - value)}$`;
      }
      case 'kali': {
        const f = [2, 3, 4, 5, 6].filter((k) => value !== 0 && value % k === 0 && Math.abs(value / k) > 1);
        if (!f.length) continue;
        const k = r.pick(f);
        return `$${k} × ${n(value / k)}$`;
      }
      case 'bagi': {
        const k = r.int(2, 6);
        return `$${fr(value * k, k)}$`;
      }
      case 'campur': {
        const k = r.int(2, 4);
        const b = r.nonZero(-5, 5);
        const rest = value - k * b;
        if (!rest) continue;
        return `$${k} × ${n(b)} ${rest < 0 ? '−' : '+'} ${Math.abs(rest)}$`;
      }
    }
  }
}

export const TREASURE_SPOTS: readonly TreasureSpot[] = SPOTS.map(([x, y], i) => ({
  id: i + 1,
  x,
  y,
  clueX: clue(x, hashString(`x${i}:${x}`)),
  clueY: clue(y, hashString(`y${i}:${y}`)),
}));

/** Tiga titik untuk satu hari, sama selama hari itu. */
export const treasuresOfDay = (day: string): TreasureSpot[] =>
  [...TREASURE_SPOTS].sort((a, b) => hashString(`${day}:${a.id}`) - hashString(`${day}:${b.id}`)).slice(0, 3);
