import { create } from 'zustand';
import type { ChallengeSession } from '@/types/game';

/** Tantangan yang dibuka dari dunia (peti harta), dan penjaga supaya pemain tidak keluar tanpa sengaja. */
interface ChallengeStore {
  treasure: ChallengeSession | null;
  /** Dipanggil sebelum berpindah halaman; false = batal pindah. */
  guard: (() => Promise<boolean>) | null;
}
export const useChallenge = create<ChallengeStore>(() => ({ treasure: null, guard: null }));

export async function canLeave(): Promise<boolean> {
  const { guard } = useChallenge.getState();
  if (!guard) return true;
  const ok = await guard();
  if (ok) useChallenge.setState({ guard: null });
  return ok;
}
