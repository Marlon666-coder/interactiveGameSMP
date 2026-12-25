/**
 * Kurva level. Total XP untuk mencapai level n adalah 25 * (n - 1) * (n + 2):
 * L2 = 100, L3 = 250, L4 = 450, L5 = 700, ... L100 = 252.450.
 * Selisih antarlevel selalu bertambah 50 XP.
 *
 * Rumus yang sama ada di database (private.xp_for_level / private.level_for_xp).
 */
export const MAX_LEVEL = 100;

export const xpForLevel = (level: number) => 25 * (level - 1) * (level + 2);

export function levelForXp(xp: number): number {
  let level = Math.floor((Math.sqrt(9 + (4 * Math.max(0, xp)) / 25) - 1) / 2);
  // Koreksi pembulatan titik mengambang tepat di batas level.
  while (level < MAX_LEVEL && xpForLevel(level + 1) <= xp) level++;
  while (level > 1 && xpForLevel(level) > xp) level--;
  return Math.min(MAX_LEVEL, Math.max(1, level));
}

export interface LevelProgress {
  level: number;
  /** XP yang sudah terkumpul di level ini. */
  current: number;
  /** XP yang dibutuhkan dari awal level ini sampai level berikutnya. */
  needed: number;
  ratio: number;
  isMax: boolean;
}

export function levelProgress(xp: number): LevelProgress {
  const level = levelForXp(xp);
  if (level >= MAX_LEVEL) return { level, current: 0, needed: 0, ratio: 1, isMax: true };
  const base = xpForLevel(level);
  const needed = xpForLevel(level + 1) - base;
  const current = xp - base;
  return { level, current, needed, ratio: current / needed, isMax: false };
}

/** Koin hadiah saat mencapai sebuah level. */
export const levelUpCoins = (level: number) => Math.min(150, 20 + level * 5);
