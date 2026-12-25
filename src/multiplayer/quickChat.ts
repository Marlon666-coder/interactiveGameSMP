import type { Emote } from '@/avatar/AvatarRig';

/**
 * Pemain hanya bisa mengirim pesan siap pakai, emoji, dan gerakan. Yang dikirim lewat jaringan
 * hanya id-nya, jadi tidak ada celah untuk teks bebas yang perlu dimoderasi.
 */
export const QUICK_CHAT: readonly { group: string; items: readonly { id: string; text: string }[] }[] = [
  { group: 'Sapa', items: [{ id: 'halo', text: 'Halo!' }, { id: 'apa-kabar', text: 'Apa kabar?' }, { id: 'keren', text: 'Avatarmu keren!' }, { id: 'dadah', text: 'Aku pergi dulu, dadah!' }] },
  { group: 'Ajak', items: [{ id: 'sini', text: 'Ayo ke sini!' }, { id: 'ikut', text: 'Ikuti aku!' }, { id: 'arena', text: 'Main Math Battle, yuk!' }, { id: 'harta', text: 'Cari harta bareng, yuk!' }] },
  { group: 'Jawab', items: [{ id: 'ya', text: 'Oke!' }, { id: 'tidak', text: 'Nanti dulu, ya.' }, { id: 'tunggu', text: 'Tunggu sebentar.' }, { id: 'makasih', text: 'Terima kasih!' }] },
  { group: 'Semangat', items: [{ id: 'semangat', text: 'Semangat!' }, { id: 'hebat', text: 'Hebat!' }, { id: 'susah', text: 'Soalnya susah juga.' }, { id: 'lagi', text: 'Sekali lagi, yuk!' }] },
];
export const EMOJIS: readonly { id: string; char: string; name: string }[] = [
  { id: 'e-jempol', char: '👍', name: 'jempol' }, { id: 'e-tawa', char: '😂', name: 'tertawa' }, { id: 'e-pesta', char: '🎉', name: 'pesta' }, { id: 'e-hati', char: '❤️', name: 'hati' },
  { id: 'e-pikir', char: '🤔', name: 'berpikir' }, { id: 'e-kaget', char: '😮', name: 'kaget' }, { id: 'e-api', char: '🔥', name: 'api' }, { id: 'e-kuat', char: '💪', name: 'kuat' },
];
export const EMOTES: readonly { id: Emote; name: string }[] = [
  { id: 'lambai', name: 'Melambai' }, { id: 'sorak', name: 'Bersorak' }, { id: 'joget', name: 'Joget' }, { id: 'pikir', name: 'Berpikir' }, { id: 'duduk', name: 'Duduk' },
];
/** Teks untuk id pesan; null kalau id-nya tidak dikenal (diabaikan). */
export function chatText(id: unknown): string | null {
  for (const g of QUICK_CHAT) for (const m of g.items) if (m.id === id) return m.text;
  return EMOJIS.find((e) => e.id === id)?.char ?? null;
}
export const isEmote = (id: unknown): id is Emote => EMOTES.some((e) => e.id === id);
