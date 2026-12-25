import { USERNAME_RULE } from '@/systems/username';
import { GameError } from '@/types/game';

/** Pesan untuk kode kesalahan dari LocalBackend maupun fungsi database. */
const MESSAGES: Record<string, string> = {
  NOT_AUTHENTICATED: 'Sesi login berakhir. Silakan login lagi.',
  PROFILE_MISSING: 'Karaktermu belum dibuat. Buat karakter dulu.',
  PROFILE_EXISTS: 'Akun ini sudah punya karakter.',
  USERNAME_INVALID: USERNAME_RULE,
  USERNAME_BLOCKED: 'Nama itu tidak bisa dipakai. Coba nama lain.',
  USERNAME_TAKEN: 'Nama itu sudah dipakai pemain lain. Coba tambahkan angka.',
  GRADE_INVALID: 'Pilih kelas 7, 8, atau 9.',
  AVATAR_INVALID: 'Konfigurasi avatar tidak sah. Muat ulang halaman lalu coba lagi.',
  ITEM_NOT_OWNED: 'Ada item yang belum kamu miliki. Beli dulu di Avatar Shop.',
  ITEM_UNKNOWN: 'Item itu tidak ditemukan.',
  ITEM_NOT_FOR_SALE: 'Item ini tidak dijual. Dapatkan dengan naik level.',
  ITEM_OWNED: 'Item ini sudah kamu miliki.',
  LEVEL_TOO_LOW: 'Levelmu belum cukup untuk item ini.',
  NOT_ENOUGH_COINS: 'Koinmu belum cukup. Kerjakan tantangan untuk mendapat koin.',
  TOPIC_UNKNOWN: 'Materi itu tidak ditemukan.',
  NO_QUESTIONS: 'Bank soal untuk pilihan ini masih kosong. Pastikan seed soal sudah dijalankan di database.',
  SESSION_UNKNOWN: 'Tantangan ini sudah tidak ada. Mulai tantangan baru.',
  SESSION_CLOSED: 'Tantangan ini sudah ditutup. Mulai tantangan baru.',
  SESSION_INCOMPLETE: 'Masih ada soal yang belum dijawab.',
  QUESTION_NOT_ACTIVE: 'Soal ini sudah dijawab. Lanjut ke soal berikutnya.',
  TASK_NOT_DONE: 'Misi ini belum selesai.',
  ALREADY_CLAIMED: 'Hadiah misi ini sudah kamu ambil hari ini.',
  CONFIRMATION_MISMATCH: 'Nama yang diketik tidak sama dengan nama pemainmu.',
  ROOM_UNKNOWN: 'Room tidak ditemukan. Periksa lagi kodenya.',
  ROOM_FULL: 'Room ini sudah penuh.',
  MATCH_STARTED: 'Pertandingan di room ini sudah dimulai.',
  MATCH_LEFT: 'Kamu sudah keluar dari pertandingan ini, jadi tidak bisa masuk lagi sampai selesai.',
  NOT_A_MEMBER: 'Kamu sudah tidak berada di room ini.',
  NOT_HOST: 'Hanya host yang bisa melakukan itu.',
  NEED_MORE_PLAYERS: 'Butuh minimal 2 pemain untuk mulai.',
  NOT_ALL_READY: 'Masih ada pemain yang belum siap.',
  ROOM_NOT_IN_LOBBY: 'Pertandingan sudah berjalan.',
  QUESTION_CLOSED: 'Waktu untuk soal ini sudah habis.',
  ALREADY_ANSWERED: 'Jawabanmu untuk soal ini sudah terkirim.',
  NETWORK: 'Tidak bisa terhubung ke server. Periksa koneksi internetmu lalu coba lagi.',
  SETUP: 'Database belum disiapkan. Jalankan migrasi dan seed Supabase (lihat docs/SUPABASE.md).',
};

export function errorMessage(e: unknown): string {
  const code = e instanceof GameError ? e.code : e instanceof Error ? e.message : String(e);
  return MESSAGES[code] ?? 'Terjadi kesalahan yang tidak dikenal. Coba lagi sebentar lagi.';
}
export const errorCode = (e: unknown) => (e instanceof GameError ? e.code : '');
export const isKnownCode = (code: string) => code in MESSAGES;
