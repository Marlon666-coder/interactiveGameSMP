import { itemById } from '@/avatar/catalog';
import { SLOTS } from '@/avatar/types';
import type { PlaceId } from '@/game/world/terrain';
import { DAILY_TASKS } from '@/systems/daily';
import type { PlayerState } from '@/types/game';

export interface Goal {
  id: string;
  text: string;
  hint?: string;
  place?: PlaceId;
  /** Halaman yang dibuka kalau kartu tujuan ditekan. */
  open: string;
  progress?: string;
}

/** Tujuan berikutnya untuk pemain: alur perkenalan dulu, lalu misi harian. */
export function currentGoal(p: PlayerState, online: boolean): Goal | null {
  const wearsOwned = SLOTS.some((s) => p.avatar[s] && p.inventory.includes(p.avatar[s]!));
  if (p.stats.challenges === 0) return { id: 'akademi', text: 'Selesaikan tantangan pertamamu', hint: 'Masuk portal kelas di Math Academy, titik (0, 12).', place: 'academy', open: '/dunia/akademi' };
  const cheapest = 50;
  if (p.inventory.length === 0 && p.coins >= cheapest) return { id: 'toko', text: 'Beli item pertamamu', hint: 'Koinmu cukup. Kunjungi Avatar Shop di titik (12, 0).', place: 'shop', open: '/dunia/toko' };
  if (p.inventory.length > 0 && !wearsOwned) return { id: 'studio', text: `Pakai ${itemById(p.inventory.at(-1)!)?.name ?? 'item barumu'}`, hint: 'Bercermin di Avatar Studio, di samping toko.', place: 'shop', open: '/dunia/studio' };
  const claim = DAILY_TASKS.find((t) => (online || !t.online) && t.progress(p.daily).done && !p.daily.claimed.includes(t.id));
  if (claim) return { id: 'klaim', text: `Ambil hadiah misi "${claim.name}"`, open: '/dunia/harian' };
  if (online && p.stats.matches === 0) return { id: 'arena', text: 'Coba Math Battle bersama teman', hint: 'Buat room di arena, titik (−12, 0), lalu bagikan kodenya.', place: 'arena', open: '/dunia/arena' };
  const task = DAILY_TASKS.find((t) => (online || !t.online) && !p.daily.claimed.includes(t.id));
  if (task) return { id: task.id, text: `Misi hari ini: ${task.about}`, progress: task.progress(p.daily).text, place: task.id === 'menang1' ? 'arena' : 'academy', open: '/dunia/harian' };
  return null;
}
