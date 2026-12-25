import type { DailyState } from '@/types/game';

export interface DailyTask {
  id: string;
  name: string;
  about: string;
  xp: number;
  coins: number;
  /** Hanya bisa dikerjakan di mode online. */
  online?: boolean;
  progress(d: DailyState): { value: number; target: number; done: boolean; text: string };
}

export const DAILY_TASKS: readonly DailyTask[] = [
  {
    id: 'soal5', name: 'Pemanasan', about: 'Jawab 5 soal matematika.', xp: 20, coins: 15,
    progress: (d) => ({ value: Math.min(5, d.answered), target: 5, done: d.answered >= 5, text: `${Math.min(5, d.answered)} dari 5 soal` }),
  },
  {
    id: 'akurasi80', name: 'Tepat sasaran', about: 'Capai akurasi 80% hari ini (minimal 5 soal).', xp: 25, coins: 20,
    progress: (d) => {
      const pct = d.answered ? Math.floor((d.correct / d.answered) * 100) : 0;
      const done = d.answered >= 5 && d.correct * 100 >= d.answered * 80;
      return { value: done ? 80 : Math.min(d.answered >= 5 ? 79 : 80, pct), target: 80, done, text: d.answered >= 5 ? `Akurasi ${pct}%` : `Akurasi ${pct}%, baru ${d.answered} soal` };
    },
  },
  {
    id: 'materi3', name: 'Penjelajah materi', about: 'Selesaikan tantangan dari 3 materi berbeda.', xp: 30, coins: 30,
    progress: (d) => ({ value: Math.min(3, d.topics.length), target: 3, done: d.topics.length >= 3, text: `${Math.min(3, d.topics.length)} dari 3 materi` }),
  },
  {
    id: 'menang1', name: 'Juara arena', about: 'Menangkan 1 Math Battle.', xp: 40, coins: 40, online: true,
    progress: (d) => ({ value: Math.min(1, d.wins), target: 1, done: d.wins >= 1, text: d.wins ? 'Sudah menang hari ini' : 'Belum menang hari ini' }),
  },
];

/** Tanggal hari ini menurut waktu Jakarta (YYYY-MM-DD), sama dengan private.today() di database. */
export const jakartaDate = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(now);

export const emptyDaily = (date = jakartaDate()): DailyState => ({ date, answered: 0, correct: 0, wins: 0, topics: [], claimed: [] });
