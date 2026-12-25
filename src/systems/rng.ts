/** Pembangkit acak ber-seed (mulberry32) supaya dunia, soal, dan item bisa direproduksi. */
export interface Rng {
  /** Bilangan acak [0, 1). */
  next(): number;
  /** Bilangan bulat acak antara min dan max (termasuk keduanya). */
  int(min: number, max: number): number;
  /** Seperti int, tetapi tidak pernah menghasilkan nol. */
  nonZero(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[];
  /** Mengambil n item berbeda. */
  sample<T>(items: readonly T[], n: number): T[];
  bool(): boolean;
}

export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const shuffle = <T,>(items: readonly T[]) => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      [out[i], out[j]] = [out[j]!, out[i]!];
    }
    return out;
  };
  return {
    next,
    int,
    nonZero(min, max) {
      let v = 0;
      while (v === 0) v = int(min, max);
      return v;
    },
    pick: (items) => items[int(0, items.length - 1)]!,
    shuffle,
    sample: (items, n) => shuffle(items).slice(0, n),
    bool: () => next() < 0.5,
  };
}

export const randomSeed = () => Math.floor(Math.random() * 0xffffffff);

/** Hash string FNV-1a 32-bit. */
export function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
