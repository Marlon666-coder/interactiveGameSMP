import type { Difficulty } from '@/math/types';

/**
 * Aturan hadiah dan mode adaptif. Database memakai aturan yang sama
 * (private.base_xp, private.base_coins, private.next_skill, ...); tests/sql memastikan keduanya cocok.
 */
export const BASE_XP: Record<Difficulty, number> = { easy: 8, medium: 14, hard: 22 };
export const BASE_COINS: Record<Difficulty, number> = { easy: 10, medium: 20, hard: 35 };
export const PERFECT_COINS = 5;
export const TREASURE_REWARD = { xp: 25, coins: 20 };
export const SESSION_SIZE = { practice: 5, speed: 10, treasure: 1 } as const;
export const MAX_EXTRA = 2;
/** Toleransi keterlambatan jawaban (detik). */
export const GRACE_SECONDS = 3;

export const xpForAnswer = (d: Difficulty, fast: boolean) => BASE_XP[d] + (fast ? Math.floor(BASE_XP[d] / 4) : 0);

/** Koin satu sesi: rata-rata nilai koin per soal (salah = 0), ditambah bonus kalau sempurna. */
export function sessionCoins(answers: readonly { difficulty: Difficulty; correct: boolean }[]): number {
  const n = answers.length;
  if (!n) return 0;
  const sum = answers.reduce((acc, a) => acc + (a.correct ? BASE_COINS[a.difficulty] : 0), 0);
  const perfect = n >= 5 && answers.every((a) => a.correct);
  return Math.floor((2 * sum + n) / (2 * n)) + (perfect ? PERFECT_COINS : 0);
}

export const START_SKILL = 30;
export const harder = (d: Difficulty): Difficulty => (d === 'easy' ? 'medium' : 'hard');
export const easier = (d: Difficulty): Difficulty => (d === 'hard' ? 'medium' : 'easy');
export const difficultyForSkill = (skill: number): Difficulty => (skill < 40 ? 'easy' : skill < 70 ? 'medium' : 'hard');

const GAIN: Record<Difficulty, [gain: number, cap: number]> = { easy: [4, 45], medium: [6, 80], hard: [8, 100] };
const LOSS: Record<Difficulty, number> = { easy: 8, medium: 5, hard: 3 };
export function nextSkill(skill: number, d: Difficulty, correct: boolean): number {
  if (!correct) return Math.max(0, skill - LOSS[d]);
  const [gain, cap] = GAIN[d];
  return skill >= cap ? skill : Math.min(cap, skill + gain);
}

/** Hadiah Math Battle menurut peringkat. */
export const MATCH_XP = [60, 40, 30, 20] as const;
export const MATCH_COINS = [50, 30, 20, 10] as const;
