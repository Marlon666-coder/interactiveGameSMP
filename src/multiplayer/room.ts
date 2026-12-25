import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { create } from 'zustand';
import { sfx } from '@/audio/engine';
import { sanitizeAvatar } from '@/avatar/defaults';
import type { GivenAnswer, Grade } from '@/math/types';
import { errorCode, errorMessage } from '@/services/errors';
import { getSupabase } from '@/services/supabase';
import { callRpc } from '@/services/supabaseBackend';
import { useSession } from '@/stores/session';
import { toast } from '@/stores/ui';
import { GameError } from '@/types/game';
import { chatText } from './quickChat';
import type { RoomState } from './types';

interface RoomChat {
  id: number;
  who: string;
  text: string;
}
interface RoomStore {
  id: string | null;
  state: RoomState | null;
  /** Selisih jam perangkat dengan jam server (ms). */
  skew: number;
  link: 'off' | 'connecting' | 'online' | 'reconnecting';
  error: string | null;
  chat: RoomChat[];
}
const EMPTY: RoomStore = { id: null, state: null, skew: 0, link: 'off', error: null, chat: [] };
export const useRoom = create<RoomStore>(() => EMPTY);
/** Waktu server menurut perkiraan perangkat ini. */
export const serverNow = () => Date.now() + useRoom.getState().skew;

const POLL_MS = 3000;
/** Kesalahan yang berarti pemain sudah tidak berada di room. */
const GONE = ['NOT_A_MEMBER', 'ROOM_UNKNOWN', 'NOT_AUTHENTICATED'];

/**
 * Room Math Battle. Server (fungsi database) adalah satu-satunya sumber kebenaran: klien hanya
 * mengirim aksi lalu membaca ulang keadaan room. Realtime dipakai untuk memberi tahu kapan harus
 * membaca ulang, dan polling berkala menjadi cadangan kalau pesannya hilang.
 */
class RoomSync {
  private client: SupabaseClient | null = null;
  private channel: RealtimeChannel | null = null;
  private poll: ReturnType<typeof setInterval> | null = null;
  private soon: ReturnType<typeof setTimeout> | null = null;
  private phaseTimer: ReturnType<typeof setTimeout> | null = null;
  private busy = false;
  private again = false;
  private chatAt = 0;
  private chatId = 0;
  private resuming: Promise<string | null> | null = null;

