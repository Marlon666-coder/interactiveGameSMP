import { create } from 'zustand';
import { itemById } from '@/avatar/catalog';
import type { AvatarConfig } from '@/avatar/types';
import type { Grade } from '@/math/types';
import { errorMessage } from '@/services/errors';
import { hasDemoSave, LocalBackend } from '@/services/localBackend';
import { appUrl, getSupabase, onlineConfigured } from '@/services/supabase';
import { SupabaseBackend } from '@/services/supabaseBackend';
import { levelUpCoins } from '@/systems/levels';
import { GameError, type GameBackend, type PlayerState } from '@/types/game';
import { celebrate, toast, type Celebration } from './ui';

export type SessionPhase = 'loading' | 'signed-out' | 'needs-character' | 'ready' | 'failed';
interface SessionStore {
  phase: SessionPhase;
  mode: 'demo' | 'online' | null;
  backend: GameBackend | null;
  player: PlayerState | null;
  email: string | null;
  /** Pemain datang dari tautan "atur ulang sandi". */
  recovery: boolean;
  error: string | null;
}
export const useSession = create<SessionStore>(() => ({ phase: 'loading', mode: null, backend: null, player: null, email: null, recovery: false, error: null }));
const set = useSession.setState;
const get = useSession.getState;

const MODE_KEY = 'mathverse:mode';
const remember = (mode: 'demo' | 'online' | null) => {
  try {
    if (mode) localStorage.setItem(MODE_KEY, mode);
    else localStorage.removeItem(MODE_KEY);
  } catch {
    /* penyimpanan diblokir */
  }
};
const remembered = () => {
  try {
    return localStorage.getItem(MODE_KEY);
  } catch {
    return null;
  }
};

/** Memakai data pemain terbaru dari backend dan merayakan level, item, serta pencapaian yang baru. */
export function applyPlayer(next: PlayerState) {
  const prev = get().player;
  set({ player: next });
  if (!prev || prev.id !== next.id) return;
  const list: Celebration[] = [];
  if (next.level > prev.level) {
    let coins = 0;
    for (let l = prev.level + 1; l <= next.level; l++) coins += levelUpCoins(l);
    const items = next.inventory.filter((id) => !prev.inventory.includes(id) && itemById(id)?.price === 0);
    list.push({ kind: 'level', from: prev.level, to: next.level, coins, items });
  }
  for (const a of next.achievements) if (!prev.achievements.some((x) => x.id === a.id)) list.push({ kind: 'achievement', id: a.id });
  celebrate(list);
}

async function enter(backend: GameBackend, email: string | null) {
  const player = await backend.loadPlayer();
  set({ mode: backend.kind, backend, email, player, phase: player ? 'ready' : 'needs-character', error: null });
}
const failed = (e: unknown) => set({ phase: 'failed', error: errorMessage(e) });

let listening = false;
async function listen() {
  if (listening) return;
  listening = true;
  const supabase = await getSupabase();
  supabase.auth.onAuthStateChange((event) => {
    // Dijalankan di luar callback supaya kunci internal supabase-js sudah dilepas.
    setTimeout(() => {
      if (event === 'PASSWORD_RECOVERY') set({ recovery: true });
      if (event === 'SIGNED_OUT' && get().mode === 'online') {
        set({ phase: 'signed-out', mode: null, backend: null, email: null });
        toast('Sesi login berakhir. Silakan login lagi.', 'info');
      }
    });
  });
}

/** Dijalankan sekali saat aplikasi dibuka. */
export async function boot() {
  const params = new URLSearchParams(window.location.search);
  const authError = params.get('error_description');
  if (authError) {
    toast(params.get('error_code') === 'otp_expired' ? 'Tautan email sudah kedaluwarsa atau pernah dipakai. Minta tautan baru.' : `Login lewat tautan gagal: ${authError}`, 'bad', 8000);
    window.history.replaceState(null, '', window.location.pathname + window.location.hash);
  }
  if (onlineConfigured) {
    const fromEmail = params.has('code');
    try {
      const supabase = await getSupabase();
      await listen();
      const { data } = await supabase.auth.getSession();
      if (data.session) return await enter(new SupabaseBackend(supabase), data.session.user.email ?? null);
      if (fromEmail) {
        window.history.replaceState(null, '', window.location.pathname + '#/masuk');
        toast('Tautan dibuka di browser lain, jadi kamu perlu login sekali lagi. Kalau ini tautan konfirmasi, emailmu sudah aktif.', 'info', 9000);
      }
    } catch (e) {
      if (remembered() !== 'demo') return failed(e);
    }
  }
  if (remembered() === 'demo' && hasDemoSave()) return void (await enter(new LocalBackend(), null));
  set({ phase: 'signed-out' });
}

/** Masuk ke Mode Demo: progres disimpan di perangkat ini saja. */
export async function startDemo() {
  remember('demo');
  await enter(new LocalBackend(), null);
}

