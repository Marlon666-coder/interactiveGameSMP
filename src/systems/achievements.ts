import type { PlayerState } from '@/types/game';

export interface Achievement {
  id: string;
  name: string;
  about: string;
  coins: number;
  online?: boolean;
  progress(p: AchievementInput): { value: number; target: number };
}
/** Bagian keadaan pemain yang dibutuhkan untuk menilai pencapaian. */
export type AchievementInput = Pick<PlayerState, 'stats' | 'level' | 'inventory'> & { grades: number };

/** Urutan dan hadiahnya ikut dimasukkan ke tabel achievements lewat `npm run seed`. */
export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-step', name: 'First Step', about: 'Selesaikan tantangan pertamamu.', coins: 20, progress: (p) => ({ value: p.stats.challenges, target: 1 }) },
  { id: 'math-beginner', name: 'Math Beginner', about: 'Jawab 10 soal.', coins: 30, progress: (p) => ({ value: p.stats.answered, target: 10 }) },
  { id: 'math-expert', name: 'Math Expert', about: 'Capai akurasi 90% setelah menjawab minimal 30 soal.', coins: 150, progress: (p) => (p.stats.answered < 30 ? { value: Math.min(p.stats.answered, 29), target: 30 } : { value: Math.floor((p.stats.correct / p.stats.answered) * 100), target: 90 }) },
  { id: 'speed-solver', name: 'Speed Solver', about: 'Jawab benar 5 soal dalam sepertiga batas waktunya.', coins: 50, progress: (p) => ({ value: p.stats.fast, target: 5 }) },
  { id: 'streak-10', name: 'Beruntun Sepuluh', about: 'Jawab 10 soal benar berturut-turut.', coins: 60, progress: (p) => ({ value: p.stats.bestStreak, target: 10 }) },
  { id: 'social-player', name: 'Social Player', about: 'Selesaikan satu Math Battle bersama pemain lain.', coins: 50, online: true, progress: (p) => ({ value: p.stats.matches, target: 1 }) },
  { id: 'champion', name: 'Champion', about: 'Menangkan Math Battle pertamamu.', coins: 100, online: true, progress: (p) => ({ value: p.stats.wins, target: 1 }) },
  { id: 'collector', name: 'Collector', about: 'Miliki 10 item kosmetik dari toko atau hadiah level.', coins: 100, progress: (p) => ({ value: p.inventory.length, target: 10 }) },
  { id: 'explorer', name: 'Penjelajah Koordinat', about: 'Buka 3 peti harta di dunia.', coins: 60, progress: (p) => ({ value: p.stats.chests, target: 3 }) },
  { id: 'all-grades', name: 'Lintas Kelas', about: 'Jawab benar soal dari kelas 7, 8, dan 9.', coins: 80, progress: (p) => ({ value: p.grades, target: 3 }) },
  { id: 'level-10', name: 'Level Sepuluh', about: 'Capai level 10.', coins: 120, progress: (p) => ({ value: p.level, target: 10 }) },
];

export const achievementById = (id: string) => ACHIEVEMENTS.find((a) => a.id === id);
export function isDone(a: Achievement, p: AchievementInput): boolean {
  if (a.id === 'math-expert') return p.stats.answered >= 30 && p.stats.correct * 10 >= p.stats.answered * 9;
  const { value, target } = a.progress(p);
  return value >= target;
}