  private async rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
    this.client ??= await getSupabase();
    return callRpc<T>(this.client, fn, args);
  }

  async create(grade: Grade | null, max: number) {
    const r = await this.rpc<{ id: string; code: string }>('create_room', { p_grade: grade, p_max: max });
    await this.open(r.id);
    return r.code;
  }
  async join(code: string) {
    const r = await this.rpc<{ id: string; code: string }>('join_room', { p_code: code.trim().toUpperCase() });
    await this.open(r.id);
    return r.code;
  }
  /** Room yang masih diikuti, mis. setelah halaman dimuat ulang atau koneksi terputus. */
  resume(): Promise<string | null> {
    this.resuming ??= (async () => {
      const r = await this.rpc<{ id: string; code: string; status: string } | null>('my_room');
      if (!r) return null;
      if (useRoom.getState().id !== r.id) await this.open(r.id);
      return r.code;
    })().finally(() => (this.resuming = null));
    return this.resuming;
  }

  private async open(id: string) {
    this.close();
    useRoom.setState({ ...EMPTY, id, link: 'connecting' });
    await this.refresh();
    if (useRoom.getState().id !== id) return;
    const client = this.client!;
    try {
      await client.realtime.setAuth();
    } catch {
      /* polling tetap berjalan */
    }
    const channel = client.channel(`room:${id}`, { config: { private: true, broadcast: { self: false, ack: false } } });
    this.channel = channel;
    channel.on('broadcast', { event: 'sync' }, () => this.refreshSoon());
    channel.on('broadcast', { event: 'c' }, ({ payload }) => {
      const { i, m } = (payload ?? {}) as { i?: unknown; m?: unknown };
      const who = useRoom.getState().state?.players.find((p) => p.id === i);
      const text = chatText(m);
      if (who && text) this.addChat(who.username, text);
    });
    channel.subscribe((status) => {
      if (this.channel !== channel) return;
      if (status === 'SUBSCRIBED') {
        useRoom.setState({ link: 'online' });
        this.refreshSoon();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') useRoom.setState({ link: 'reconnecting' });
    });
    this.poll = setInterval(() => void this.refresh(), POLL_MS);
  }

  /** Beberapa pemberitahuan berdekatan digabung menjadi satu pembacaan. */
  private refreshSoon(delay = 100 + Math.random() * 80) {
    if (this.soon) return;
    this.soon = setTimeout(() => {
      this.soon = null;
      void this.refresh();
    }, delay);
  }

  async refresh() {
    const { id } = useRoom.getState();
    if (!id) return;
    if (this.busy) {
      this.again = true;
      return;
    }
    this.busy = true;
    const sent = Date.now();
    try {
      const state = await this.rpc<RoomState>('room_state', { p_room: id });
      if (useRoom.getState().id !== id) return;
      const got = Date.now();
      const skew = state.serverNow - (sent + got) / 2;
      const old = useRoom.getState();
      state.players = state.players.map((p) => ({ ...p, avatar: sanitizeAvatar(p.avatar) }));
      state.results = state.results?.map((r) => ({ ...r, avatar: sanitizeAvatar(r.avatar) })) ?? null;
      // Jam dihaluskan supaya hitung mundur tidak melompat-lompat.
      useRoom.setState({ state, error: null, skew: old.state ? old.skew + (skew - old.skew) * 0.35 : skew });
      this.planPhase(state);
    } catch (e) {
      if (useRoom.getState().id !== id) return;
      if (GONE.includes(errorCode(e))) {
        const kicked = useRoom.getState().state?.room.status === 'lobby';
        this.close();
        useRoom.setState({ ...EMPTY, error: kicked ? 'Kamu dikeluarkan dari room, atau room-nya sudah ditutup.' : errorMessage(e) });
      } else useRoom.setState({ error: errorMessage(e) });
    } finally {
      this.busy = false;
      if (this.again) {
        this.again = false;
        this.refreshSoon(60);
      }
    }
  }
  /** Membaca ulang tepat setelah fase berakhir, dengan jeda acak supaya tidak serempak. */
  private planPhase({ room }: RoomState) {
    if (this.phaseTimer) clearTimeout(this.phaseTimer);
    if (!room.endsAt || room.phase === 'lobby' || room.phase === 'finished') return;
    this.phaseTimer = setTimeout(() => void this.refresh(), Math.max(80, room.endsAt - serverNow()) + 60 + Math.random() * 160);
  }

  /** Menjalankan aksi, membaca ulang, lalu mengabari pemain lain. */
  private async act(fn: string, args: Record<string, unknown>) {
    const { id } = useRoom.getState();
    if (!id) throw new GameError('NOT_A_MEMBER');
    await this.rpc(fn, { p_room: id, ...args });
    void this.channel?.send({ type: 'broadcast', event: 'sync', payload: {} });
    await this.refresh();
  }
  ready = (on: boolean) => this.act('set_ready', { p_ready: on });
  start = () => this.act('start_match', {});
  answer = (index: number, answer: GivenAnswer) => this.act('submit_match_answer', { p_index: index, p_answer: answer });
  rematch = () => this.act('rematch', {});
  kick = (playerId: string) => this.act('kick_player', { p_player: playerId });

  async leave() {
    const { id } = useRoom.getState();
    if (!id) return;
    try {
      await this.rpc('leave_room', { p_room: id });
      void this.channel?.send({ type: 'broadcast', event: 'sync', payload: {} });
    } catch (e) {
      if (!GONE.includes(errorCode(e))) throw e;
    }
    this.close();
  }

  say(messageId: string) {
    const text = chatText(messageId);
    const me = useSession.getState().player;
    const now = performance.now();
    if (!text || !me || !this.channel || now - this.chatAt < 1200) return false;
    this.chatAt = now;
    void this.channel.send({ type: 'broadcast', event: 'c', payload: { i: me.id, m: messageId } });
    this.addChat(me.username, text);
    return true;
  }
  private addChat(who: string, text: string) {
    useRoom.setState((s) => ({ chat: [...s.chat.slice(-5), { id: ++this.chatId, who, text }] }));
    sfx('pesan');
  }

  /** Memutus sambungan tanpa keluar dari room (mis. saat pindah halaman). */
  close() {
    for (const t of [this.poll, this.soon, this.phaseTimer]) if (t) clearTimeout(t);
    this.poll = this.soon = this.phaseTimer = null;
    if (this.channel) void this.client?.removeChannel(this.channel);
    this.channel = null;
    useRoom.setState(EMPTY);
  }
}
export const roomSync = new RoomSync();

/** Menjalankan aksi room dengan pesan kesalahan otomatis. */
export async function tryRoom<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch (e) {
    toast(errorMessage(e), 'bad');
    return null;
  }
}