/** Pesan kesalahan Supabase Auth dalam bahasa Indonesia. */
function authMessage(e: { code?: string; message?: string; status?: number }): string {
  const code = e.code ?? '';
  const text: Record<string, string> = {
    invalid_credentials: 'Email atau kata sandinya salah.',
    email_not_confirmed: 'Email ini belum dikonfirmasi. Buka tautan yang kami kirim ke kotak masukmu.',
    user_already_exists: 'Email ini sudah terdaftar. Silakan login.',
    email_exists: 'Email ini sudah terdaftar. Silakan login.',
    weak_password: 'Kata sandinya terlalu lemah. Pakai minimal 8 karakter dengan huruf dan angka.',
    email_address_invalid: 'Alamat email itu tidak bisa dipakai.',
    email_address_not_authorized: 'Server email bawaan Supabase hanya bisa mengirim ke anggota tim proyek. Pengelola perlu mematikan konfirmasi email atau memasang SMTP (lihat docs/SUPABASE.md).',
    over_email_send_rate_limit: 'Terlalu banyak email dikirim. Tunggu beberapa menit lalu coba lagi.',
    over_request_rate_limit: 'Terlalu banyak pendaftaran atau login dari jaringan ini. Tunggu beberapa menit lalu coba lagi.',
    signup_disabled: 'Pendaftaran akun baru sedang ditutup oleh pengelola.',
    same_password: 'Kata sandi baru harus berbeda dari yang lama.',
    session_not_found: 'Sesi berakhir. Minta tautan baru.',
  };
  if (text[code]) return text[code];
  if (!e.status || /fetch|network/i.test(e.message ?? '')) return 'Tidak bisa terhubung ke server. Periksa koneksi internetmu lalu coba lagi.';
  return `Gagal: ${e.message ?? 'kesalahan tidak dikenal'}`;
}
export class AuthError extends Error {}

export async function signIn(email: string, password: string) {
  const supabase = await getSupabase();
  await listen();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new AuthError(authMessage(error));
  remember('online');
  await enter(new SupabaseBackend(supabase), data.user.email ?? email);
}
/** Mengembalikan 'confirm' kalau pemain perlu membuka email dulu. */
export async function signUp(email: string, password: string): Promise<'ready' | 'confirm'> {
  const supabase = await getSupabase();
  await listen();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: appUrl() } });
  if (error) throw new AuthError(authMessage(error));
  // Supabase menyamarkan email yang sudah terdaftar dengan identities kosong.
  if (data.user && data.user.identities?.length === 0) throw new AuthError(authMessage({ code: 'user_already_exists' }));
  if (!data.session) return 'confirm';
  remember('online');
  await enter(new SupabaseBackend(supabase), email);
  return 'ready';
}
export async function requestPasswordReset(email: string) {
  const supabase = await getSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: appUrl() });
  if (error) throw new AuthError(authMessage(error));
}
export async function setNewPassword(password: string) {
  const supabase = await getSupabase();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new AuthError(authMessage(error));
  set({ recovery: false });
}

/** Keluar dari akun, atau meninggalkan Mode Demo tanpa menghapus progresnya. */
export async function signOut() {
  const { mode } = get();
  remember(null);
  // player sengaja dibiarkan sampai login berikutnya: halaman permainan yang sedang ditutup masih membacanya.
  set({ phase: 'signed-out', mode: null, backend: null, email: null });
  if (mode === 'online') await (await getSupabase()).auth.signOut({ scope: 'local' });
}

export async function createCharacter(username: string, grade: Grade, avatar: AvatarConfig) {
  const { backend } = get();
  if (!backend) throw new GameError('NOT_AUTHENTICATED');
  const player = await backend.createProfile(username, grade, avatar);
  set({ player, phase: 'ready' });
}
/** Memuat ulang data pemain, mis. setelah hadiah pertandingan dicairkan server. */
export async function refreshPlayer() {
  const p = await get().backend?.loadPlayer();
  if (p) applyPlayer(p);
}
/** Backend yang sedang dipakai; hanya dipanggil saat pemain sudah masuk. */
export function backend(): GameBackend {
  const b = get().backend;
  if (!b) throw new GameError('NOT_AUTHENTICATED');
  return b;
}
export const usePlayer = () => useSession((s) => s.player!);

/** Menjalankan aksi backend yang mengembalikan data pemain, dengan pesan kesalahan otomatis. */
export async function act<T extends { player: PlayerState } | PlayerState>(fn: (b: GameBackend) => Promise<T>): Promise<T | null> {
  try {
    const out = await fn(backend());
    applyPlayer('player' in out ? out.player : out);
    return out;
  } catch (e) {
    toast(errorMessage(e), 'bad');
    if (e instanceof GameError && e.code === 'NOT_AUTHENTICATED') void signOut();
    return null;
  }
}
